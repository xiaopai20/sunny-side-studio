import { HANDCRAFTED_REWARDS } from '../rewards/catalog';
import { NONE_IDS, type EquippedCosmetics } from '../rewards/types';
import { renderZombie } from '../ui/zombie';
import { hatSvg, scarfSvg } from '../ui/characters/cosmetics';

const KID_REWARDS = HANDCRAFTED_REWARDS.filter((r) => r.designedByKids);

export function kidWearablesEquipped(
  hatId: string,
  scarfId: string,
): EquippedCosmetics {
  return {
    ...NONE_IDS,
    hat: hatId,
    scarf: scarfId,
  };
}

export function renderProfileKidOutfit(
  profile: 'ellie' | 'youmi',
  hatId: string,
  scarfId: string,
): string {
  const tint = profile === 'ellie' ? '#b8e6c8' : '#b8e8b0';
  return renderZombie({
    character: profile === 'ellie' ? 'ellie-cute' : 'youmi-spiky',
    tint,
    equipped: kidWearablesEquipped(hatId, scarfId),
    scale: 1,
    mood: 'happy',
    scratch: false,
    animate: false,
  });
}

export function mountKidWearablesContact(app: HTMLElement): void {
  document.body.classList.add('qa-kid-contact');
  const cells = KID_REWARDS.map((r) => {
    const preview =
      r.category === 'scarf'
        ? `<svg class="zombie-svg qa-wearable-icon" viewBox="-60 -20 120 80" xmlns="http://www.w3.org/2000/svg">${scarfSvg(r.id, 18, 'ellie-cute')}</svg>`
        : r.category === 'hat'
          ? `<svg class="zombie-svg qa-wearable-icon" viewBox="-70 -90 140 160" xmlns="http://www.w3.org/2000/svg">${hatSvg(r.id, -8, 'classic')}</svg>`
          : '';
    return `<figure class="qa-kid-cell">
      ${preview}
      <figcaption>${r.emoji} ${r.label}</figcaption>
    </figure>`;
  }).join('');

  app.innerHTML = `
    <div class="qa-kid-contact-sheet" role="img" aria-label="Kid-designed wearables contact sheet">
      <h1>Kid-designed wearables</h1>
      <div class="qa-kid-grid">${cells}</div>
    </div>`;
}