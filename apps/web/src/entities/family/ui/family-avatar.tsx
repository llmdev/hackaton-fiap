import { Avatar, type AvatarSize } from '@rotininha/ui-web';
import type { FamilyView } from '../model/family-view.ts';

export interface FamilyAvatarProps {
  family: FamilyView;
  size?: AvatarSize;
}

/** Foto da Família, ou as iniciais do nome sobre o tom da manhã. */
export function FamilyAvatar({ family, size = 'lg' }: FamilyAvatarProps) {
  return <Avatar name={family.name} tone="manha" src={family.photoUrl} size={size} />;
}
