/** Decorative moew / Bla Bla Bla bubbles (Youmi only) — always on in play, never spoken. */

let activeTimer = 0;
let activeLeft = true;
let resizeHandler: (() => void) | null = null;

export function youmiChatterGameMarkup(): string {
  return `
    <div class="youmi-side-chatter youmi-chatter-active-left" data-youmi-chatter aria-hidden="true">
      <div class="youmi-chatter-slot youmi-chatter-slot--left">
        <div class="youmi-chatter-bubble youmi-chatter-bubble--game youmi-chatter-bubble--moew">
          <span class="youmi-moew-label">moew</span>
        </div>
      </div>
      <div class="youmi-chatter-slot youmi-chatter-slot--right">
        <div class="youmi-chatter-bubble youmi-chatter-bubble--game youmi-chatter-bubble--bla">
          <span class="youmi-bla-cycle" aria-hidden="true">
            <span class="youmi-bla-frame">Bla</span>
            <span class="youmi-bla-frame">Bla Bla</span>
            <span class="youmi-bla-frame">Bla Bla Bla</span>
          </span>
        </div>
      </div>
    </div>`;
}

export function youmiChatterCardMarkup(): string {
  return `
    <div class="youmi-card-chatter" aria-hidden="true">
      <div class="youmi-chatter-bubble youmi-chatter-bubble--card youmi-chatter-bubble--left">moew</div>
      <div class="youmi-chatter-bubble youmi-chatter-bubble--card youmi-chatter-bubble--right">Bla Bla Bla</div>
    </div>`;
}

function chatterEl(): HTMLElement | null {
  return document.querySelector('[data-youmi-chatter]');
}

function applyActiveSide(): void {
  const wrap = chatterEl();
  if (!wrap) return;
  wrap.classList.toggle('youmi-chatter-active-left', activeLeft);
  wrap.classList.toggle('youmi-chatter-active-right', !activeLeft);
}

export function syncYoumiChatterDock(suppressed: boolean): void {
  const dock = document.getElementById('zombie-dock');
  const wrap = chatterEl();
  if (!dock || !wrap) return;
  dock.classList.toggle('youmi-chatter-suppressed', suppressed);
  wrap.classList.toggle('youmi-chatter-hidden', suppressed);
  updateChatterCompact();
  if (!suppressed) applyActiveSide();
}

function updateChatterCompact(): void {
  const wrap = chatterEl();
  const dock = document.getElementById('zombie-dock');
  if (!wrap || !dock) return;
  const portrait = window.matchMedia('(orientation: portrait)').matches;
  const tight =
    window.innerWidth < 420 ||
    (portrait && window.innerWidth < 560) ||
    window.innerHeight < 640;
  wrap.classList.toggle('youmi-chatter-compact', tight);
  dock.classList.toggle('youmi-chatter-compact', tight);
}

export function startYoumiIdleChatter(
  suppressed: () => boolean,
): void {
  stopYoumiIdleChatter();
  activeLeft = true;
  applyActiveSide();
  updateChatterCompact();
  resizeHandler = () => updateChatterCompact();
  window.addEventListener('resize', resizeHandler);

  activeTimer = window.setInterval(() => {
    if (suppressed()) return;
    activeLeft = !activeLeft;
    applyActiveSide();
  }, 1500);
}

export function stopYoumiIdleChatter(): void {
  window.clearInterval(activeTimer);
  activeTimer = 0;
  if (resizeHandler) {
    window.removeEventListener('resize', resizeHandler);
    resizeHandler = null;
  }
}