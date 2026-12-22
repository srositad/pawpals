import { useEffect, useMemo, useRef, useState } from 'react'
import { loadModel, type Meta } from './model'
import { coach, imageToCanvas, percentile, scoreLabel, tips, type Candidate } from './coach'
import { caption, drawPoster, FORMATS, type PetInfo } from './poster'

type Stage = 'idle' | 'loading' | 'working' | 'done' | 'notpet' | 'error'

const EMPTY_PET: PetInfo = {
  name: '', species: 'Dog', age: '', sex: '', traits: '', vaccinated: false, neutered: false, dewormed: false,
  rescuer: '', contact: '', donateUrl: '', sponsor: '',
}

const LEDGER_KEY = 'pawcoach-demo-ledger'
type LedgerEntry = { at: string; amount: number; to: string; pet: string }

function readLedger(): LedgerEntry[] {
  try { return JSON.parse(localStorage.getItem(LEDGER_KEY) || '[]') } catch { return [] }
}

function ScoreBadge({ c, meta, delta }: { c: Candidate; meta: Meta; delta?: number }) {
  const pct = percentile(c.result.score, meta)
  return (
    <div className="badge">
      <div className="badge-score">{pct}<span>%</span></div>
      <div className="badge-text">
        <strong>{scoreLabel(pct)}</strong>
        <small>better than {pct}% of shelter photos we trained on</small>
        {delta !== undefined && delta > 0 && <em>+{delta} points higher than the original</em>}
      </div>
    </div>
  )
}

function CanvasView({ canvas, className }: { canvas: HTMLCanvasElement; className?: string }) {
  const url = useMemo(() => canvas.toDataURL('image/jpeg', 0.9), [canvas])
  return <img className={className} src={url} alt="" />
}

export default function RescuerStudio({ onPublish }: { onPublish?: (c: { canvas: HTMLCanvasElement; score: number; pet: PetInfo }) => void }) {
  const [meta, setMeta] = useState<Meta | null>(null)
  const [stage, setStage] = useState<Stage>('idle')
  const [msg, setMsg] = useState('')
  const [res, setRes] = useState<{ original: Candidate; best: Candidate; all: Candidate[] } | null>(null)
  const [chosen, setChosen] = useState<Candidate | null>(null)
  const [pet, setPet] = useState<PetInfo>(EMPTY_PET)
  const [fmt, setFmt] = useState(FORMATS[0].id)
  const [poster, setPoster] = useState<HTMLCanvasElement | null>(null)
  const [unlocked, setUnlocked] = useState(false)
  const [checkout, setCheckout] = useState(false)
  const [amount, setAmount] = useState(10)
  const [ledger, setLedger] = useState<LedgerEntry[]>(readLedger)
  const [copied, setCopied] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    setStage('loading')
    loadModel(setMsg).then((m) => { setMeta(m); setStage('idle') }).catch((e) => { setStage('error'); setMsg(String(e)) })
  }, [])

  useEffect(() => {
    if (!chosen) return
    const f = FORMATS.find((x) => x.id === fmt)!
    drawPoster(chosen.canvas, pet, f, !unlocked).then(setPoster)
  }, [chosen, pet, fmt, unlocked])

  async function onFile(file: File) {
    if (!meta) return
    if (!file.type.startsWith('image/')) { setStage('error'); setMsg('Please choose a photo (JPG or PNG).'); return }
    setStage('working'); setMsg('Looking at your photo…'); setRes(null); setChosen(null); setUnlocked(false)
    try {
      const img = new Image()
      img.src = URL.createObjectURL(file)
      await img.decode()
      const canvas = imageToCanvas(img)
      const r = await coach(canvas)
      setRes(r)
      if (r.original.result.petProb < 0.5) { setStage('notpet'); return }
      setChosen(r.best)
      setStage('done')
    } catch (e) {
      setStage('error'); setMsg('Something went wrong reading that photo. Try another one.')
      console.error(e)
    }
  }

  function download(c: HTMLCanvasElement, name: string) {
    const a = document.createElement('a')
    a.href = c.toDataURL('image/jpeg', 0.92); a.download = name; a.click()
  }

  function pay() {
    const entry: LedgerEntry = { at: new Date().toISOString(), amount, to: pet.rescuer || 'PetFinder.my rescue fund', pet: pet.name || 'pet' }
    const next = [entry, ...ledger].slice(0, 50)
    localStorage.setItem(LEDGER_KEY, JSON.stringify(next))
    setLedger(next); setUnlocked(true); setCheckout(false)
  }

  const set = <K extends keyof PetInfo>(k: K, v: PetInfo[K]) => setPet((p) => ({ ...p, [k]: v }))
  const origPct = res && meta ? percentile(res.original.result.score, meta) : 0
  const bestPct = res && meta ? percentile(res.best.result.score, meta) : 0
  const tipList = res && meta ? tips(res.original.result, meta) : []
  const raised = ledger.reduce((s, e) => s + e.amount, 0)

  return (
    <div>
      <section className="hero card">
        <h1>PawCoach: make your rescue pet's photo stand out</h1>
        <p>
          Upload a photo of a dog or cat waiting for a home. PawCoach scores it, explains what to fix, finds a better
          crop, and turns it into a ready-to-share adoption poster with a donation QR code.
        </p>
        <p className="privacy">Your photo never leaves your device: the AI runs inside your browser.</p>
        <div
          className="drop"
          onClick={() => fileRef.current?.click()}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) onFile(f) }}
        >
          {stage === 'loading' ? msg || 'Loading…' : stage === 'working' ? msg : 'Tap to choose a photo, or drop it here'}
          <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0])} />
        </div>
        {stage === 'error' && <p className="warn">{msg}</p>}
        {stage === 'notpet' && (
          <p className="warn">
            We couldn't find a dog or cat in this photo. PawCoach only works on pet photos, so try a clearer shot of the pet.
          </p>
        )}
      </section>

      {stage === 'done' && res && meta && chosen && (
        <>
          <section className="card">
            <h2>Your photo score</h2>
            <div className="compare">
              <figure>
                <CanvasView canvas={res.original.canvas} className="photo" />
                <figcaption>Original</figcaption>
                <ScoreBadge c={res.original} meta={meta} />
              </figure>
              {res.best !== res.original && (
                <figure>
                  <CanvasView canvas={res.best.canvas} className="photo" />
                  <figcaption>PawCoach suggestion: {res.best.label.toLowerCase()}</figcaption>
                  <ScoreBadge c={res.best} meta={meta} delta={bestPct - origPct} />
                </figure>
              )}
            </div>
            {tipList.length > 0 && (
              <>
                <h3>Tips for your next photo</h3>
                <ul className="tips">{tipList.map((t) => <li key={t.flag}>{t.text}</li>)}</ul>
              </>
            )}
            <h3>Pick the photo for your poster</h3>
            <div className="strip">
              {res.all.map((c, i) => (
                <button key={i} className={c === chosen ? 'thumb on' : 'thumb'} onClick={() => setChosen(c)}>
                  <CanvasView canvas={c.canvas} />
                  <span>{percentile(c.result.score, meta)}%</span>
                </button>
              ))}
            </div>
          </section>

          <section className="card two">
            <div>
              <h2>Adoption poster</h2>
              <div className="form">
                <label>Pet's name<input value={pet.name} onChange={(e) => set('name', e.target.value)} placeholder="Milo" /></label>
                <label>Species
                  <select value={pet.species} onChange={(e) => set('species', e.target.value)}>
                    <option>Dog</option><option>Cat</option><option>Puppy</option><option>Kitten</option>
                  </select>
                </label>
                <label>Age<input value={pet.age} onChange={(e) => set('age', e.target.value)} placeholder="2 years" /></label>
                <label>Sex<input value={pet.sex} onChange={(e) => set('sex', e.target.value)} placeholder="Male" /></label>
                <label className="wide">Personality<textarea value={pet.traits} onChange={(e) => set('traits', e.target.value)} placeholder="Gentle, loves belly rubs, good with kids" /></label>
                <div className="checks wide">
                  <label><input type="checkbox" checked={pet.vaccinated} onChange={(e) => set('vaccinated', e.target.checked)} /> Vaccinated</label>
                  <label><input type="checkbox" checked={pet.dewormed} onChange={(e) => set('dewormed', e.target.checked)} /> Dewormed</label>
                  <label><input type="checkbox" checked={pet.neutered} onChange={(e) => set('neutered', e.target.checked)} /> Neutered</label>
                </div>
                <label>Rescuer or shelter<input value={pet.rescuer} onChange={(e) => set('rescuer', e.target.value)} placeholder="Happy Paws Rescue" /></label>
                <label>Contact<input value={pet.contact} onChange={(e) => set('contact', e.target.value)} placeholder="WhatsApp 012-345 6789" /></label>
                <label className="wide">Donation link for the QR code<input value={pet.donateUrl} onChange={(e) => set('donateUrl', e.target.value)} placeholder="Your rescue's donation page" /></label>
                <label className="wide">Local sponsor (optional)<input value={pet.sponsor} onChange={(e) => set('sponsor', e.target.value)} placeholder="A pet shop or vet that sponsors posters" /></label>
              </div>
            </div>
            <div>
              <div className="formats">
                {FORMATS.map((f) => (
                  <button key={f.id} className={f.id === fmt ? 'chip on' : 'chip'} onClick={() => setFmt(f.id)} disabled={!unlocked && f.id !== 'post'}>
                    {f.label}{!unlocked && f.id !== 'post' ? ' 🔒' : ''}
                  </button>
                ))}
              </div>
              {poster && <CanvasView canvas={poster} className="poster" />}
              <div className="actions">
                <button onClick={() => poster && download(poster, `${pet.name || 'pet'}-${fmt}${unlocked ? '' : '-preview'}.jpg`)}>
                  {unlocked ? 'Download poster' : 'Download preview'}
                </button>
                {!unlocked && <button className="primary" onClick={() => setCheckout(true)}>Get the full adoption kit</button>}
                {onPublish && (
                  <button className="primary" onClick={() => onPublish({ canvas: chosen.canvas, score: chosen.result.score, pet })}>Publish as a PawPals card</button>
                )}
                {unlocked && (
                  <button onClick={() => { navigator.clipboard.writeText(caption(pet)); setCopied(true); setTimeout(() => setCopied(false), 1500) }}>
                    {copied ? 'Copied' : 'Copy social caption'}
                  </button>
                )}
              </div>
              {!unlocked && <p className="small">The full kit removes the watermark and adds story and print sizes plus a ready-made caption. You choose what to pay, and it goes to the rescue.</p>}
            </div>
          </section>
        </>
      )}

      {checkout && (
        <div className="modal" onClick={() => setCheckout(false)}>
          <div className="card sheet" onClick={(e) => e.stopPropagation()}>
            <h2>Pay what you want</h2>
            <p>100% of your payment goes to <strong>{pet.rescuer || 'the PetFinder.my rescue fund'}</strong> for {pet.name || 'this pet'}'s care.</p>
            <div className="amounts">
              {[5, 10, 20, 50].map((a) => (
                <button key={a} className={a === amount ? 'chip on' : 'chip'} onClick={() => setAmount(a)}>RM {a}</button>
              ))}
              <input type="number" min={1} value={amount} onChange={(e) => setAmount(Math.max(1, Number(e.target.value) || 1))} />
            </div>
            <p className="demo">Demo mode: this is a simulated checkout, and no real money is charged.</p>
            <button className="primary" onClick={pay}>Pay RM {amount} (demo)</button>
          </div>
        </div>
      )}

      {meta && (
        <section className="card how">
          <h2>How PawCoach works</h2>
          <ul>
            <li>A small image model, trained on {meta.n_train_photos ?? '9,912'} PetFinder.my photos and their real page-view popularity, runs fully in your browser.</li>
            <li>It tries several crops and a colour fix, and keeps the version it predicts people will click on most.</li>
            <li>The full adoption kit is pay-what-you-want. Payments go straight to the rescue, so PawCoach costs shelters nothing to run.</li>
          </ul>
          {raised > 0 && <p className="small">Demo total raised on this device: RM {raised} across {ledger.length} kits.</p>}
        </section>
      )}
    </div>
  )
}
