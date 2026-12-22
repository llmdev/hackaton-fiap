'use client';

import { useActionState, useId, useState } from 'react';
import Link from 'next/link';
import { Avatar, Button, Notice, PhotoField, TextField, buttonClassName } from '@rotininha/ui-web';
import type { FamilyView } from '@/entities/family';
import { idleState, type FormState } from '@/shared';
import { PHOTO_ACCEPT, PHOTO_MAX_BYTES, type FamilyField } from '../model/family-form-errors.ts';
import styles from './family-form.module.css';

type EditFamily = (previous: FormState<FamilyField>, formData: FormData) => Promise<FormState<FamilyField>>;

export interface FamilyFormProps {
  action: EditFamily;
  family: FamilyView;
  cancelHref: string;
}

const NAME_MAX_LENGTH = 60;

/** Editar o nome e a foto da Família, com o "Como aparece" ao lado, como no cadastro de Criança. */
export function FamilyForm({ action, family, cancelHref }: FamilyFormProps) {
  const [state, formAction, pending] = useActionState<FormState<FamilyField>, FormData>(action, idleState);
  const [name, setName] = useState(state.values?.name ?? family.name);
  const [shownPhoto, setShownPhoto] = useState(family.photoUrl);
  const [photoInvalid, setPhotoInvalid] = useState(false);
  const id = useId();
  const shownName = name.trim() || 'Família';

  return (
    <div className={styles.layout}>
      <form action={formAction} className={styles.form} noValidate onSubmit={(event) => photoInvalid && event.preventDefault()}>
        <h1 className={styles.title}>Editar família</h1>

        <section className={styles.group} aria-labelledby={`${id}-dados`}>
          <h2 id={`${id}-dados`} className={styles.groupTitle}>
            Nome e foto
          </h2>
          <TextField
            label="Nome da família"
            name="name"
            autoComplete="off"
            maxLength={NAME_MAX_LENGTH}
            required
            hint="Aparece no menu de todos os responsáveis."
            value={name}
            onChange={(event) => setName(event.target.value)}
            error={state.fieldErrors?.name}
          />
          <PhotoField
            label="Foto (opcional)"
            currentUrl={family.photoUrl}
            accept={PHOTO_ACCEPT}
            maxBytes={PHOTO_MAX_BYTES}
            tooLargeMessage="A foto passou de 2 MB. Escolha uma menor."
            removeLabel="Tirar a foto"
            hint="JPEG, PNG ou WebP de até 2 MB. Tiramos a localização e os outros dados escondidos na foto antes de guardar. Só a família vê."
            error={state.fieldErrors?.photo}
            onChange={({ url, invalid }) => {
              setShownPhoto(url);
              setPhotoInvalid(invalid);
            }}
          />
        </section>

        {state.message && <Notice tone="danger">{state.message}</Notice>}

        <div className={styles.actions}>
          <Button type="submit" icon="check" disabled={pending}>
            {pending ? 'Salvando…' : 'Salvar alterações'}
          </Button>
          <Link href={cancelHref} className={buttonClassName({ variant: 'quiet' })}>
            Cancelar
          </Link>
        </div>
      </form>

      <aside className={styles.preview} aria-labelledby={`${id}-preview`}>
        <h2 id={`${id}-preview`} className={styles.groupTitle}>
          Como aparece
        </h2>
        <div className={styles.previewCard}>
          <Avatar name={shownName} tone="manha" src={shownPhoto} size="xl" />
          <strong className={styles.previewName}>{shownName}</strong>
          <span className={styles.hint}>Assim no topo da página Família.</span>
        </div>
      </aside>
    </div>
  );
}
