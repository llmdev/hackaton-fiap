'use client';

import { useActionState, useEffect, useId, useRef, useState, type ChangeEvent, type ReactNode } from 'react';
import Link from 'next/link';
import { CHILD_AVATAR_TONES, CHILD_MAX_AGE, CHILD_NICKNAME_MAX_LENGTH, type ChildAvatarTone } from '@rotininha/core';
import { Avatar, Button, Icon, Notice, Segmented, TextField, buttonClassName } from '@rotininha/ui-web';
import type { ChildView } from '@/entities/child';
import { idleState, type FormState } from '@/shared';
import { PHOTO_ACCEPT, PHOTO_MAX_BYTES, type ChildField } from '../model/child-form-errors.ts';
import styles from './child-form.module.css';

type SaveChild = (previous: FormState<ChildField>, formData: FormData) => Promise<FormState<ChildField>>;

export interface ChildFormProps {
  /** Server Action já ligada à Criança (ou a nulo, no cadastro). */
  action: SaveChild;
  /** Criança em edição; ausente no cadastro. */
  child?: ChildView | null;
  /** Ano atual em São Paulo: a lista vai dele até 17 anos antes. */
  currentYear: number;
  cancelHref: string;
  /** Mais blocos na coluna do formulário, abaixo dos botões (a exclusão, na edição). */
  children?: ReactNode;
}

const TONE_LABELS: Record<ChildAvatarTone, string> = { manha: 'Manhã', tarde: 'Tarde', noite: 'Noite' };
const toneOptions = CHILD_AVATAR_TONES.map((tone) => ({ value: tone, label: TONE_LABELS[tone] }));
const PHOTO_TOO_LARGE = 'A foto passou de 2 MB. Escolha uma menor.';

/** Cadastrar e editar Criança (protótipo, tela Família e crianças), com o "Como aparece" ao lado. */
export function ChildForm({ action, child = null, currentYear, cancelHref, children }: ChildFormProps) {
  const [state, formAction, pending] = useActionState<FormState<ChildField>, FormData>(action, idleState);
  const isEdit = child !== null;
  const [nickname, setNickname] = useState(state.values?.nickname ?? child?.nickname ?? '');
  const [tone, setTone] = useState<ChildAvatarTone>(child?.avatarTone ?? 'tarde');
  const [pickedPhoto, setPickedPhoto] = useState<string | null>(null);
  const [keepPhoto, setKeepPhoto] = useState(child?.photoUrl != null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const yearId = useId();
  const photoId = useId();

  useEffect(() => () => {
    if (pickedPhoto) URL.revokeObjectURL(pickedPhoto);
  }, [pickedPhoto]);

  const years = Array.from({ length: CHILD_MAX_AGE + 1 }, (_, index) => currentYear - index);
  const name = nickname.trim();
  const shownPhoto = pickedPhoto ?? (keepPhoto ? (child?.photoUrl ?? null) : null);
  const yearError = state.fieldErrors?.birthYear;
  const photoMessage = photoError ?? state.fieldErrors?.photo;

  function pickPhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > PHOTO_MAX_BYTES) {
      event.target.value = '';
      setPhotoError(PHOTO_TOO_LARGE);
      return;
    }
    setPhotoError(null);
    setPickedPhoto(URL.createObjectURL(file));
  }

  function clearPhoto() {
    if (fileInput.current) fileInput.current.value = '';
    setPickedPhoto(null);
    setKeepPhoto(false);
    setPhotoError(null);
  }

  return (
    <div className={styles.layout}>
      <div className={styles.column}>
        <form action={formAction} className={styles.form} noValidate onSubmit={(event) => photoError && event.preventDefault()}>
          <h1 className={styles.title}>{isEdit ? `Editar ${name || 'criança'}` : 'Cadastrar criança'}</h1>

          <section className={styles.group} aria-labelledby={`${yearId}-quem`}>
            <h2 id={`${yearId}-quem`} className={styles.groupTitle}>
              Quem é
            </h2>
            <TextField
              label="Apelido"
              name="nickname"
              autoComplete="off"
              maxLength={CHILD_NICKNAME_MAX_LENGTH}
              required
              hint="Como a criança gosta de ser chamada. É o que ela vê no app."
              value={nickname}
              onChange={(event) => setNickname(event.target.value)}
              error={state.fieldErrors?.nickname}
            />
            <div className={styles.field}>
              <label className={styles.label} htmlFor={yearId}>
                Ano de nascimento
              </label>
              <select
                id={yearId}
                name="birthYear"
                className={styles.select}
                defaultValue={state.values?.birthYear ?? String(child?.birthYear ?? currentYear - 8)}
                aria-invalid={yearError ? true : undefined}
                aria-describedby={yearError ? `${yearId}-error` : undefined}
              >
                {years.map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </select>
              {yearError && (
                <span id={`${yearId}-error`} className={styles.error}>
                  <Icon name="alerta" size="sm" />
                  {yearError}
                </span>
              )}
            </div>
          </section>

          <section className={styles.group} aria-labelledby={`${photoId}-avatar`}>
            <h2 id={`${photoId}-avatar`} className={styles.groupTitle}>
              Avatar
            </h2>
            <Segmented label="Cor" name="avatarTone" options={toneOptions} defaultValue={tone} onChange={setTone} />
            <span className={styles.label} id={`${photoId}-label`}>
              Foto (opcional)
            </span>
            <div className={styles.photoActions}>
              <input
                ref={fileInput}
                id={photoId}
                className={styles.file}
                type="file"
                name="photo"
                accept={PHOTO_ACCEPT}
                aria-labelledby={`${photoId}-label ${photoId}-button`}
                aria-describedby={photoMessage ? `${photoId}-error` : `${photoId}-hint`}
                onChange={pickPhoto}
              />
              <label id={`${photoId}-button`} htmlFor={photoId} className={buttonClassName({ variant: 'secondary', size: 'sm' })}>
                {shownPhoto ? 'Trocar foto' : 'Escolher foto'}
              </label>
              {shownPhoto && (
                <Button variant="quiet" size="sm" onClick={clearPhoto}>
                  Usar só o avatar
                </Button>
              )}
            </div>
            {isEdit && child.photoUrl && !keepPhoto && <input type="hidden" name="removePhoto" value="on" />}
            {photoMessage ? (
              <span id={`${photoId}-error`} className={styles.error}>
                <Icon name="alerta" size="sm" />
                {photoMessage}
              </span>
            ) : (
              <p id={`${photoId}-hint`} className={styles.hint}>
                JPEG, PNG ou WebP de até 2 MB. Tiramos a localização e os outros dados escondidos na foto antes de guardar. Só a família
                vê.
              </p>
            )}
          </section>

          {state.message && <Notice tone="danger">{state.message}</Notice>}

          <div className={styles.actions}>
            <Button type="submit" icon="check" disabled={pending}>
              {pending ? 'Salvando…' : isEdit ? 'Salvar alterações' : 'Cadastrar criança'}
            </Button>
            <Link href={cancelHref} className={buttonClassName({ variant: 'quiet' })}>
              Cancelar
            </Link>
          </div>
        </form>
        {children}
      </div>

      <aside className={styles.preview} aria-labelledby={`${photoId}-preview`}>
        <h2 id={`${photoId}-preview`} className={styles.groupTitle}>
          Como aparece
        </h2>
        <div className={styles.previewCard}>
          <Avatar name={name || 'Apelido'} tone={tone} src={shownPhoto} size="xl" />
          <strong className={styles.previewName}>{name || 'Apelido'}</strong>
          <span className={styles.hint}>Assim no Painel, na fila de confirmação e na entrada do app.</span>
        </div>
      </aside>
    </div>
  );
}
