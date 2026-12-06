import { describe, expect, it } from 'vitest';
import {
  BUBBLE_MAX_FRAME_STEP,
  createBubbles,
  rescaleBubblesForViewport,
  updateBubbles,
} from './bubbles';

describe('bubble anchors', () => {
  it('floats smoothly without large frame jumps', () => {
    const bubs = createBubbles(
      [3, 7, 9],
      400,
      600,
      1,
      { x: 200, y: 580 },
      [],
    );
    let maxStep = 0;
    const dt = 1 / 60;
    for (let step = 0; step < 240; step++) {
      const before = bubs.map((b) => ({ id: b.id, x: b.x, y: b.y }));
      updateBubbles(bubs, dt, 400, 600, 12, step * dt);
      for (const b of bubs) {
        const prev = before.find((p) => p.id === b.id)!;
        const d = Math.hypot(b.x - prev.x, b.y - prev.y);
        maxStep = Math.max(maxStep, d);
      }
    }
    expect(maxStep).toBeLessThanOrEqual(BUBBLE_MAX_FRAME_STEP + 0.25);
  });

  it('rescales proportionally without changing relative anchors', () => {
    const bubs = createBubbles([2, 4], 200, 300, 1, { x: 100, y: 290 }, []);
    const nx = 400;
    const ny = 600;
    const relBefore = bubs.map((b) => ({
      id: b.id,
      rx: b.anchorX / 200,
      ry: b.anchorY / 300,
    }));
    rescaleBubblesForViewport(bubs, 200, 300, nx, ny);
    for (const b of bubs) {
      const r = relBefore.find((x) => x.id === b.id)!;
      expect(b.anchorX / nx).toBeCloseTo(r.rx, 5);
      expect(b.anchorY / ny).toBeCloseTo(r.ry, 5);
    }
  });
});