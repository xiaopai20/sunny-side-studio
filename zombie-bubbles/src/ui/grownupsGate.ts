import type { ProfileId } from '../assets/config';
import { PROFILE_META } from '../assets/config';

export const GROWNUPS_GATE_ANSWER = 56;

export function renderGrownupsOverlay(): string {
  const profiles = (['ellie', 'youmi'] as const)
    .map(
      (id) =>
        `<option value="${id}">${PROFILE_META[id].displayName}</option>`,
    )
    .join('');
  return `
    <div class="grownups-overlay" hidden data-grownups-overlay>
      <div class="grownups-panel" role="dialog" aria-labelledby="grownups-title">
        <h3 id="grownups-title">Grown-ups</h3>
        <p class="grownups-question">What is 7 × 8?</p>
        <input class="grownups-answer" type="number" inputmode="numeric" placeholder="?" />
        <label class="grownups-level-label">
          Child
          <select class="grownups-profile">${profiles}</select>
        </label>
        <label class="grownups-level-label">
          Set level
          <input class="grownups-level" type="number" min="1" max="99" value="1" />
        </label>
        <div class="grownups-actions">
          <button type="button" class="text-btn grownups-cancel">Cancel</button>
          <button type="button" class="primary-btn grownups-save">Save level</button>
        </div>
        <p class="grownups-err" hidden data-grownups-err>Try the times table again.</p>
      </div>
    </div>`;
}

export function bindGrownupsGate(
  app: ParentNode,
  opts: {
    getLevel: (id: ProfileId) => number;
    onSave: (id: ProfileId, level: number) => void;
  },
): void {
  const overlay = app.querySelector<HTMLElement>('[data-grownups-overlay]');
  if (!overlay) return;
  const err = app.querySelector<HTMLElement>('[data-grownups-err]');
  const answer = app.querySelector<HTMLInputElement>('.grownups-answer');
  const levelInput = app.querySelector<HTMLInputElement>('.grownups-level');
  const profileSelect = app.querySelector<HTMLSelectElement>('.grownups-profile');

  let holdTimer = 0;

  const open = () => {
    const id = (profileSelect?.value ?? 'ellie') as ProfileId;
    if (levelInput) levelInput.value = String(opts.getLevel(id));
    if (answer) answer.value = '';
    err?.setAttribute('hidden', '');
    overlay.hidden = false;
    answer?.focus();
  };
  const close = () => {
    overlay.hidden = true;
  };

  app.querySelector('.grownups-cancel')?.addEventListener('click', close);
  app.querySelector('.grownups-save')?.addEventListener('click', () => {
    const n = Number(answer?.value);
    if (n !== GROWNUPS_GATE_ANSWER) {
      err?.removeAttribute('hidden');
      return;
    }
    const id = (profileSelect?.value ?? 'ellie') as ProfileId;
    const lv = Number(levelInput?.value ?? 1);
    opts.onSave(id, lv);
    close();
  });

  profileSelect?.addEventListener('change', () => {
    const id = profileSelect.value as ProfileId;
    if (levelInput) levelInput.value = String(opts.getLevel(id));
  });

  const grownupsBtn = app.querySelector<HTMLElement>('.grownups-hold-btn');
  const clearHold = () => {
    window.clearTimeout(holdTimer);
    grownupsBtn?.classList.remove('grownups-holding');
  };
  grownupsBtn?.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    grownupsBtn.classList.add('grownups-holding');
    holdTimer = window.setTimeout(() => {
      grownupsBtn.classList.remove('grownups-holding');
      open();
    }, 2000);
  });
  grownupsBtn?.addEventListener('pointerup', clearHold);
  grownupsBtn?.addEventListener('pointerleave', clearHold);
  grownupsBtn?.addEventListener('pointercancel', clearHold);
}