import { Button } from '@rotininha/ui-web';
import { signOutAction } from '../api/sign-out-action.ts';

export interface SignOutButtonProps {
  className?: string;
}

/** Botão de sair: um formulário com Server Action, que funciona mesmo antes do JavaScript carregar. */
export function SignOutButton({ className }: SignOutButtonProps) {
  return (
    <form action={signOutAction} className={className}>
      <Button type="submit" variant="quiet" size="sm">
        Sair
      </Button>
    </form>
  );
}
