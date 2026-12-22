import { useCallback, useEffect, useMemo, useState } from 'react'
import { loadPals, type Models, type Pet } from './pals'
import { loadState, saveState, today, type PocketState } from './pocket'
import { AlbumIcon, PawLogo } from './ui/Art'
import Home from './ui/Home'
import Meet from './ui/Meet'
import Match from './ui/Match'
import MyPals from './ui/MyPals'
import Rescuers from './ui/Rescuers'
import Modals, { type Modal } from './ui/Modals'

export type Tab = 'home' | 'meet' | 'quiz' | 'pals' | 'rescuers'

export type Ctx = {
  pets: Pet[]
  models: Models
  attribution: string
  state: PocketState
  update: (f: (s: PocketState) => PocketState) => void
  open: (m: Modal) => void
  toast: (msg: string) => void
  go: (t: Tab) => void
  addPet: (p: Pet) => void
}

const NAV: { id: Tab; label: string; icon: React.ReactNode }[] = [
  { id: 'home', label: 'Home', icon: <path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5.5v-6.5h-5V21H4a1 1 0 0 1-1-1z" /> },
  { id: 'meet', label: 'Meet Pets', icon: <><rect x="4" y="3" width="16" height="18" rx="3" /><circle cx="12" cy="10" r="3" /><path d="M8 17c1-1.5 2.5-2 4-2s3 .5 4 2" /></> },
  { id: 'quiz', label: 'Match', icon: <path d="M12 3l2.1 5.2L19.5 10l-4.2 3.4 1.3 5.4L12 16l-4.6 2.8 1.3-5.4L4.5 10l5.4-1.8z" /> },
  { id: 'pals', label: 'My Pals', icon: <path d="M12 20s-7-4.4-7-9.5a4 4 0 0 1 7-2.6 4 4 0 0 1 7 2.6c0 5.1-7 9.5-7 9.5z" /> },
  { id: 'rescuers', label: 'Rescuers', icon: <><path d="M12 5v14M5 12h14" /><rect x="3" y="3" width="18" height="18" rx="4" /></> },
]

function readCustom(): Pet[] { try { return JSON.parse(localStorage.getItem('pawpocket-custom') || '[]') } catch { return [] } }

export default function App() {
  const [data, setData] = useState<{ pets: Pet[]; models: Models; attribution: string } | null>(null)
  const [failed, setFailed] = useState(false)
  const [state, setState] = useState<PocketState>(loadState)
  const [tab, setTab] = useState<Tab>('home')
  const [modal, setModal] = useState<Modal>(null)
  const [toasts, setToasts] = useState<{ id: number; msg: string }[]>([])

  useEffect(() => {
    loadPals()
      .then(({ models, deck }) => setData({ models, attribution: deck.attribution, pets: [...readCustom(), ...deck.pets] }))
      .catch(() => setFailed(true))
  }, [])
  useEffect(() => saveState(state), [state])

  const toast = useCallback((msg: string) => {
    const id = Date.now() + Math.random()
    setToasts((t) => [...t, { id, msg }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 2400)
  }, [])
  const go = useCallback((t: Tab) => { setTab(t); document.getElementById('main-content')?.scrollTo({ top: 0 }) }, [])

  const ctx: Ctx | null = useMemo(() => data && {
    ...data, state, update: setState, open: setModal, toast, go,
    addPet: (p: Pet) => {
      localStorage.setItem('pawpocket-custom', JSON.stringify([p, ...readCustom()].slice(0, 10)))
      setData((d) => d && { ...d, pets: [p, ...d.pets] })
    },
  }, [data, state, toast, go])

  function setDemo(mode: PocketState['demoMode']) {
    if (!data) return
    // take pets round-robin across the five personality types so the demo world is varied
    const groups = new Map<string, Pet[]>()
    data.pets.filter((p) => !p.custom).forEach((p) => groups.set(p.type, [...(groups.get(p.type) || []), p]))
    const lists = [...groups.values()].map((l, k) => {
      const dogs = l.filter((p) => p.species === 'Dog'), cats = l.filter((p) => p.species === 'Cat')
      const [a, b] = k % 2 ? [cats, dogs] : [dogs, cats]
      return Array.from({ length: Math.max(a.length, b.length) * 2 }, (_, i) => (i % 2 ? b : a)[i >> 1]).filter(Boolean)
    })
    const pets: Pet[] = []
    for (let i = 0; pets.length < data.pets.length && i < 100; i++) lists.forEach((l) => l[i] && pets.push(l[i]))
    const n = mode === 'empty' ? 0 : mode === 'cozy' ? 6 : 30
    const amounts = [10, 20, 10, 5, 10, 20]
    setState((s) => ({
      ...s, demoMode: mode,
      sponsored: Array.from({ length: n }, (_, i) => ({
        petId: pets[i % pets.length].id, amount: amounts[i % amounts.length], freq: 'monthly' as const, date: today(),
        location: mode === 'full' && i >= 12 ? 'shelter' as const : 'garden' as const,
      })),
      facilities: mode === 'empty' ? [] : s.facilities,
    }))
    go('home')
  }

  return (
    <div className="app-shell" id="app">
      <header className="shrink-0 bg-cream/95 backdrop-blur-md border-b border-[#EFE3D6] px-3.5 py-2.5 flex items-center justify-between z-30">
        <button className="flex items-center gap-2 text-left" onClick={() => go('home')}>
          <div className="w-8 h-8 rounded-2xl bg-terracotta text-white flex items-center justify-center shadow-sm"><PawLogo /></div>
          <div>
            <div className="font-display font-bold text-[17px] leading-none text-cocoa tracking-tight">PawPocket</div>
            <div className="text-[9px] font-bold text-warmbrown/60 tracking-wide uppercase">Demo Sanctuary</div>
          </div>
        </button>
        <div className="flex items-center gap-1.5">
          <div className="bg-[#F3E7DA] rounded-full p-0.5 flex items-center border border-[#E5D5C5]" title="Try the world with 0, 6 or 30 sponsored pals">
            {([['empty', '0'], ['cozy', '6'], ['full', '30']] as const).map(([m, label]) => (
              <button key={m} onClick={() => setDemo(m)} aria-label={`Show a world with ${label} sponsored pals`}
                className={`px-2 py-1 rounded-full text-[10px] font-extrabold transition ${state.demoMode === m ? 'bg-cocoa text-cream shadow-sm' : 'text-warmbrown/70 hover:text-cocoa'}`}>
                {label}
              </button>
            ))}
          </div>
          <button onClick={() => setModal({ kind: 'shelter' })} aria-label="Your Pals Shelter" title="Your Pals Shelter"
            className="w-8 h-8 rounded-full bg-butter text-cocoa border border-[#E8D595] flex items-center justify-center btn-press shadow-sm">
            <AlbumIcon />
          </button>
        </div>
      </header>

      <main id="main-content" className="app-scroll">
        {failed && <div className="m-4 p-4 rounded-2xl bg-white text-sm font-semibold">The pets couldn't load. Check your connection and refresh the page.</div>}
        {!ctx && !failed && <div className="flex flex-col items-center gap-3 pt-24 text-xs font-bold text-warmbrown/70"><div className="spinner" />Waking up the pals…</div>}
        {ctx && tab === 'home' && <Home ctx={ctx} />}
        {ctx && tab === 'meet' && <Meet ctx={ctx} />}
        {ctx && tab === 'quiz' && <Match ctx={ctx} />}
        {ctx && tab === 'pals' && <MyPals ctx={ctx} />}
        {ctx && <div className={tab === 'rescuers' ? '' : 'hidden'}><Rescuers ctx={ctx} active={tab === 'rescuers'} /></div>}
      </main>

      <nav className="absolute bottom-0 left-0 right-0 bg-white/95 backdrop-blur-md border-t border-[#EFE3D6] px-2 pt-1.5 pb-2.5 flex items-center justify-around z-30 shadow-[0_-6px_20px_rgba(92,71,56,0.06)]">
        {NAV.map((n) => (
          <button key={n.id} onClick={() => go(n.id)} aria-current={tab === n.id ? 'page' : undefined}
            className={`relative flex flex-col items-center gap-0.5 px-2.5 py-1 rounded-2xl transition ${tab === n.id ? 'bg-peach text-terracotta' : 'text-warmbrown/70'}`}>
            <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{n.icon}</svg>
            <span className="text-[10px] font-bold">{n.label}</span>
            {n.id === 'rescuers' && !state.isRescuer && <span className="absolute -top-0.5 right-0.5 text-[9px] leading-none" aria-hidden="true">🔒</span>}
          </button>
        ))}
      </nav>

      {ctx && <Modals ctx={ctx} modal={modal} />}

      <div className="pointer-events-none absolute top-14 left-0 right-0 flex flex-col items-center gap-2 z-50 px-4" aria-live="polite">
        {toasts.map((t) => <div key={t.id} className="bg-cocoa text-cream text-[11px] font-bold px-3.5 py-2 rounded-full shadow-card animate-fade-up">{t.msg}</div>)}
      </div>
    </div>
  )
}
