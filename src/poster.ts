import QRCode from 'qrcode'

export type PetInfo = {
  name: string; species: string; age: string; sex: string; traits: string
  vaccinated: boolean; neutered: boolean; dewormed: boolean
  rescuer: string; contact: string; donateUrl: string; sponsor: string
}

export type PosterFormat = { id: string; label: string; w: number; h: number }
export const FORMATS: PosterFormat[] = [
  { id: 'post', label: 'Instagram / Facebook post (4:5)', w: 1080, h: 1350 },
  { id: 'story', label: 'Story / WhatsApp status (9:16)', w: 1080, h: 1920 },
  { id: 'print', label: 'A4 print poster', w: 1240, h: 1754 },
]

function wrap(g: CanvasRenderingContext2D, text: string, maxW: number) {
  const words = text.split(/\s+/); const lines: string[] = []; let cur = ''
  for (const w of words) { const t = cur ? cur + ' ' + w : w; if (g.measureText(t).width > maxW && cur) { lines.push(cur); cur = w } else cur = t }
  if (cur) lines.push(cur)
  return lines
}

function cover(g: CanvasRenderingContext2D, img: HTMLCanvasElement, x: number, y: number, w: number, h: number) {
  const s = Math.max(w / img.width, h / img.height)
  const sw = w / s, sh = h / s
  g.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, x, y, w, h)
}

export async function drawPoster(photo: HTMLCanvasElement, pet: PetInfo, fmt: PosterFormat, watermark: boolean) {
  const c = document.createElement('canvas'); c.width = fmt.w; c.height = fmt.h
  const g = c.getContext('2d')!
  const W = fmt.w, H = fmt.h, pad = Math.round(W * 0.06)
  g.fillStyle = '#fff8f0'; g.fillRect(0, 0, W, H)
  const photoH = Math.round(H * 0.58)
  cover(g, photo, 0, 0, W, photoH)
  // headline band
  g.fillStyle = '#e85d3a'; g.fillRect(0, photoH, W, Math.round(H * 0.075))
  g.fillStyle = '#fff'; g.font = `700 ${Math.round(W * 0.06)}px system-ui, sans-serif`; g.textBaseline = 'middle'
  g.fillText(`Adopt ${pet.name || 'me'}!`, pad, photoH + H * 0.0375)
  let y = photoH + H * 0.075 + pad * 0.8
  g.fillStyle = '#2b2118'; g.textBaseline = 'top'
  g.font = `600 ${Math.round(W * 0.036)}px system-ui, sans-serif`
  const facts = [pet.species, pet.age, pet.sex].filter(Boolean).join(' · ')
  g.fillText(facts, pad, y); y += W * 0.055
  const health = [pet.vaccinated && 'Vaccinated', pet.dewormed && 'Dewormed', pet.neutered && 'Neutered'].filter(Boolean).join(' · ')
  if (health) { g.font = `500 ${Math.round(W * 0.03)}px system-ui, sans-serif`; g.fillStyle = '#3d7a4f'; g.fillText('✓ ' + health, pad, y); y += W * 0.05 }
  g.fillStyle = '#2b2118'; g.font = `400 ${Math.round(W * 0.032)}px system-ui, sans-serif`
  const qrSize = Math.round(W * 0.26)
  for (const line of wrap(g, pet.traits, W - pad * 3 - qrSize).slice(0, 4)) { g.fillText(line, pad, y); y += W * 0.045 }
  // footer: contact + donation QR
  const footY = H - pad - qrSize
  g.font = `600 ${Math.round(W * 0.03)}px system-ui, sans-serif`
  if (pet.rescuer) g.fillText(pet.rescuer, pad, footY + qrSize * 0.25)
  g.font = `400 ${Math.round(W * 0.028)}px system-ui, sans-serif`
  if (pet.contact) g.fillText(pet.contact, pad, footY + qrSize * 0.45)
  if (pet.sponsor) { g.fillStyle = '#8a7b6d'; g.fillText(`Poster sponsored by ${pet.sponsor}`, pad, footY + qrSize * 0.75) }
  if (pet.donateUrl) {
    const qr = document.createElement('canvas')
    await QRCode.toCanvas(qr, pet.donateUrl, { width: qrSize, margin: 1 })
    g.drawImage(qr, W - pad - qrSize, footY, qrSize, qrSize)
    g.fillStyle = '#2b2118'; g.font = `600 ${Math.round(W * 0.024)}px system-ui, sans-serif`; g.textAlign = 'center'
    g.fillText('Scan to help with my care', W - pad - qrSize / 2, footY - W * 0.035); g.textAlign = 'left'
  }
  if (watermark) {
    g.save(); g.translate(W / 2, H / 2); g.rotate(-Math.PI / 6)
    g.fillStyle = 'rgba(255,255,255,0.45)'; g.font = `800 ${Math.round(W * 0.09)}px system-ui, sans-serif`; g.textAlign = 'center'
    g.fillText('PawCoach preview', 0, 0); g.restore()
  }
  return c
}

export function caption(pet: PetInfo) {
  const health = [pet.vaccinated && 'vaccinated', pet.dewormed && 'dewormed', pet.neutered && 'neutered'].filter(Boolean).join(', ')
  return [
    `Meet ${pet.name || 'this sweetheart'}! 🐾`,
    [pet.species, pet.age, pet.sex].filter(Boolean).join(', ') + (health ? `, ${health}.` : '.'),
    pet.traits,
    pet.contact ? `Interested in adopting? Contact ${pet.rescuer || 'us'}: ${pet.contact}` : '',
    pet.donateUrl ? `Can't adopt? You can still help with care costs: ${pet.donateUrl}` : '',
    '#adoptdontshop #rescuepet',
  ].filter(Boolean).join('\n')
}
