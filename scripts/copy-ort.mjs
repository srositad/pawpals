// Copies the onnxruntime-web runtime files into public/ort so the app can load them from its own site.
import fs from 'node:fs'
const src = 'node_modules/onnxruntime-web/dist/'
fs.mkdirSync('public/ort', { recursive: true })
for (const f of ['ort-wasm-simd-threaded.mjs', 'ort-wasm-simd-threaded.wasm']) fs.copyFileSync(src + f, 'public/ort/' + f)
