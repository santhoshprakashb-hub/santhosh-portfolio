/** How the opening sequence should run on this visit. */
export const SEEN_KEY = 'sb-intro-seen'

export type IntroMode = 'full' | 'short' | 'static'

export function introMode(): IntroMode {
  // ?intro=full|short|static forces a mode (handy for testing)
  const forced = new URLSearchParams(location.search).get('intro')
  if (forced === 'full' || forced === 'short' || forced === 'static') return forced
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return 'static'
  const nav = navigator as Navigator & { connection?: { saveData?: boolean } }
  if (nav.connection?.saveData) return 'static'
  try {
    const c = document.createElement('canvas')
    if (!c.getContext('webgl', { failIfMajorPerformanceCaveat: true })) return 'static'
  } catch {
    return 'static'
  }
  // seen already in this browser session (a reload): the same film, shortened
  try {
    if (sessionStorage.getItem(SEEN_KEY)) return 'short'
  } catch { /* storage blocked */ }
  return 'full'
}

/** fewer particles on small or low-power devices */
export function particleStep(vw: number) {
  const nav = navigator as Navigator & { deviceMemory?: number }
  const low = (nav.deviceMemory && nav.deviceMemory <= 4) || (navigator.hardwareConcurrency || 8) <= 4
  if (vw < 820) return low ? 6 : 5
  return low ? 4.6 : 3.4
}
