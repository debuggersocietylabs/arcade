import { getHighScore } from '@shared/storage';

for (const card of document.querySelectorAll<HTMLElement>('a.card[data-game]')) {
  const best = getHighScore(card.dataset.game!);
  if (best <= 0) continue;
  const label = document.createElement('span');
  label.className = 'best';
  label.textContent = `Best ${best}`;
  card.querySelector('.card-text')?.append(label);
}
