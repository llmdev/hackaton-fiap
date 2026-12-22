import { Avatar, type AvatarSize } from '@rotininha/ui-web';
import type { ChildView } from '../model/child-view.ts';

export interface ChildAvatarProps {
  child: Pick<ChildView, 'nickname' | 'avatarTone' | 'photoUrl'>;
  size?: AvatarSize;
}

/** Foto da criança, ou a inicial do apelido sobre o tom escolhido. */
export function ChildAvatar({ child, size = 'md' }: ChildAvatarProps) {
  return <Avatar name={child.nickname} tone={child.avatarTone} src={child.photoUrl} size={size} />;
}
