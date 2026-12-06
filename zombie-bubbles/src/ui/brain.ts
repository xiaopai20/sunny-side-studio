/** Small inline brain icon for the progress meter. */
export function brainChunkMarkup(filled: boolean): string {
  const fill = filled ? '#ff8fab' : '#ffd6e5';
  const stroke = filled ? '#e84d7a' : '#f08ab0';
  const fold = filled ? '#ff6b9d' : '#ffc2d9';
  return `<span class="brain-chunk ${filled ? 'filled' : ''}" aria-hidden="true">
    <svg viewBox="0 0 26 22" class="brain-svg" role="presentation">
      <path d="M13 3 C8 3 4 7 4 12 C4 16 6 19 10 20 C11 21 13 21 14 20 C18 19 22 16 22 12 C22 7 18 3 13 3 Z"
        fill="${fill}" stroke="${stroke}" stroke-width="1.5"/>
      <path d="M9 10 C9 8 11 7 13 9 C15 7 17 8 17 10 C16 12 14 13 13 15 C12 13 10 12 9 10 Z"
        fill="${fold}" opacity="0.85"/>
      <path d="M7 9 Q7 6 10 7 M19 9 Q19 6 16 7" fill="none" stroke="${stroke}" stroke-width="1.2" stroke-linecap="round"/>
    </svg>
  </span>`;
}