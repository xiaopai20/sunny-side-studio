import {
  balloonPool,
  buntingPool,
  cakePool,
  candlePool,
  crownPool,
  domePool,
  forestLightsPool,
  greetingPool,
  leafLeftPool,
  leafRightPool,
  miniCakePool,
  starCharmPool,
  violetBodyPool,
} from './reactions';
import type { ReactionPool } from './reactions';

export function poolForHotspot(id: string, poolIndex?: number): ReactionPool {
  if (id.startsWith('balloon-')) {
    const n = poolIndex ?? Number(id.split('-')[1] ?? 0);
    return balloonPool(n);
  }
  if (id.startsWith('flag-')) {
    const n = poolIndex ?? Number(id.split('-')[1] ?? 0);
    return buntingPool(n);
  }
  if (id.startsWith('candle-')) {
    const n = poolIndex ?? Number(id.split('-')[1] ?? 0);
    return candlePool(n);
  }
  switch (id) {
    case 'violet':
      return violetBodyPool;
    case 'crown':
      return crownPool;
    case 'leaf-left':
      return leafLeftPool;
    case 'leaf-right':
      return leafRightPool;
    case 'cake':
      return cakePool;
    case 'mini-cake':
      return miniCakePool;
    case 'dome':
      return domePool;
    case 'star':
      return starCharmPool;
    case 'greeting':
      return greetingPool;
    case 'starburst-left':
    case 'starburst-right':
      return forestLightsPool;
    default:
      return violetBodyPool;
  }
}