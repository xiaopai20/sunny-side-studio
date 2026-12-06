export type WrongReactionId = 'dizzy' | 'sneeze' | 'hair-boing' | 'goofy';

export type WrongReactionSound = 'boing' | 'wah';

const REACTIONS: {
  id: WrongReactionId;
  lines: string[];
  sound: WrongReactionSound;
}[] = [
  {
    id: 'dizzy',
    lines: ['Brain wobble!', 'Whoa, spinny brain!'],
    sound: 'wah',
  },
  {
    id: 'sneeze',
    lines: ['Ah-ah-achoo!', 'Oopsie, my brain fell out!'],
    sound: 'boing',
  },
  {
    id: 'hair-boing',
    lines: ['Boing!', 'My hair bounced my brain away!'],
    sound: 'boing',
  },
  {
    id: 'goofy',
    lines: ['Oopsie, my brain fell out!', 'Silly zombie moment!'],
    sound: 'wah',
  },
];

export function pickWrongReaction(): {
  id: WrongReactionId;
  line: string;
  sound: WrongReactionSound;
} {
  const r = REACTIONS[Math.floor(Math.random() * REACTIONS.length)]!;
  const line = r.lines[Math.floor(Math.random() * r.lines.length)]!;
  return { id: r.id, line, sound: r.sound };
}