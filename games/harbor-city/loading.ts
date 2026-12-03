/** Loading stages are intentionally indeterminate: model bytes do not include scene/GPU preparation. */
export function setLoadingMessage(message: string): void {
  const status = document.getElementById('hc-loading-stage');
  if (status) status.textContent = message;
}

export function finishLoading(): void {
  document.getElementById('hc-loading')?.remove();
  document.getElementById('app')?.setAttribute('aria-busy', 'false');
}
