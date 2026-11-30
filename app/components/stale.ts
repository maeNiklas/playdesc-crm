// Upptäcker att sidan kommer från en äldre version av appen (ny deploy sedan sidan laddades).
// Då finns inte serveråtgärden/koden kvar och sidan måste laddas om.

export function isStaleDeployError(e: unknown) {
  const m = String((e as Error)?.message ?? e ?? '');
  return /Failed to find Server Action|older or newer deployment|ChunkLoadError|Loading chunk .* failed|Failed to fetch dynamically imported module/i.test(m)
    || (e as Error)?.name === 'ChunkLoadError';
}

/** Laddar om sidan en gång (skyddar mot omladdningsloop). Returnerar true om omladdning startades. */
export function reloadOnce() {
  try {
    const key = 'pd-crm-reloaded';
    const last = Number(sessionStorage.getItem(key) ?? 0);
    if (Date.now() - last < 30_000) return false;
    sessionStorage.setItem(key, String(Date.now()));
  } catch { /* privat läge – ladda om ändå */ }
  window.location.reload();
  return true;
}
