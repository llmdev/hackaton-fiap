// Componentes React DOM do design system Rotininha (ADR-0014). Só tokens de @rotininha/design-tokens,
// via variáveis CSS (`var(--primary)`), que o app injeta com `toCss()`.
export { Icon, iconNames, type IconName, type IconProps, type IconSize } from './lib/icon/icon.tsx';
export { Logo, type LogoProps } from './lib/logo/logo.tsx';
export { Button, buttonClassName, type ButtonClassOptions, type ButtonProps, type ButtonSize, type ButtonVariant } from './lib/button/button.tsx';
export { TextField, type TextFieldProps } from './lib/text-field/text-field.tsx';
export { Notice, type NoticeProps, type NoticeTone } from './lib/notice/notice.tsx';
export { Card, type CardProps } from './lib/card/card.tsx';
export { Avatar, avatarInitials, type AvatarProps, type AvatarSize, type AvatarTone } from './lib/avatar/avatar.tsx';
export { Segmented, type SegmentedOption, type SegmentedProps } from './lib/segmented/segmented.tsx';
export { PhotoField, type PhotoFieldProps, type PhotoFieldState } from './lib/photo-field/photo-field.tsx';
export { Switch, type SwitchProps } from './lib/switch/switch.tsx';
export { Select, type SelectOption, type SelectProps } from './lib/select/select.tsx';
export { ChipGroup, type ChipGroupProps, type ChipOption } from './lib/chip-group/chip-group.tsx';
