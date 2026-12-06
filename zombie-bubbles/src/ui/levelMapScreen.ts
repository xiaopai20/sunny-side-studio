import type { ProfileId } from '../assets/config';
import { PROFILE_META } from '../assets/config';
import type { ProfileState } from '../storage/profile';
import {
  levelMapMaxStone,
  rewardEmojiForLevel,
  stoneState,
  type LevelStoneState,
} from '../progress/levelMap';

function stoneButton(
  level: number,
  state: LevelStoneState,
  emoji: string,
  profileName: string,
): string {
  const locked = state === 'locked';
  const attrs = locked
    ? 'type="button" disabled'
    : `type="button" data-level-pick="${level}"`;
  const tag =
    state === 'goal'
      ? '<span class="level-stone-sparkle" aria-hidden="true">✨</span>'
      : state === 'locked'
        ? '<span class="level-stone-lock" aria-hidden="true">🔒</span>'
        : level > 1
          ? `<span class="level-stone-reward" aria-hidden="true">${emoji}</span>`
          : '';
  const stateClass = `level-stone--${state}`;
  return `
    <button class="level-stone ${stateClass}" ${attrs}
      aria-label="${locked ? `Level ${level} locked` : `Play level ${level} as ${profileName}`}">
      <span class="level-stone-num">${level}</span>
      ${tag}
    </button>`;
}

export function renderLevelMapScreen(
  id: ProfileId,
  profile: ProfileState,
): string {
  const meta = PROFILE_META[id];
  const max = levelMapMaxStone(profile.level);
  const stones: string[] = [];
  for (let lv = 1; lv <= max; lv++) {
    const st = stoneState(lv, profile.level);
    stones.push(
      stoneButton(lv, st, rewardEmojiForLevel(id, lv), meta.displayName),
    );
  }
  return `
    <div class="scene level-map-scene" data-level-map-profile="${id}">
      <header class="level-map-header">
        <button class="text-btn level-map-back" type="button">← Home</button>
        <h2>${meta.displayName}'s levels</h2>
        <p class="level-map-sub">Tap a stone to play. Sparkle is your next level!</p>
      </header>
      <div class="level-map-path" role="list">
        ${stones.join('')}
      </div>
      <p class="level-map-practice-hint">Lower levels are practice — rewards only on level ${profile.level}.</p>
    </div>`;
}

export function bindLevelMapScreen(
  root: ParentNode,
  onPick: (level: number) => void,
  onBack: () => void,
): void {
  root.querySelector('.level-map-back')?.addEventListener('click', onBack);
  root.querySelectorAll('[data-level-pick]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const lv = Number((btn as HTMLElement).dataset.levelPick);
      if (Number.isFinite(lv)) onPick(lv);
    });
  });
}