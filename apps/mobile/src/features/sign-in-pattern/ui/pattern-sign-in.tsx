import { useState } from 'react';
import { useWindowDimensions } from 'react-native';
import { PatternGrid, useTheme } from '@rotininha/ui-mobile';
import { AuthRequestError, errorMessage } from '../../../shared/api/index.ts';
import { useAccess } from '../../../shared/session/index.ts';
import { feedbackFor, idleFeedback, lockedFeedback, type SignInFeedback } from '../model/sign-in-feedback.ts';

export interface PatternSignInProps {
  childId: string;
  nickname: string;
  /** Pausa que já vinha do servidor ao abrir a tela. */
  lockedUntil: string | null;
  onSignedIn: () => void;
}

/** A Criança desenha o caminho dela para entrar (ADR-0017, regras 5 e 6). */
export function PatternSignIn({ childId, nickname, lockedUntil, onSignedIn }: PatternSignInProps) {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const { signInWithPattern } = useAccess();
  const [feedback, setFeedback] = useState<SignInFeedback>(lockedUntil ? lockedFeedback(lockedUntil) : idleFeedback);
  const [attempt, setAttempt] = useState(0);
  const size = Math.min(width - theme.spacing['space-5'] * 2, theme.size['target-kid'] * 5);

  async function drawn(points: number[]) {
    try {
      await signInWithPattern(childId, points);
      setFeedback({ status: 'success', message: `Oi, ${nickname}! Vamos começar?` });
      onSignedIn();
    } catch (error) {
      const code = error instanceof AuthRequestError ? error.code : 'request.failed';
      const until = error instanceof AuthRequestError ? error.lockedUntil : null;
      setFeedback(feedbackFor(code, until, errorMessage(error)));
      setAttempt((n) => n + 1);
    }
  }

  return (
    <PatternGrid
      key={attempt}
      size={size}
      status={feedback.status}
      message={feedback.message}
      onComplete={drawn}
      onTooShort={() => setFeedback({ status: 'retry', message: 'Ligue pelo menos 4 pontos.' })}
      accessibilityLabel={`Grade para ${nickname} desenhar o caminho`}
    />
  );
}
