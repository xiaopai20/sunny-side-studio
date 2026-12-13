import cardArtUrl from '../assets/forest-violet-6th.jpg';
import { allHotspots, cutoutBackgroundStyles } from './hotspots';

function hotspotHtml(artUrl: string): string {
  return allHotspots()
    .map((h) => {
      const bg = cutoutBackgroundStyles(h);
      const idle = h.idleClass ? ` ${h.idleClass}` : '';
      return `
      <button
        type="button"
        class="hotspot interactive-item${idle}"
        data-interactive="${h.id}"
        style="left:${h.left}%;top:${h.top}%;width:${h.width}%;height:${h.height}%"
        aria-label="Interactive surprise"
      >
        <span
          class="hotspot-cutout"
          style="background-image:url(${artUrl});background-size:${bg.size};background-position:${bg.position}"
          aria-hidden="true"
        ></span>
        <span class="hotspot-glow" aria-hidden="true"></span>
      </button>`;
    })
    .join('');
}

export function assembleScene(): string {
  const art = cardArtUrl;
  return `
  <div class="card-scene" style="--card-art:url('${art}')">
    <header class="top-controls">
      <a class="studio-link" href="../">← Studio</a>
      <button type="button" class="sound-toggle" id="sound-toggle" aria-pressed="true">🔊 Sound</button>
    </header>
    <div class="sound-hint hidden" id="sound-hint">Tap anywhere for magical sounds ✨</div>

    <div class="stage-wrap">
      <motion class="card-frame" role="application" aria-label="Youmi's magical birthday card — tap everything!">
        <img class="card-base" src="${art}" width="1024" height="1024" alt="Forest Violet birthday card for Youmi turning six" draggable="false" />
        <div class="hotspot-layer">
          ${hotspotHtml(art)}
        </div>
        <div class="ambient-fireflies" aria-hidden="true"></div>
      </motion>
    </div>
  </div>`.replace('<motion class="card-frame"', '<div class="card-frame"').replace('</motion>', '</div>');
}