import { applyShots } from './director'
export type Shot = { from: number; to: number; box: [number, number, number, number]; cx: number }
/** `still`: a single cut-out image used for every frame (placeholder until the video is cut) */
export type Manifest = { w: number; h: number; count: number; shots: Shot[]; still?: { lg: string; sm: string } }

const BASE = import.meta.env.BASE_URL

export const frames: (HTMLImageElement | null)[] = []
/** the portrait cut-out once loaded (the loader samples it into particles) */
export let stillImg: HTMLImageElement | null = null

/** Fetch with byte-level progress, so the loader's counter moves continuously. */
async function fetchImage(url: string, onP: (p: number) => void): Promise<HTMLImageElement> {
  let blob: Blob
  try {
    const res = await fetch(url)
    const total = Number(res.headers.get('content-length')) || 0
    if (res.body && total) {
      const reader = res.body.getReader()
      const chunks: BlobPart[] = []
      let got = 0
      for (;;) {
        const { done, value } = await reader.read()
        if (done) break
        chunks.push(value as BlobPart)
        got += value.length
        onP(Math.min(0.97, got / total))
      }
      blob = new Blob(chunks, { type: res.headers.get('content-type') || 'image/webp' })
    } else {
      blob = await res.blob()
    }
  } catch {
    blob = new Blob()
  }
  const img = new Image()
  img.src = blob.size ? URL.createObjectURL(blob) : url
  await new Promise<void>((r) => { img.onload = () => img.decode().then(() => r(), () => r()); img.onerror = () => r() })
  onP(1)
  return img
}

/**
 * Where the hero draws the portrait (CSS px). Shared by the canvas stage and the
 * loader, so the particle portrait lands exactly on the real one.
 */
export function heroPortraitRect(vw: number, vh: number, x = 0.7, k = 1) {
  if (!manifest) return null
  const sh = manifest.shots[0]
  const mobile = vw < 820
  const sc = mobile ? Math.min((vh * 0.74) / 900, (vw * 1.05) / sh.box[2]) : (vh * k) / 900
  const offX = (mobile ? 0.5 : x) * vw - sh.cx * 1600 * sc
  const offY = vh - 900 * sc
  const [bx, by, bw, bh] = sh.box
  return { x: offX + bx * sc, y: offY + by * sc, w: bw * sc, h: bh * sc }
}
export let manifest: Manifest | null = null
export let loadedCount = 0

export function shotOf(i: number): Shot {
  const s = manifest!.shots
  for (const sh of s) if (i >= sh.from && i <= sh.to) return sh
  return s[s.length - 1]
}

export function getFrame(i: number): HTMLImageElement | null {
  if (!manifest) return null
  if (frames[i]) return frames[i]
  const sh = shotOf(i)
  for (let d = 1; d < 40; d++) {
    if (i - d >= sh.from && frames[i - d]) return frames[i - d]
    if (i + d <= sh.to && frames[i + d]) return frames[i + d]
  }
  return null
}

/** Progressive loader: coarse frames first, then fills the gaps. */
export async function loadFrames(onProgress: (p: number) => void): Promise<void> {
  const res = await fetch(`${BASE}frames/manifest.json`)
  manifest = await res.json()
  applyShots(manifest!.shots)
  const n = manifest!.count
  const dir = window.innerWidth < 820 || (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData ? 'sm' : 'lg'
  if (manifest!.still) {
    const img = await fetchImage(`${BASE}frames/${manifest!.still[dir]}`, onProgress)
    stillImg = img
    for (let i = 0; i < n; i++) frames[i] = img
    loadedCount = n
    onProgress(1)
    return
  }
  const order: number[] = []
  const seen = new Set<number>()
  for (const stride of [8, 4, 2, 1]) {
    for (let i = 0; i < n; i += stride) if (!seen.has(i)) { seen.add(i); order.push(i) }
    // make sure shot boundaries are always present early
    for (const s of manifest!.shots) for (const b of [s.from, s.to]) if (!seen.has(b)) { seen.add(b); order.push(b) }
  }
  const essential = order.slice(0, Math.ceil(n / 4) + 8)
  const essentialSet = new Set(essential)
  let done = 0
  const load = (i: number) =>
    new Promise<void>((resolve) => {
      const img = new Image()
      img.decoding = 'async'
      img.src = `${BASE}frames/${dir}/f${String(i).padStart(3, '0')}.webp`
      const fin = () => {
        frames[i] = img
        loadedCount++
        if (essentialSet.has(i)) { done++; onProgress(done / essential.length) }
        resolve()
      }
      img.onload = () => {
        if (img.decode) img.decode().then(fin, fin)
        else fin()
      }
      img.onerror = () => resolve()
    })

  const pool = async (list: number[], conc: number) => {
    let k = 0
    await Promise.all(
      Array.from({ length: conc }, async () => {
        while (k < list.length) await load(list[k++])
      }),
    )
  }
  await pool(essential, 8)
  // rest in background
  pool(order.slice(essential.length), 4)
}
