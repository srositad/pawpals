import * as ort from 'onnxruntime-web/wasm'

export type Meta = {
  img_size: number
  mean: number[]
  std: number[]
  flags: string[]
  flag_auc: Record<string, number>
  flag_effect_points: Record<string, number>
  score_cv: Record<string, number>
  adoption: Record<string, unknown>
  recommended_model: string
  score_percentiles?: number[]
  n_train_photos?: number
}

export type Result = { petProb: number; score: number; flags: Record<string, number>; cam: Float32Array; camSize: number }

let session: ort.InferenceSession | null = null
let meta: Meta | null = null
const BASE = new URL(import.meta.env.BASE_URL, window.location.href).href

export async function loadModel(onProgress?: (msg: string) => void): Promise<Meta> {
  if (session && meta) return meta
  ort.env.wasm.wasmPaths = `${BASE}ort/`
  ort.env.wasm.numThreads = Math.min(4, navigator.hardwareConcurrency || 1)
  onProgress?.('Loading model…')
  meta = (await (await fetch(`${BASE}model/pawcoach_meta.json`)).json()) as Meta
  session = await ort.InferenceSession.create(`${BASE}model/pawcoach.onnx`, { executionProviders: ['wasm'] })
  return meta
}

/** Pad to square on black (same as training), resize, normalise. */
function toTensorData(src: CanvasImageSource, w: number, h: number, size: number, m: Meta, out: Float32Array, offset: number) {
  const c = document.createElement('canvas')
  c.width = size; c.height = size
  const g = c.getContext('2d', { willReadFrequently: true })!
  g.fillStyle = '#000'; g.fillRect(0, 0, size, size)
  const s = Math.max(w, h)
  const dw = (w / s) * size, dh = (h / s) * size
  g.imageSmoothingQuality = 'high'
  g.drawImage(src, (size - dw) / 2, (size - dh) / 2, dw, dh)
  const px = g.getImageData(0, 0, size, size).data
  const plane = size * size
  for (let i = 0; i < plane; i++) {
    out[offset + i] = (px[i * 4] / 255 - m.mean[0]) / m.std[0]
    out[offset + plane + i] = (px[i * 4 + 1] / 255 - m.mean[1]) / m.std[1]
    out[offset + 2 * plane + i] = (px[i * 4 + 2] / 255 - m.mean[2]) / m.std[2]
  }
}

export async function scoreCanvases(items: { src: CanvasImageSource; w: number; h: number }[]): Promise<Result[]> {
  if (!session || !meta) throw new Error('model not loaded')
  const size = meta.img_size
  const per = 3 * size * size
  const results: Result[] = []
  const BATCH = 4
  for (let b = 0; b < items.length; b += BATCH) {
    const chunk = items.slice(b, b + BATCH)
    const data = new Float32Array(per * chunk.length)
    chunk.forEach((it, i) => toTensorData(it.src, it.w, it.h, size, meta!, data, i * per))
    const out = await session.run({ image: new ort.Tensor('float32', data, [chunk.length, 3, size, size]) })
    const pet = out.pet_prob.data as Float32Array
    const score = out.score.data as Float32Array
    const flags = out.flags.data as Float32Array
    const cam = out.cam.data as Float32Array
    const camSize = out.cam.dims[1] as number
    const nf = meta.flags.length
    chunk.forEach((_, i) => {
      const f: Record<string, number> = {}
      meta!.flags.forEach((name, k) => (f[name] = flags[i * nf + k]))
      results.push({
        petProb: pet[i], score: score[i], flags: f,
        cam: cam.slice(i * camSize * camSize, (i + 1) * camSize * camSize), camSize,
      })
    })
  }
  return results
}
