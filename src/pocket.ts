// PawPocket layer on top of the PawPocket models: category names, card text, demo state and the quiz.
import { ageText, TYPE_INFO, type Pet, type TypeId } from './pals'

/** Celine's category names for the five personality types the notebook learns from rescuers' descriptions. */
export const CATEGORY: Record<TypeId, { plural: string; one: string; cardBg: string; accent: string; identities: string[]; tagline: string }> = {
  snuggle_buddy: { plural: 'Snuggle Buddies', one: 'Snuggle Buddy', cardBg: '#EAE2FF', accent: '#9AD4C2', tagline: 'Happiest curled up next to you', identities: ['The Gentle Dreamer', 'The Lap Warmer', 'The Cuddle Cloud'] },
  playful_explorer: { plural: 'Little Adventurers', one: 'Little Adventurer', cardBg: '#D9EFE2', accent: '#5A9E7D', tagline: 'Always ready to sniff out a new trail', identities: ['The Sunny Explorer', 'The Trail Sniffer', 'The Zoomie Captain'] },
  guardian_angel: { plural: 'Gentle Souls', one: 'Gentle Soul', cardBg: '#D9ECFF', accent: '#7CA3C8', tagline: 'Calm, loyal and watchful over their people', identities: ['The Soft Guardian', 'The Loyal Shadow', 'The Calm Protector'] },
  social_butterfly: { plural: 'Playful Pals', one: 'Playful Pal', cardBg: '#FFE5D4', accent: '#F2B880', tagline: 'Friends with everyone, kids and pets included', identities: ['The Wiggle Captain', 'The Party Paw', 'The Friendly Bouncer'] },
  shy_soul: { plural: 'Hopeless Romantic', one: 'Hopeless Romantic', cardBg: '#FDF0F2', accent: '#E8B4BC', tagline: 'A little shy, and blooms with patience', identities: ['The Shy Cloud Puff', 'The Window Poet', 'The Quiet Heart'] },
}
export const TYPE_ORDER: TypeId[] = ['snuggle_buddy', 'playful_explorer', 'guardian_angel', 'social_butterfly', 'shy_soul']
export const typeLabels = Object.fromEntries(TYPE_ORDER.map((t) => [t, CATEGORY[t].one])) as Record<TypeId, string>
export { TYPE_INFO }

function hash(s: string) { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h) }

export function identity(p: Pet) { const ids = CATEGORY[p.type].identities; return ids[hash(p.id) % ids.length] }

const CAT_COLORS = ['#E6A98D', '#8D8E92', '#5A463B', '#C79B7D', '#F5EFE6', '#E0A458']
const DOG_COLORS = ['#D49A6A', '#F5EFE6', '#E0A458', '#B0B7C0', '#5A463B', '#C79B7D']
export function artColor(p: Pet) { const list = p.species === 'Cat' ? CAT_COLORS : DOG_COLORS; return list[hash(p.id + 'c') % list.length] }

/** First sentence or two of the rescuer's own words, trimmed for a card. */
export function shortDesc(p: Pet, max = 110) {
  const s = p.description.replace(/\s+/g, ' ').trim()
  const first = s.split(/(?<=[.!?])\s+/).find((x) => x.length > 15) || s
  return first.length > max ? first.slice(0, max - 1).trimEnd() + '…' : first
}

export function factsLine(p: Pet) {
  return [`${ageText(p.age_months)} old`, p.gender, p.breed, p.size].filter(Boolean).join(' • ')
}
export function healthLine(p: Pet) {
  return [p.vaccinated && 'Vaccinated', p.dewormed && 'Dewormed', p.sterilized && 'Neutered'].filter(Boolean).join(' • ')
}
export function needsMoreLove(p: Pet) { return p.wait_risk >= 0.6 }

// ---------- demo state (kept on this device, no real money) ----------
export type Sponsorship = { petId: string; amount: number; freq: 'monthly' | 'once'; date: string; location: 'garden' | 'shelter' }
export type PocketState = { sponsored: Sponsorship[]; saved: string[]; facilities: string[]; isRescuer: boolean; demoMode: 'mine' | 'empty' | 'cozy' | 'full' }
const KEY = 'pawpocket-state-v1'
export const EMPTY_STATE: PocketState = { sponsored: [], saved: [], facilities: [], isRescuer: false, demoMode: 'mine' }
export function loadState(): PocketState {
  try { return { ...EMPTY_STATE, ...JSON.parse(localStorage.getItem(KEY) || '{}') } } catch { return EMPTY_STATE }
}
export function saveState(s: PocketState) { localStorage.setItem(KEY, JSON.stringify(s)) }
export function today() { return new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) }

export const FACILITIES = [
  { id: 'shelter', name: 'Cozy Pet Shelter', icon: '🏡', cost: 20, color: '#FFE5D4', desc: 'Adds warm indoor beds and blankets for real rescues.' },
  { id: 'playground', name: 'Outdoor Playground', icon: '🛝', cost: 25, color: '#D9EFE2', desc: 'Expands play space with tunnels and scratching posts.' },
  { id: 'garden', name: 'Garden Area', icon: '🌻', cost: 30, color: '#FFF2C2', desc: 'Unlocks sunlit flowers and shady trees in your world.' },
  { id: 'healing', name: 'Healing Room', icon: '🩺', cost: 40, color: '#D9ECFF', desc: 'Supports vet checkups, vaccines, and recovery care.' },
  { id: 'park', name: 'Community Park', icon: '🌳', cost: 50, color: '#EAE2FF', desc: 'Helps host weekend adoption fairs and social walks.' },
]

// ---------- quiz: each answer leans toward one personality type ----------
export const QUIZ_QUESTIONS: { q: string; opts: [string, TypeId][] }[] = [
  { q: 'What kind of companion do you prefer?', opts: [['Quiet lap sleeper', 'snuggle_buddy'], ['Playful buddy', 'social_butterfly'], ['Shy plushie collector', 'shy_soul'], ['Calm gentle soul', 'guardian_angel']] },
  { q: 'How would you describe your daily lifestyle?', opts: [['Cozy & relaxed', 'snuggle_buddy'], ['Active & outdoorsy', 'playful_explorer'], ['Creative & dreamy', 'shy_soul'], ['Steady & peaceful', 'guardian_angel']] },
  { q: 'What kind of personality makes you smile?', opts: [['Sweet & affectionate', 'snuggle_buddy'], ['Goofy & bouncy', 'social_butterfly'], ['Tender & romantic', 'shy_soul'], ['Wise & comforting', 'guardian_angel']] },
  { q: 'How much time would you like to spend with your virtual pal?', opts: [['Every evening', 'snuggle_buddy'], ['Weekend adventures', 'playful_explorer'], ['Quiet check-ins', 'shy_soul'], ['Whenever I need calm', 'guardian_angel']] },
  { q: 'What kind of story touches your heart the most?', opts: [['Finding a warm lap', 'snuggle_buddy'], ['Overcoming shyness', 'shy_soul'], ['A second chance at love', 'social_butterfly'], ['Protecting little friends', 'guardian_angel']] },
]

/** Rank pets by how many answers point to their type, with a boost for pets likely to wait longest (sponsorship helps them most). */
export function matchFromAnswers(pets: Pet[], answers: TypeId[]) {
  const votes: Record<TypeId, number> = { snuggle_buddy: 0, playful_explorer: 0, guardian_angel: 0, social_butterfly: 0, shy_soul: 0 }
  answers.forEach((t) => (votes[t] += 1))
  // playful explorers and playful pals are close cousins, so each gets half credit from the other
  const fit = (t: TypeId) => votes[t] + 0.5 * (t === 'playful_explorer' ? votes.social_butterfly : t === 'social_butterfly' ? votes.playful_explorer : 0)
  return pets
    .map((p) => ({ pet: p, fits: votes[p.type], score: 0.7 * (fit(p.type) / answers.length) + 0.3 * p.wait_risk }))
    .sort((a, b) => b.score - a.score)
}
