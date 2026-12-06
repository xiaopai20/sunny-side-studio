/** Decorative moew / Bla Bla Bla bubbles (Youmi only) — never spoken. */

let loopTimeout = 0;
let hideTimeout = 0;
let nextSide: 'left' | 'right' = 'left';

const QA = new URLSearchParams(location.search).has('qa');

export function youmiChatterGameMarkup(): string {
  return `
    <div class="youmi-side-chatter" data-youmi-chatter aria-hidden="true">
      <div class="youmi-chatter-slot youmi-chatter-slot--left">
        <div class="youmi-chatter-bubble">moew</div>
      </div>
      <div class="youmi-chatter-slot youmi-chatter-slot--right">
        <div class="youmi-chatter-bubble">Bla Bla Bla</div>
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

export function syncYoumiChatterDock(
  suppressed: boolean,
): void {
  const dock = document.getElementById('zombie-dock');
  const wrap = chatterEl();
  if (!dock || !wrap) return;
  dock.classList.toggle('youmi-chatter-suppressed', suppressed);
  wrap.classList.toggle('youmi-chatter-hidden', suppressed);
  updateChatterCompact();
}

function clearShowClasses(wrap: HTMLElement): void {
  wrap.classList.remove(
    'youmi-chatter-show-left',
    'youmi-chatter-show-right',
  );
}

export function forceYoumiIdleChatter(side: 'left' | 'right'): void {
  const wrap = chatterEl();
  if (!wrap) return;
  clearShowClasses(wrap);
  void wrap.offsetWidth;
  wrap.classList.add(
    side === 'left' ? 'youmi-chatter-show-left' : 'youmi-chatter-show-right',
  );
}

function hideVisibleChatter(): void {
  const wrap = chatterEl();
  if (wrap) clearShowClasses(wrap);
}

function updateChatterCompact(): void {
  const wrap = chatterEl();
  if (!wrap) return;
  const dock = document.getElementById('zombie-dock');
  if (!dock) return;
  const narrow =
    window.innerWidth < 380 ||
    (window.matchMedia('(orientation: portrait)').matches &&
      window.innerWidth < 520);
  wrap.classList.toggle('youmi-chatter-compact', narrow);
  dock.classList.toggle('youmi-chatter-compact', narrow);
}

function scheduleLoop(suppressed: () => boolean): void {
  const wait = QA ? 400 + Math.random() * 400 : 6000 + Math.random() * 2000;
  loopTimeout = window.setTimeout(() => {
    if (suppressed()) {
      scheduleLoop(suppressed);
      return;
    }
    const wrap = chatterEl();
    if (wrap) {
      clearShowClasses(wrap);
      void wrap.offsetWidth;
      wrap.classList.add(
        nextSide === 'left'
          ? 'youmi-chatter-show-left'
          : 'youmi-chatter-show-right',
      );
      nextSide = nextSide === 'left' ? 'right' : 'left';
    }
    hideTimeout = window.setTimeout(() => {
      hideVisibleChatter();
      scheduleLoop(suppressed);
    }, 2500);
  }, wait);
}

export function startYoumiIdleChatter(
  suppressed: () => boolean,
): void {
  stopYoumiIdleChatter();
  nextSide = Math.random() < 0.5 ? 'left' : 'right';
  updateChatterCompact();
  window.addEventListener('resize', updateChatterCompact);
  scheduleLoop(suppressed);
}

export function stopYoumiIdleChatter(): void {
  window.clearTimeout(loopTimeout);
  window.clearTimeout(hideTimeout);
  loopTimeout = 0;
  hideTimeout = 0;
  window.removeEventListener('resize', updateChatterCompact);
  hideVisibleChatter();
}