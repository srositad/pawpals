import type { Meta, Result } from './model'
import { scoreCanvases } from './model'

export type Candidate = { label: string; canvas: HTMLCanvasElement; result: Result }

export function imageToCanvas(img: HTMLImageElement, maxSide = 1600): HTMLCanvasElement {
  const s = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight))
  const c = document.createElement('canvas')
  c.width = Math.round(img.naturalWidth * s); c.height = Math.round(img.naturalHeight * s)
  c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height)
  return c
}

/** Where is the pet? Bounding box of the activation map, mapped back from the padded square to image pixels. */
export function petBox(r: Result, w: number, h: number, thr = 0.35) {
  const n = r.camSize, s = Math.max(w, h)
  const padX = (s - w) / 2, padY = (s - h) / 2
  let x0 = n, y0 = n, x1 = -1, y1 = -1
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    if (r.cam[y * n + x] >= thr) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y) }
  }
  if (x1 < 0) return { x: 0, y: 0, w, h }
  const cell = s / n
  const bx = Math.max(0, x0 * cell - padX), by = Math.max(0, y0 * cell - padY)
  const ex = Math.min(w, (x1 + 1) * cell - padX), ey = Math.min(h, (y1 + 1) * cell - padY)
  return { x: bx, y: by, w: Math.max(1, ex - bx), h: Math.max(1, ey - by) }
}

function crop(src: HTMLCanvasElement, cx: number, cy: number, cw: number, ch: number) {
  const c = document.createElement('canvas')
  c.width = Math.round(cw); c.height = Math.round(ch)
  c.getContext('2d')!.drawImage(src, cx, cy, cw, ch, 0, 0, c.width, c.height)
  return c
}

/** Crop around the pet with a given margin and aspect ratio (width/height), kept inside the photo. */
function cropAround(src: HTMLCanvasElement, box: { x: number; y: number; w: number; h: number }, margin: number, aspect: number) {
  const W = src.width, H = src.height
  let cw = box.w * (1 + 2 * margin), ch = box.h * (1 + 2 * margin)
  if (cw / ch > aspect) ch = cw / aspect; else cw = ch * aspect
  const k = Math.min(1, W / cw, H / ch)
  cw *= k; ch *= k
  const cx = Math.min(Math.max(0, box.x + box.w / 2 - cw / 2), W - cw)
  const cy = Math.min(Math.max(0, box.y + box.h / 2 - ch / 2), H - ch)
  return crop(src, cx, cy, cw, ch)
}

/** Gentle auto-levels on brightness only (no colour shift): stretch luminance between its 1st and 99th percentile. */
export function enhance(src: HTMLCanvasElement) {
  const c = document.createElement('canvas')
  c.width = src.width; c.height = src.height
  const g = c.getContext('2d', { willReadFrequently: true })!
  g.drawImage(src, 0, 0)
  const im = g.getImageData(0, 0, c.width, c.height)
  const d = im.data
  const hist = new Uint32Array(256)
  for (let i = 0; i < d.length; i += 4) hist[Math.round(0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2])]++
  const total = d.length / 4
  let lo = 0, hi = 255, acc = 0
  for (let v = 0; v < 256; v++) { acc += hist[v]; if (acc > total * 0.01) { lo = v; break } }
  acc = 0
  for (let v = 255; v >= 0; v--) { acc += hist[v]; if (acc > total * 0.01) { hi = v; break } }
  const gain = Math.min(1.5, 255 / Math.max(1, hi - lo))
  const mid = (lo + hi) / 2
  for (let i = 0; i < d.length; i += 4)
    for (let ch = 0; ch < 3; ch++) {
      const v = (d[i + ch] - mid) * gain + 128
      d[i + ch] = 0.7 * v + 0.3 * d[i + ch]
    }
  g.putImageData(im, 0, 0)
  return c
}

export async function coach(photo: HTMLCanvasElement): Promise<{ original: Candidate; best: Candidate; all: Candidate[] }> {
  const [r0] = await scoreCanvases([{ src: photo, w: photo.width, h: photo.height }])
  const original: Candidate = { label: 'Your photo', canvas: photo, result: r0 }
  if (r0.petProb < 0.5) return { original, best: original, all: [original] }
  const box = petBox(r0, photo.width, photo.height)
  const cands: { label: string; canvas: HTMLCanvasElement }[] = []
  for (const [aspect, name] of [[1, 'square'], [4 / 5, 'portrait 4:5']] as const)
    for (const m of [0.08, 0.2, 0.4]) cands.push({ label: `Closer crop (${name})`, canvas: cropAround(photo, box, m, aspect) })
  const scored = await scoreCanvases(cands.map((c) => ({ src: c.canvas, w: c.canvas.width, h: c.canvas.height })))
  let all: Candidate[] = [original, ...cands.map((c, i) => ({ ...c, result: scored[i] }))].filter((c) => c.result.petProb >= 0.5)
  all.sort((a, b) => b.result.score - a.result.score)
  const top = all[0]
  const enh = enhance(top.canvas)
  const [re] = await scoreCanvases([{ src: enh, w: enh.width, h: enh.height }])
  all = [...all, { label: top === original ? 'Brighter colours' : `${top.label} + brighter colours`, canvas: enh, result: re }]
  all.sort((a, b) => b.result.score - a.result.score)
  return { original, best: all[0], all }
}

export type Tip = { flag: string; text: string; points: number }

const TIP_TEXT: Record<string, { when: 'low' | 'high'; text: string }> = {
  Eyes: { when: 'low', text: 'Get down to eye level so both eyes are clearly visible.' },
  Face: { when: 'low', text: 'Show the whole face, facing the camera.' },
  Near: { when: 'low', text: 'Move closer: the pet should fill most of the frame.' },
  'Subject Focus': { when: 'low', text: 'Keep the pet as the clear subject, with a plain background.' },
  Blur: { when: 'high', text: 'The photo looks blurry: use more light and hold the phone steady.' },
  Occlusion: { when: 'high', text: 'Something is blocking the pet (bars, cage, hands). Try an open spot.' },
  Info: { when: 'high', text: 'Avoid text or stickers on the photo; put details in the description.' },
  Collage: { when: 'high', text: 'Use one photo instead of a collage.' },
  Group: { when: 'high', text: 'One pet per photo works best for a profile picture.' },
  Human: { when: 'high', text: 'A friendly hand is fine, but keep people from taking over the photo.' },
  Action: { when: 'low', text: 'A playful action shot can add personality as a second photo.' },
  Accessory: { when: 'low', text: 'A toy or bandana can make the photo more memorable.' },
}

export function tips(r: Result, meta: Meta): Tip[] {
  const out: Tip[] = []
  for (const [flag, t] of Object.entries(TIP_TEXT)) {
    const p = r.flags[flag]
    if (p === undefined) continue
    const auc = meta.flag_auc[flag] ?? 0.5
    if (auc < 0.6) continue // only give tips the model can actually see
    const effect = meta.flag_effect_points[flag] ?? 0
    // only give a tip when the data says it helps: a missing flag must add points, a present flag must cost points
    const helps = t.when === 'low' ? effect > 0 : effect < 0
    const triggered = t.when === 'low' ? p < 0.4 : p > 0.6
    if (triggered && helps) out.push({ flag, text: t.text, points: Math.abs(effect) })
  }
  return out.sort((a, b) => b.points - a.points).slice(0, 4)
}

/** Share of shelter photos (training set, cross-validated) that score below s. */
export function percentile(s: number, meta: Meta) {
  const p = meta.score_percentiles
  if (!p || p.length < 2) return Math.round(Math.min(99, Math.max(1, s)))
  let i = 0
  while (i < p.length - 1 && p[i + 1] <= s) i++
  return Math.max(1, Math.min(99, i))
}

export function scoreLabel(pct: number) {
  if (pct >= 80) return 'Great'
  if (pct >= 55) return 'Good'
  if (pct >= 30) return 'Average'
  return 'Needs work'
}
