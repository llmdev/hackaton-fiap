import { ana, carla, childActor, guardianActor } from '../../../adapters/in-memory/family-scenario.ts';
import { InMemoryFileStorage } from '../../../adapters/in-memory/in-memory-file-storage.ts';
import { inMemoryFamilyPorts } from '../../../adapters/in-memory/in-memory-family-ports.ts';
import { createFamilyUseCase } from './create-family.ts';
import { listFamilyHistoryUseCase } from './list-family-history.ts';
import { readFamilyPhotoUseCase, updateFamilyUseCase, type UpdateFamilyDeps } from './update-family.ts';

// JPEG mínimo com um bloco EXIF (APP1) que precisa sumir antes de gravar.
const exif = [0x45, 0x78, 0x69, 0x66];
const jpegWithExif = () => new Uint8Array([0xff, 0xd8, 0xff, 0xe1, 0x00, 0x06, ...exif, 0xff, 0xda, 0x00, 0x02, 0x11, 0xff, 0xd9]);
const png = () => new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0, 0x49, 0x45, 0x4e, 0x44, 0, 0, 0, 0]);

async function setup() {
  const files = new InMemoryFileStorage();
  const ports = inMemoryFamilyPorts();
  const deps: UpdateFamilyDeps = { ...ports, files };
  const silva = await createFamilyUseCase(ports, { person: ana, name: 'Família Silva' });
  const souza = await createFamilyUseCase(ports, { person: carla, name: 'Família Souza' });
  return {
    deps,
    files,
    silva,
    souza,
    anaActor: guardianActor('ana', silva.id),
    carlaActor: guardianActor('carla', souza.id),
  };
}

describe('editar a Família', () => {
  it('renomeia e registra no histórico, com o nome novo e quem editou', async () => {
    const { deps, anaActor, silva } = await setup();
    const updated = await updateFamilyUseCase(deps, anaActor, { name: '  Casa da Vó ' });

    expect(updated).toEqual({ ...silva, name: 'Casa da Vó' });
    expect(await deps.families.findById(silva.id)).toEqual(updated);
    const history = await listFamilyHistoryUseCase(deps, anaActor);
    expect(history.at(-1)).toMatchObject({
      action: 'family.updated',
      actor: { id: 'ana', role: 'responsavel', name: 'Ana' },
      subject: { id: silva.id, name: 'Casa da Vó' },
    });
  });

  it('sem mudança, não grava nem registra nada', async () => {
    const { deps, anaActor, silva } = await setup();
    const before = await listFamilyHistoryUseCase(deps, anaActor);
    expect(await updateFamilyUseCase(deps, anaActor, { name: 'Família Silva' })).toEqual(silva);
    expect(await listFamilyHistoryUseCase(deps, anaActor)).toEqual(before);
  });

  it('recusa nome vazio ou longo demais', async () => {
    const { deps, anaActor } = await setup();
    await expect(updateFamilyUseCase(deps, anaActor, { name: ' ' })).rejects.toMatchObject({ code: 'family.name-required' });
    await expect(updateFamilyUseCase(deps, anaActor, { name: 'x'.repeat(61) })).rejects.toMatchObject({ code: 'family.name-too-long' });
  });

  it('grava a foto sem os metadados e a serve só para quem é da Família', async () => {
    const { deps, files, anaActor, carlaActor, silva } = await setup();
    const updated = await updateFamilyUseCase(deps, anaActor, { name: 'Família Silva', photo: jpegWithExif() });

    expect(updated.photoKey).toMatch(new RegExp(`^families/${silva.id}/photo/`));
    expect(files.keys()).toEqual([updated.photoKey]);
    const photo = await readFamilyPhotoUseCase(deps, anaActor);
    expect(photo?.contentType).toBe('image/jpeg');
    expect(Buffer.from(photo?.bytes ?? []).includes(Buffer.from(exif))).toBe(false);
    expect(await readFamilyPhotoUseCase(deps, carlaActor)).toBeNull();
  });

  it('trocar a foto apaga a anterior; tirar a foto apaga a atual', async () => {
    const { deps, files, anaActor } = await setup();
    const first = await updateFamilyUseCase(deps, anaActor, { name: 'Família Silva', photo: png() });
    const second = await updateFamilyUseCase(deps, anaActor, { name: 'Família Silva', photo: png() });

    expect(second.photoKey).not.toBe(first.photoKey);
    expect(files.keys()).toEqual([second.photoKey]);

    const without = await updateFamilyUseCase(deps, anaActor, { name: 'Família Silva', removePhoto: true });
    expect(without.photoKey).toBeNull();
    expect(files.keys()).toEqual([]);
    expect(await readFamilyPhotoUseCase(deps, anaActor)).toBeNull();
  });

  it('recusa foto que não é imagem sem gravar nada', async () => {
    const { deps, files, anaActor, silva } = await setup();
    await expect(
      updateFamilyUseCase(deps, anaActor, { name: 'Outro nome', photo: new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]) }),
    ).rejects.toMatchObject({ code: 'image.unsupported-type' });
    expect(files.keys()).toEqual([]);
    expect((await deps.families.findById(silva.id))?.name).toBe('Família Silva');
  });

  it('se a Família não grava, a foto nova é descartada', async () => {
    const { deps, files, anaActor } = await setup();
    const failing: UpdateFamilyDeps = {
      ...deps,
      families: {
        findById: (id) => deps.families.findById(id),
        findByGuardianId: (id) => deps.families.findByGuardianId(id),
        save: () => Promise.reject(new Error('banco fora do ar')),
      },
    };
    await expect(updateFamilyUseCase(failing, anaActor, { name: 'Família Silva', photo: png() })).rejects.toThrow('banco fora do ar');
    expect(files.keys()).toEqual([]);
  });

  it('CA-002-07: sessão de Criança não edita a Família', async () => {
    const { deps, silva } = await setup();
    await expect(updateFamilyUseCase(deps, childActor(silva.id), { name: 'Minha casa' })).rejects.toMatchObject({
      code: 'access.child-not-allowed',
    });
  });

  it('CA-002-08: Responsável de outra Família não edita nem lê a foto', async () => {
    const { deps, anaActor, silva, souza } = await setup();
    await updateFamilyUseCase(deps, anaActor, { name: 'Família Silva', photo: png() });
    const intruder = guardianActor('carla', silva.id);

    await expect(updateFamilyUseCase(deps, intruder, { name: 'Invadida' })).rejects.toMatchObject({ code: 'family.guardian-not-found' });
    expect((await deps.families.findById(silva.id))?.name).toBe('Família Silva');
    expect((await deps.families.findById(souza.id))?.name).toBe('Família Souza');
    await expect(readFamilyPhotoUseCase(deps, guardianActor('carla', 'familia-inexistente'))).rejects.toMatchObject({ code: 'family.not-found' });
  });
});
