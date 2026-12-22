import { childActor, guardianActor } from '../../../adapters/in-memory/family-scenario.ts';
import { FixedClock } from '../../../adapters/in-memory/fixed-clock.ts';
import { InMemoryChildRepository } from '../../../adapters/in-memory/in-memory-child-repository.ts';
import { InMemoryFileStorage } from '../../../adapters/in-memory/in-memory-file-storage.ts';
import { SequentialIdGenerator } from '../../../adapters/in-memory/sequential-id-generator.ts';
import type { Child } from '../../../domain/family/entities/child.ts';
import {
  addChildUseCase,
  deleteChildUseCase,
  findChildUseCase,
  listChildrenUseCase,
  readChildPhotoUseCase,
  updateChildUseCase,
  type ManageChildrenDeps,
} from './manage-children.ts';

// JPEG mínimo com um bloco EXIF (APP1) que precisa sumir antes de gravar.
const exif = [0x45, 0x78, 0x69, 0x66];
const jpegWithExif = () => new Uint8Array([0xff, 0xd8, 0xff, 0xe1, 0x00, 0x06, ...exif, 0xff, 0xda, 0x00, 0x02, 0x11, 0xff, 0xd9]);
const png = () => new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0, 0x49, 0x45, 0x4e, 0x44, 0, 0, 0, 0]);
const profile = { nickname: 'Lia', birthYear: 2018, avatarTone: 'tarde' } as const;

function setup() {
  const children = new InMemoryChildRepository();
  const files = new InMemoryFileStorage();
  const deps: ManageChildrenDeps = {
    children,
    files,
    clock: new FixedClock(new Date('2027-01-10T12:00:00.000Z')),
    ids: new SequentialIdGenerator(),
  };
  return { deps, children, files, ana: guardianActor('ana', 'silva'), carla: guardianActor('carla', 'souza') };
}

describe('cadastro de Crianças', () => {
  it('o Responsável cadastra e lista as Crianças da própria Família', async () => {
    const { deps, ana, carla } = setup();
    const lia = await addChildUseCase(deps, ana, profile);
    await addChildUseCase(deps, carla, { ...profile, nickname: 'Davi' });

    expect(lia).toMatchObject({ familyId: 'silva', nickname: 'Lia', photoKey: null });
    expect((await listChildrenUseCase(deps, ana)).map((child) => child.nickname)).toEqual(['Lia']);
    expect(await findChildUseCase(deps, ana, lia.id)).toEqual(lia);
  });

  it('grava a foto sem os metadados e a serve só para a mesma Família', async () => {
    const { deps, files, ana, carla } = setup();
    const lia = await addChildUseCase(deps, ana, { ...profile, photo: jpegWithExif() });

    expect(files.keys()).toEqual([lia.photoKey]);
    const photo = await readChildPhotoUseCase(deps, ana, lia.id);
    expect(photo?.contentType).toBe('image/jpeg');
    expect(Buffer.from(photo?.bytes ?? []).includes(Buffer.from(exif))).toBe(false);
    await expect(readChildPhotoUseCase(deps, carla, lia.id)).rejects.toMatchObject({ code: 'child.not-in-family' });
  });

  it('não serve foto para quem usa avatar', async () => {
    const { deps, ana } = setup();
    const lia = await addChildUseCase(deps, ana, profile);
    expect(await readChildPhotoUseCase(deps, ana, lia.id)).toBeNull();
  });

  it('recusa foto de tipo inválido sem gravar nada', async () => {
    const { deps, children, files, ana } = setup();
    await expect(addChildUseCase(deps, ana, { ...profile, photo: new Uint8Array([0x47, 0x49, 0x46]) })).rejects.toMatchObject({
      code: 'image.unsupported-type',
    });
    expect(await children.listByFamily('silva')).toEqual([]);
    expect(files.keys()).toEqual([]);
  });

  it('apaga a foto recém-enviada se o cadastro não grava', async () => {
    const { deps, files, ana } = setup();
    const failing: ManageChildrenDeps = {
      ...deps,
      children: { ...deps.children, save: () => Promise.reject(new Error('banco fora do ar')) },
    };
    await expect(addChildUseCase(failing, ana, { ...profile, photo: png() })).rejects.toThrow('banco fora do ar');
    expect(files.keys()).toEqual([]);
  });

  it('edita o cadastro, troca a foto e apaga a anterior', async () => {
    const { deps, files, ana } = setup();
    const lia = await addChildUseCase(deps, ana, { ...profile, photo: png() });
    const updated = await updateChildUseCase(deps, ana, lia.id, { nickname: 'Liazinha', birthYear: 2019, avatarTone: 'noite', photo: jpegWithExif() });

    expect(updated).toMatchObject({ nickname: 'Liazinha', birthYear: 2019, avatarTone: 'noite' });
    expect(updated.photoKey).not.toBe(lia.photoKey);
    expect(files.keys()).toEqual([updated.photoKey]);
  });

  it('volta para o avatar apagando a foto, e mantém a foto quando nada muda nela', async () => {
    const { deps, files, ana } = setup();
    const lia = await addChildUseCase(deps, ana, { ...profile, photo: png() });
    const kept = await updateChildUseCase(deps, ana, lia.id, { ...profile, nickname: 'Lia B' });
    expect(kept.photoKey).toBe(lia.photoKey);

    const removed = await updateChildUseCase(deps, ana, lia.id, { ...profile, removePhoto: true });
    expect(removed.photoKey).toBeNull();
    expect(files.keys()).toEqual([]);
  });

  it('CA-002-07: a sessão de Criança não cadastra, edita nem exclui Criança', async () => {
    const { deps, ana } = setup();
    const lia = await addChildUseCase(deps, ana, profile);
    const kid = childActor('silva');
    const refused = { code: 'access.child-not-allowed' };

    await expect(addChildUseCase(deps, kid, profile)).rejects.toMatchObject(refused);
    await expect(updateChildUseCase(deps, kid, lia.id, profile)).rejects.toMatchObject(refused);
    await expect(deleteChildUseCase(deps, kid, lia.id, 'Lia')).rejects.toMatchObject(refused);
  });

  it('CA-002-08: o Responsável de outra Família não vê, edita nem exclui a Criança', async () => {
    const { deps, ana, carla } = setup();
    const lia = await addChildUseCase(deps, ana, profile);
    const refused = { code: 'child.not-in-family' };

    await expect(findChildUseCase(deps, carla, lia.id)).rejects.toMatchObject(refused);
    await expect(updateChildUseCase(deps, carla, lia.id, profile)).rejects.toMatchObject(refused);
    await expect(deleteChildUseCase(deps, carla, lia.id, 'Lia')).rejects.toMatchObject(refused);
    expect(await findChildUseCase(deps, ana, lia.id)).toEqual(lia);
  });

  it('não exclui sem a confirmação explícita do apelido', async () => {
    const { deps, files, ana } = setup();
    const lia = await addChildUseCase(deps, ana, { ...profile, photo: png() });

    await expect(deleteChildUseCase(deps, ana, lia.id, 'Theo')).rejects.toMatchObject({ code: 'child.delete-not-confirmed' });
    expect(await findChildUseCase(deps, ana, lia.id)).toEqual(lia);
    expect(files.keys()).toEqual([lia.photoKey]);
  });

  it('CA-002-09: a exclusão confirmada não deixa dado nem foto da Criança', async () => {
    const { deps, children, files, ana } = setup();
    const lia: Child = await addChildUseCase(deps, ana, { ...profile, photo: png() });
    const theo = await addChildUseCase(deps, ana, { ...profile, nickname: 'Theo' });

    await deleteChildUseCase(deps, ana, lia.id, ' lia ');

    expect(await children.findById('silva', lia.id)).toBeNull();
    expect(await children.listChildIds('silva')).toEqual([theo.id]);
    expect(files.keys()).toEqual([]);
    await expect(findChildUseCase(deps, ana, lia.id)).rejects.toMatchObject({ code: 'child.not-in-family' });
  });
});
