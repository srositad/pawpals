import { useEffect, useMemo, useState } from 'react'
import './App.css'
import RescuerStudio from './RescuerStudio'
import {
  addGift, ageText, blurb, classifyDescription, dailyPet, loadPals, matchPets, QUIZ, readGifts, touchStreak, TYPE_INFO, waitRisk,
  type Answers, type Gift, type Models, type Pet, type TypeId,
} from './pals'

type Tab = 'meet' | 'match' | 'pals' | 'rescuers'

function PetCard({ pet, labels, onSponsor, onLike, liked }: {
  pet: Pet; labels: Record<TypeId, string>; onSponsor: (p: Pet) => void; onLike?: (p: Pet) => void; liked?: boolean
}) {
  const [flipped, setFlipped] = useState(false)
  const t = TYPE_INFO[pet.type]
  return (
    <div className={flipped ? 'flash flipped' : 'flash'}>
      <div className="flash-inner">
        <div className="flash-front" onClick={() => setFlipped(true)}>
          <img src={pet.photo} alt={pet.name} />
          <div className="type-chip" style={{ background: t.color }}>{t.emoji} {labels[pet.type]}</div>
          {pet.wait_risk > 0.55 && <div className="wait-chip">Waiting longer than most</div>}
          <div className="flash-name">
            <strong>{pet.name}</strong>
            <span>{pet.species} · {ageText(pet.age_months)}{pet.gender ? ` · ${pet.gender}` : ''}</span>
          </div>
          <div className="flash-hint">Tap to read {pet.name}'s story</div>
        </div>
        <div className="flash-back">
          <div className="type-line" style={{ color: '#5b4636' }}>{t.emoji} {labels[pet.type]}: {t.tagline}</div>
          <p className="story">{blurb(pet, labels)}</p>
          <ul className="facts">
            <li>{pet.breed}{pet.size ? ` · ${pet.size}` : ''}</li>
            <li>{[pet.vaccinated && 'Vaccinated', pet.dewormed && 'Dewormed', pet.sterilized && 'Neutered'].filter(Boolean).join(' · ') || 'Health details from the rescuer'}</li>
          </ul>
          <div className="card-actions">
            {onLike && <button onClick={() => onLike(pet)}>{liked ? '💛 Saved' : '🤍 Save'}</button>}
            <button className="primary" onClick={() => onSponsor(pet)}>Sponsor {pet.name}</button>
          </div>
          <button className="link" onClick={() => setFlipped(false)}>Back to photo</button>
        </div>
      </div>
    </div>
  )
}

export default function App() {
  const [tab, setTab] = useState<Tab>('meet')
  const [models, setModels] = useState<Models | null>(null)
  const [pets, setPets] = useState<Pet[]>([])
  const [attribution, setAttribution] = useState('')
  const [filter, setFilter] = useState<TypeId | 'all'>('all')
  const [index, setIndex] = useState(0)
  const [liked, setLiked] = useState<string[]>(() => JSON.parse(localStorage.getItem('pawpals-liked') || '[]'))
  const [answers, setAnswers] = useState<Partial<Answers>>({})
  const [step, setStep] = useState(0)
  const [sponsor, setSponsor] = useState<Pet | null>(null)
  const [plan, setPlan] = useState<{ kind: Gift['kind']; amount: number }>({ kind: 'monthly', amount: 10 })
  const [gifts, setGifts] = useState<Gift[]>(readGifts)
  const [streak] = useState(touchStreak)
  const [toast, setToast] = useState('')

  useEffect(() => {
    loadPals().then(({ models, deck }) => {
      setModels(models)
      const custom: Pet[] = JSON.parse(localStorage.getItem('pawpals-custom') || '[]')
      setPets([...custom, ...deck.pets]); setAttribution(deck.attribution)
    })
  }, [])
  useEffect(() => localStorage.setItem('pawpals-liked', JSON.stringify(liked)), [liked])

  const labels = models?.labels ?? ({} as Record<TypeId, string>)
  const shown = useMemo(() => pets.filter((p) => filter === 'all' || p.type === filter), [pets, filter])
  const today = useMemo(() => (pets.length ? dailyPet(pets) : null), [pets])
  const matches = useMemo(() => (step >= QUIZ.length ? matchPets(pets, answers as Answers).slice(0, 3) : []), [step, pets, answers])
  const raised = gifts.reduce((s, g) => s + g.amount, 0)
  const sponsoredIds = new Set(gifts.map((g) => g.petId))

  const badges = [
    { id: 'first', label: 'First helping paw', got: gifts.length > 0 },
    { id: 'monthly', label: 'Monthly hero', got: gifts.some((g) => g.kind === 'monthly') },
    { id: 'three', label: 'Pack of three', got: sponsoredIds.size >= 3 },
    { id: 'streak', label: '3-day streak', got: streak.days >= 3 },
    { id: 'shy', label: 'Friend of the shy', got: pets.some((p) => p.type === 'shy_soul' && sponsoredIds.has(p.id)) },
  ]

  function like(p: Pet) { setLiked((l) => (l.includes(p.id) ? l.filter((x) => x !== p.id) : [...l, p.id])) }
  function flash(msg: string) { setToast(msg); setTimeout(() => setToast(''), 2500) }

  function confirmGift() {
    if (!sponsor) return
    setGifts(addGift({ at: new Date().toISOString(), pet: sponsor.name, petId: sponsor.id, amount: plan.amount, kind: plan.kind }))
    flash(plan.kind === 'monthly' ? `You now sponsor ${sponsor.name} with RM ${plan.amount} a month (demo)` : `Thank you! RM ${plan.amount} for ${sponsor.name} (demo)`)
    setSponsor(null)
  }

  async function share(p: Pet) {
    const text = `Meet ${p.name}, a ${labels[p.type]} waiting for a home. Sponsor their care on PawPals!`
    try {
      if (navigator.share) await navigator.share({ title: 'PawPals', text, url: window.location.href })
      else { await navigator.clipboard.writeText(`${text} ${window.location.href}`); flash('Link copied') }
    } catch { /* share cancelled */ }
  }

  const [pending, setPending] = useState<null | { c: { canvas: HTMLCanvasElement; score: number; pet: import('./poster').PetInfo }; suggested: TypeId }>(null)

  function publish(c: { canvas: HTMLCanvasElement; score: number; pet: import('./poster').PetInfo }) {
    if (!models) return
    const cls = classifyDescription(c.pet.traits || '', models)
    if (cls.via === 'suggest') { setPending({ c, suggested: cls.type }); return }
    finishPublish(c, cls.type, cls.via === 'keywords' ? 'from the description' : 'from the description, with AI breaking a tie')
  }

  function finishPublish(c: { canvas: HTMLCanvasElement; score: number; pet: import('./poster').PetInfo }, type: TypeId, how: string) {
    if (!models) return
    setPending(null)
    const desc = c.pet.traits || ''
    const species = /cat|kitten|kucing/i.test(c.pet.species) ? 'Cat' : 'Dog'
    const months = (() => { const m = c.pet.age.match(/(\d+)\s*(month|bulan)/i); const y = c.pet.age.match(/(\d+)\s*(year|tahun)/i); return m ? +m[1] : y ? +y[1] * 12 : 12 })()
    const risk = waitRisk({
      species, age_months: months, mixed: true, female: /female|betina/i.test(c.pet.sex), group: false, large: false, longFur: false,
      vaccinated: c.pet.vaccinated, dewormed: c.pet.dewormed, sterilized: c.pet.neutered, healthy: true, fee: false, photos: 1,
      description: desc, type, photoScore: c.score,
    }, models)
    const small = document.createElement('canvas')
    const s = Math.min(1, 480 / Math.max(c.canvas.width, c.canvas.height))
    small.width = Math.round(c.canvas.width * s); small.height = Math.round(c.canvas.height * s)
    small.getContext('2d')!.drawImage(c.canvas, 0, 0, small.width, small.height)
    const pet: Pet = {
      id: 'custom-' + Date.now(), name: c.pet.name || 'New friend', species, age_months: months, gender: c.pet.sex, breed: 'Mixed',
      vaccinated: c.pet.vaccinated, dewormed: c.pet.dewormed, sterilized: c.pet.neutered, size: '', description: desc || 'A lovely rescue looking for a friend.',
      type, wait_risk: Math.round(risk * 1000) / 1000, photo_score: Math.round(c.score * 10) / 10, photo: small.toDataURL('image/jpeg', 0.8), custom: true,
    }
    const custom = [pet, ...JSON.parse(localStorage.getItem('pawpals-custom') || '[]')].slice(0, 10)
    localStorage.setItem('pawpals-custom', JSON.stringify(custom))
    setPets((p) => [pet, ...p]); setFilter('all'); setIndex(0); setTab('meet')
    flash(`${pet.name} is live as a ${labels[type]} (${how})`)
  }

  const current = shown.length ? shown[index % shown.length] : null

  return (
    <div className="page">
      <header>
        <div className="logo">🐾 PawPals</div>
        <p className="tag">Meet your match. Sponsor their care.</p>
        {streak.days > 1 && <span className="streak">🔥 {streak.days}-day streak</span>}
      </header>
      <nav className="tabs">
        {([['meet', 'Meet pets'], ['match', 'Find my match'], ['pals', `My pals${gifts.length ? ` (${sponsoredIds.size})` : ''}`], ['rescuers', 'For rescuers']] as const).map(([id, label]) => (
          <button key={id} className={tab === id ? 'tab on' : 'tab'} onClick={() => setTab(id)}>{label}</button>
        ))}
      </nav>

      {!models && <div className="card">Loading pets…</div>}

      {models && tab === 'meet' && (
        <>
          {today && (
            <section className="card daily">
              <img src={today.photo} alt="" />
              <div>
                <div className="eyebrow">Today's pal</div>
                <h2>{today.name} could use a meal today</h2>
                <p className="small">{today.name} is a {labels[today.type]} who may wait longer than most for a home. RM 3 covers a day of food.</p>
                <div className="card-actions">
                  <button className="primary" onClick={() => { setPlan({ kind: 'meal', amount: 3 }); setSponsor(today) }}>Give a meal · RM 3</button>
                  <button onClick={() => share(today)}>Share</button>
                </div>
              </div>
            </section>
          )}
          <div className="chips">
            <button className={filter === 'all' ? 'chip on' : 'chip'} onClick={() => { setFilter('all'); setIndex(0) }}>All</button>
            {models.archetypes.map((a) => (
              <button key={a} className={filter === a ? 'chip on' : 'chip'} onClick={() => { setFilter(a); setIndex(0) }}>{TYPE_INFO[a].emoji} {labels[a]}</button>
            ))}
          </div>
          {current && (
            <div className="deck">
              <PetCard key={current.id} pet={current} labels={labels} onSponsor={(p) => { setPlan({ kind: 'monthly', amount: 10 }); setSponsor(p) }} onLike={like} liked={liked.includes(current.id)} />
              <div className="deck-nav">
                <button onClick={() => setIndex((i) => (i - 1 + shown.length) % shown.length)}>← Previous</button>
                <span>{(index % shown.length) + 1} / {shown.length}</span>
                <button onClick={() => setIndex((i) => i + 1)}>Next →</button>
              </div>
            </div>
          )}
          <p className="attribution">{attribution}</p>
        </>
      )}

      {models && tab === 'match' && (
        <section className="card quiz">
          {step < QUIZ.length ? (
            <>
              <div className="eyebrow">Question {step + 1} of {QUIZ.length}</div>
              <h2>{QUIZ[step].q}</h2>
              <div className="options">
                {QUIZ[step].options.map(([value, label]) => (
                  <button key={value} className="option" onClick={() => {
                    const key = QUIZ[step].key
                    setAnswers((a) => ({ ...a, [key]: key === 'kids' ? value === 'yes' : value }))
                    setStep((s) => s + 1)
                  }}>{label}</button>
                ))}
              </div>
              <p className="small">No sign-up needed. Your answers stay on this device.</p>
            </>
          ) : (
            <>
              <h2>Your top matches</h2>
              <p className="small">Matched on the companion you described. Pets who usually wait longest get a little boost, because your support helps them most.</p>
              <div className="matches">
                {matches.map(({ pet, why }) => (
                  <div key={pet.id} className="match">
                    <PetCard pet={pet} labels={labels} onSponsor={(p) => { setPlan({ kind: 'monthly', amount: 10 }); setSponsor(p) }} onLike={like} liked={liked.includes(pet.id)} />
                    <p className="why">Why: {why.join('; ')}.</p>
                  </div>
                ))}
              </div>
              <button className="link" onClick={() => { setStep(0); setAnswers({}) }}>Retake the quiz</button>
            </>
          )}
        </section>
      )}

      {models && tab === 'pals' && (
        <section className="card">
          <h2>My pals</h2>
          {gifts.length === 0 ? <p>You haven't sponsored anyone yet. Meet a pal and help with their care.</p> : (
            <>
              <div className="stats">
                <div><strong>RM {raised}</strong><span>given (demo)</span></div>
                <div><strong>{sponsoredIds.size}</strong><span>pals helped</span></div>
                <div><strong>{Math.round(raised / 3)}</strong><span>meals covered</span></div>
              </div>
              <ul className="gifts">
                {gifts.slice(0, 8).map((g, i) => <li key={i}>{g.kind === 'monthly' ? 'Monthly sponsor of' : g.kind === 'meal' ? 'A meal for' : 'Gift to'} {g.pet}: RM {g.amount}</li>)}
              </ul>
            </>
          )}
          <h3>Badges</h3>
          <div className="badges">{badges.map((b) => <span key={b.id} className={b.got ? 'badge-pill got' : 'badge-pill'}>{b.got ? '🏅' : '🔒'} {b.label}</span>)}</div>
          {liked.length > 0 && (
            <>
              <h3>Saved pets</h3>
              <div className="saved">{pets.filter((p) => liked.includes(p.id)).map((p) => (
                <button key={p.id} className="saved-item" onClick={() => { setFilter('all'); setIndex(pets.indexOf(p)); setTab('meet') }}><img src={p.photo} alt="" /><span>{p.name}</span></button>
              ))}</div>
            </>
          )}
        </section>
      )}

      {tab === 'rescuers' && <RescuerStudio onPublish={publish} />}

      {pending && models && (
        <div className="modal" onClick={() => setPending(null)}>
          <div className="card sheet" onClick={(e) => e.stopPropagation()}>
            <h2>What is {pending.c.pet.name || 'this pet'} like?</h2>
            <p className="small">The description doesn't say much about personality, so you know best. My guess is {labels[pending.suggested]}.</p>
            <div className="options picker">
              {models.archetypes.map((a) => (
                <button key={a} className={a === pending.suggested ? 'option on' : 'option'} onClick={() => finishPublish(pending.c, a, 'picked by the rescuer')}>
                  {TYPE_INFO[a].emoji} {labels[a]}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
      {sponsor && (
        <div className="modal" onClick={() => setSponsor(null)}>
          <div className="card sheet" onClick={(e) => e.stopPropagation()}>
            <h2>{plan.kind === 'meal' ? `A meal for ${sponsor.name}` : `Sponsor ${sponsor.name}`}</h2>
            <p>100% goes to {sponsor.name}'s rescuer for food, vaccines and vet care. You'll get a photo update every month.</p>
            <div className="amounts">
              <button className={plan.kind === 'monthly' ? 'chip on' : 'chip'} onClick={() => setPlan({ kind: 'monthly', amount: 10 })}>Monthly</button>
              <button className={plan.kind !== 'monthly' ? 'chip on' : 'chip'} onClick={() => setPlan({ kind: 'once', amount: 20 })}>One time</button>
            </div>
            <div className="amounts">
              {(plan.kind === 'monthly' ? [5, 10, 20] : [3, 20, 50]).map((a) => (
                <button key={a} className={plan.amount === a ? 'chip on' : 'chip'} onClick={() => setPlan((p) => ({ ...p, amount: a }))}>RM {a}</button>
              ))}
            </div>
            <p className="demo">Demo mode: this is a simulated checkout, and no real money is charged.</p>
            <button className="primary" onClick={confirmGift}>{plan.kind === 'monthly' ? `Sponsor for RM ${plan.amount}/month (demo)` : `Give RM ${plan.amount} (demo)`}</button>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
      <footer>Built for the PetFinder.my AI Fur Good hackathon · Open source · All AI runs in your browser</footer>
    </div>
  )
}
