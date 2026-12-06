import type { ProfileId } from '../assets/config';

export type WrongReactionId = 'dizzy' | 'sneeze' | 'hair-boing' | 'goofy';

export type WrongReactionSound = 'boing' | 'wah';

export type WrongReactionPick = {
  id: WrongReactionId;
  line: string;
  spoken?: string;
  sound: WrongReactionSound;
};

const GENERIC: WrongReactionPick[] = [
  {
    id: 'dizzy',
    line: 'Brain wobble!',
    sound: 'wah',
  },
  {
    id: 'dizzy',
    line: 'Whoa, spinny brain!',
    sound: 'wah',
  },
  {
    id: 'sneeze',
    line: 'Oopsie, my brain fell out!',
    sound: 'boing',
  },
  {
    id: 'hair-boing',
    line: 'Boing! My brain bounced away!',
    sound: 'boing',
  },
  {
    id: 'goofy',
    line: 'Silly zombie moment!',
    sound: 'wah',
  },
  {
    id: 'goofy',
    line: 'Whoops! Brain on the loose!',
    sound: 'wah',
  },
];

const YOUMI_LINES: WrongReactionPick[] = [
  {
    id: 'goofy',
    line: 'Meow! My brain went meow-t!',
    spoken: 'Meow! My brain went meow tee!',
    sound: 'wah',
  },
  {
    id: 'dizzy',
    line: "Bla bla bla... where's my brain?",
    sound: 'wah',
  },
  {
    id: 'goofy',
    line: 'Bla bla bla!',
    sound: 'boing',
  },
  {
    id: 'hair-boing',
    line: 'Moew moew!',
    spoken: 'Meow meow!',
    sound: 'boing',
  },
  ...GENERIC,
];

function pickFrom(pool: WrongReactionPick[]): WrongReactionPick {
  return pool[Math.floor(Math.random() * pool.length)]!;
}

export function pickWrongReaction(profile: ProfileId): WrongReactionPick {
  if (profile === 'youmi') {
    if (Math.random() < 0.55) {
      return pickFrom(YOUMI_LINES.slice(0, 4));
    }
    return pickFrom(YOUMI_LINES);
  }
  return pickFrom(GENERIC);
}