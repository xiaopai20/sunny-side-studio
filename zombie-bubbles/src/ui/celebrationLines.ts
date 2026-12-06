import type { ProfileId } from '../assets/config';

export function pickCorrectCelebration(profile: ProfileId): {
  line: string;
  spoken?: string;
  speak: boolean;
} {
  if (profile !== 'youmi') {
    return { line: 'Yum!', speak: false };
  }
  const r = Math.random();
  if (r < 0.28) return { line: 'Meow!', spoken: 'Meow!', speak: true };
  if (r < 0.48) return { line: 'Bla bla bla!', speak: true };
  if (r < 0.58) return { line: 'Moew!', spoken: 'Meow!', speak: true };
  return { line: 'Yum!', speak: false };
}