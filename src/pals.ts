// Personality types, wait risk and matching for PawPocket. All of it runs in the browser from two small JSON files.
export type TypeId = 'snuggle_buddy' | 'playful_explorer' | 'guardian_angel' | 'social_butterfly' | 'shy_soul'

export type Models = {
  archetypes: TypeId[]
  labels: Record<TypeId, string>
  keywords: Record<TypeId, string[]>
  tfidf: { vocab: Record<string, number>; idf: number[]; ngram: [number, number]; sublinear_tf: boolean }
  type_model: { coef: number[][]; intercept: number[]; classes: number[] }
  wait_risk: { features: string[]; mean: number[]; scale: number[]; coef: number[]; intercept: number }
  metrics: Record<string, unknown>
}

export type Pet = {
  id: string; name: string; species: 'Dog' | 'Cat'; age_months: number; gender: string; breed: string
  vaccinated: boolean; dewormed: boolean; sterilized: boolean; size: string; description: string
  type: TypeId; wait_risk: number; photo_score: number; photo: string; custom?: boolean
}

export const TYPE_INFO: Record<TypeId, { emoji: string; tagline: string; color: string }> = {
  snuggle_buddy: { emoji: '🧸', tagline: 'Happiest curled up next to you', color: '#f3a6b8' },
  playful_explorer: { emoji: '🎾', tagline: 'Always up for a game or an adventure', color: '#f7c35c' },
  guardian_angel: { emoji: '🛡️', tagline: 'Loyal, alert and devoted to their people', color: '#7fb2e5' },
  social_butterfly: { emoji: '🦋', tagline: 'Friends with everyone: kids, cats and dogs', color: '#8fd19e' },
  shy_soul: { emoji: '🌙', tagline: 'Gentle and a little shy; blooms with patience', color: '#b9a3e3' },
}

let models: Models | null = null
let deck: { attribution: string; pets: Pet[] } | null = null
const BASE = new URL(import.meta.env.BASE_URL, window.location.href).href

export async function loadPals() {
  if (!models) models = await (await fetch(`${BASE}data/pawpocket_models.json`)).json()
  if (!deck) deck = await (await fetch(`${BASE}data/pawpocket_demo.json`)).json()
  return { models: models!, deck: deck! }
}

function escapeRe(s: string) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') }
// whole-word start for Latin keywords, as in the notebook; Chinese has no word boundaries
function kw(k: string) { return /^[\x00-\x7f]*$/.test(k) ? '\\b' + escapeRe(k) : escapeRe(k) }

/** Same steps as the notebook: keyword rule when it is clear, else TF-IDF + logistic regression on the masked text. */
// 'keywords': one type's keywords clearly win. 'keywords+model': keywords tie, the text model breaks the tie.
// 'suggest': no keywords. The text model alone was not reliable on real listings, so the rescuer picks (the model's pick is only a suggestion).
export type TypeVia = 'keywords' | 'keywords+model' | 'suggest'
export function classifyDescription(text: string, m: Models): { type: TypeId; probs: Record<TypeId, number>; via: TypeVia } {
  const lower = text.toLowerCase()
  const hits = m.archetypes.map((a) => {
    const re = new RegExp(m.keywords[a].map(kw).join('|'), 'gi')
    return (lower.match(re) || []).length
  })
  const allKw = new RegExp(m.archetypes.flatMap((a) => m.keywords[a]).map((k) => kw(k) + '[\\p{L}\\p{N}_]*').join('|'), 'giu')
  const masked = lower.replace(allKw, ' ')
  const toks = masked.match(/[\p{L}\p{N}_]{2,}/gu) || []
  const counts = new Map<number, number>()
  const add = (t: string) => { const i = m.tfidf.vocab[t]; if (i !== undefined) counts.set(i, (counts.get(i) || 0) + 1) }
  toks.forEach((t, i) => { add(t); if (i > 0) add(toks[i - 1] + ' ' + t) })
  let norm = 0
  const vec = new Map<number, number>()
  counts.forEach((c, i) => { const v = (1 + Math.log(c)) * m.tfidf.idf[i]; vec.set(i, v); norm += v * v })
  norm = Math.sqrt(norm) || 1
  const logits = m.type_model.coef.map((row, k) => { let s = m.type_model.intercept[k]; vec.forEach((v, i) => (s += row[i] * (v / norm))); return s })
  const mx = Math.max(...logits)
  const ex = logits.map((l) => Math.exp(l - mx)); const z = ex.reduce((a, b) => a + b, 0)
  const probs = {} as Record<TypeId, number>
  m.type_model.classes.forEach((c, k) => (probs[m.archetypes[c]] = ex[k] / z))
  const top = Math.max(...hits)
  const unique = hits.filter((h) => h === top).length === 1
  if (top > 0 && unique) return { type: m.archetypes[hits.indexOf(top)], probs, via: 'keywords' }
  if (top > 0) {
    const tied = m.archetypes.filter((_, k) => hits[k] === top)
    return { type: tied.sort((a, b) => probs[b] - probs[a])[0], probs, via: 'keywords+model' }
  }
  const best = (Object.keys(probs) as TypeId[]).sort((a, b) => probs[b] - probs[a])[0]
  return { type: best, probs, via: 'suggest' }
}

export type ProfileInput = {
  species: 'Dog' | 'Cat'; age_months: number; mixed: boolean; female: boolean; group: boolean; large: boolean; longFur: boolean
  vaccinated: boolean; dewormed: boolean; sterilized: boolean; healthy: boolean; fee: boolean; photos: number; description: string
  type: TypeId; photoScore?: number
}

export function waitRisk(p: ProfileInput, m: Models) {
  const f: Record<string, number> = {
    is_cat: p.species === 'Cat' ? 1 : 0, log_age: Math.log1p(Math.min(240, Math.max(0, p.age_months))), mixed_breed: p.mixed ? 1 : 0,
    female: p.female ? 1 : 0, group: p.group ? 1 : 0, size_large: p.large ? 1 : 0, long_fur: p.longFur ? 1 : 0,
    vaccinated: p.vaccinated ? 1 : 0, dewormed: p.dewormed ? 1 : 0, sterilized: p.sterilized ? 1 : 0, healthy: p.healthy ? 1 : 0,
    has_fee: p.fee ? 1 : 0, log_photos: Math.log1p(p.photos), log_desc_words: Math.log1p(p.description.split(/\s+/).filter(Boolean).length),
    photo_score_10: (p.photoScore ?? 38) / 10,
  }
  m.archetypes.forEach((a) => (f['type_' + a] = p.type === a ? 1 : 0))
  const w = m.wait_risk
  let s = w.intercept
  w.features.forEach((name, i) => (s += w.coef[i] * (((f[name] ?? 0) - w.mean[i]) / w.scale[i])))
  return 1 / (1 + Math.exp(-s))
}

// ---------- quiz and matching ----------
export type Answers = { species: 'Dog' | 'Cat' | 'Either'; home: 'apartment' | 'house'; vibe: TypeId; time: 'little' | 'some' | 'lots'; kids: boolean }

export const QUIZ = [
  { key: 'species', q: 'Who would you love to meet?', options: [['Dog', 'A dog 🐶'], ['Cat', 'A cat 🐱'], ['Either', 'Surprise me']] },
  { key: 'home', q: 'Where would your pal live (or visit you)?', options: [['apartment', 'An apartment'], ['house', 'A house with some space']] },
  { key: 'vibe', q: 'Your perfect evening together looks like…', options: [
    ['snuggle_buddy', 'A movie and a warm lap'], ['playful_explorer', 'A game of fetch or a park run'],
    ['guardian_angel', 'A loyal shadow by my side'], ['social_butterfly', 'Friends and family over'], ['shy_soul', 'Quiet time, earning their trust']] },
  { key: 'time', q: 'How much time do you have each week?', options: [['little', 'A little'], ['some', 'Some'], ['lots', 'Lots']] },
  { key: 'kids', q: 'Are there kids around?', options: [['yes', 'Yes'], ['no', 'No']] },
] as const

const NEIGHBOURS: Record<TypeId, TypeId[]> = {
  snuggle_buddy: ['shy_soul', 'social_butterfly'], playful_explorer: ['social_butterfly', 'guardian_angel'],
  guardian_angel: ['playful_explorer', 'snuggle_buddy'], social_butterfly: ['playful_explorer', 'snuggle_buddy'], shy_soul: ['snuggle_buddy'],
}

export function matchPets(pets: Pet[], a: Answers) {
  return pets
    .filter((p) => a.species === 'Either' || p.species === a.species)
    .map((p) => {
      let fit = p.type === a.vibe ? 1 : NEIGHBOURS[a.vibe].includes(p.type) ? 0.55 : 0.15
      if (a.home === 'apartment' && /Large/.test(p.size)) fit -= 0.2
      if (a.time === 'little' && p.type === 'playful_explorer') fit -= 0.2
      if (a.kids && p.type === 'social_butterfly') fit += 0.15
      if (a.kids && p.type === 'shy_soul') fit -= 0.15
      // pets likely to wait longest get a boost, since sponsorship helps them most
      const score = 0.7 * fit + 0.3 * p.wait_risk
      const why = [
        p.type === a.vibe ? `a true ${TYPE_INFO[p.type].emoji} match for your evenings` : `close to the companion you described`,
        p.wait_risk > 0.55 ? 'likely to wait a long time for a home, so your support matters more' : '',
        a.kids && p.type === 'social_butterfly' ? 'great with kids' : '',
      ].filter(Boolean)
      return { pet: p, score, why }
    })
    .sort((x, y) => y.score - x.score)
}

export function ageText(m: number) {
  if (m < 12) return `${m} month${m === 1 ? '' : 's'}`
  const y = Math.floor(m / 12); return `${y} year${y === 1 ? '' : 's'}`
}

/** Short card blurb written from the profile (no paid AI calls, so it costs nothing to run). */
export function blurb(p: Pet, labels: Record<TypeId, string>) {
  const first = p.description.split(/(?<=[.!?])\s+/).filter((s) => s.length > 20).slice(0, 2).join(' ')
  const trimmed = first.length > 220 ? first.slice(0, 217).trimEnd() + '…' : first
  const health = [p.vaccinated && 'vaccinated', p.dewormed && 'dewormed', p.sterilized && 'neutered'].filter(Boolean).join(', ')
  return `${p.name} is a ${ageText(p.age_months)} old ${p.species.toLowerCase()} and a true ${labels[p.type]}. ${trimmed}${health ? ` Already ${health}.` : ''}`
}

// ---------- demo ledger (no real money) ----------
export type Gift = { at: string; pet: string; petId: string; amount: number; kind: 'monthly' | 'once' | 'meal' }
const KEY = 'pawpocket-demo-ledger-v1'
export function readGifts(): Gift[] { try { return JSON.parse(localStorage.getItem(KEY) || '[]') } catch { return [] } }
export function addGift(g: Gift) { const all = [g, ...readGifts()].slice(0, 200); localStorage.setItem(KEY, JSON.stringify(all)); return all }

const STREAK = 'pawpocket-streak-v1'
export function touchStreak(): { days: number; today: boolean } {
  const today = new Date().toISOString().slice(0, 10)
  let s: { last: string; days: number } = { last: '', days: 0 }
  try { s = JSON.parse(localStorage.getItem(STREAK) || '') } catch { /* first visit */ }
  if (s.last === today) return { days: s.days, today: true }
  const yesterday = new Date(Date.now() - 864e5).toISOString().slice(0, 10)
  s = { last: today, days: s.last === yesterday ? s.days + 1 : 1 }
  localStorage.setItem(STREAK, JSON.stringify(s))
  return { days: s.days, today: false }
}

export function dailyPet(pets: Pet[]) {
  const needy = [...pets].sort((a, b) => b.wait_risk - a.wait_risk).slice(0, Math.max(5, Math.ceil(pets.length / 3)))
  const d = Math.floor(Date.now() / 864e5)
  return needy[d % needy.length]
}
