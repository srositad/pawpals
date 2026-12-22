import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Ctx } from '../App'
import { coach, imageToCanvas, percentile, scoreLabel, tips, type Candidate } from '../coach'
import { loadModel, type Meta } from '../model'
import { classifyDescription, waitRisk, type Pet, type TypeId } from '../pals'
import { CATEGORY } from '../pocket'
import { caption, drawPoster, FORMATS, type PetInfo } from '../poster'

type Stage = 'idle' | 'loading' | 'working' | 'done' | 'notpet' | 'error'

const START: PetInfo = {
  name: '', species: 'Dog', age: '', sex: '', traits: '', vaccinated: false, neutered: false, dewormed: false,
  rescuer: '', contact: '', donateUrl: '', sponsor: '',
}

function CanvasImg({ canvas, className, alt }: { canvas: HTMLCanvasElement; className?: string; alt: string }) {
  const url = useMemo(() => canvas.toDataURL('image/jpeg', 0.88), [canvas])
  return <img className={className} src={url} alt={alt} />
}

function Step({ n, title, badge, children }: { n: number; title: string; badge?: string; children: ReactNode }) {
  return (
    <div className="bg-white rounded-[24px] p-3.5 border border-[#EFE3D6] shadow-cozy space-y-3 animate-fade-up">
      <div className="flex items-center justify-between">
        <div className="font-display font-bold text-sm text-cocoa">{n}. {title}</div>
        {badge && <span className="px-2 py-0.5 rounded-full bg-sage text-forest text-[8.5px] font-extrabold uppercase">{badge}</span>}
      </div>
      {children}
    </div>
  )
}

const input = 'w-full px-3 py-2 rounded-xl bg-cream border border-[#E5D5C5] text-xs font-bold text-cocoa placeholder:text-warmbrown/40'

export default function Rescuers({ ctx, active }: { ctx: Ctx; active: boolean }) {
  const { state, update, toast } = ctx
  const [meta, setMeta] = useState<Meta | null>(null)
  const [stage, setStage] = useState<Stage>('idle')
  const [msg, setMsg] = useState('')
  const [res, setRes] = useState<{ original: Candidate; best: Candidate; all: Candidate[] } | null>(null)
  const [chosen, setChosen] = useState<Candidate | null>(null)
  const [pet, setPet] = useState<PetInfo>(START)
  const [fmt, setFmt] = useState('4:5')
  const [poster, setPoster] = useState<HTMLCanvasElement | null>(null)
  const [unlocked, setUnlocked] = useState(false)
  const [more, setMore] = useState(false)
  const [kit, setKit] = useState(false)
  const [kitAmount, setKitAmount] = useState(10)
  const fileRef = useRef<HTMLInputElement>(null)

  // the 17.5 MB photo model only loads for signed-in rescuers, so donors never download it
  useEffect(() => {
    if (!active || !state.isRescuer || meta || stage === 'loading') return
    setStage('loading')
    loadModel(setMsg).then((m) => { setMeta(m); setStage('idle') }).catch(() => { setStage('error'); setMsg('The photo coach could not load. Check your connection and try again.') })
  }, [active, state.isRescuer, meta, stage])

  useEffect(() => {
    if (!chosen) return
    let live = true
    drawPoster(chosen.canvas, pet, FORMATS.find((f) => f.id === fmt)!, !unlocked).then((c) => live && setPoster(c))
    return () => { live = false }
  }, [chosen, pet, fmt, unlocked])

  async function onFile(file: File) {
    if (!meta) return
    if (!file.type.startsWith('image/')) { setStage('error'); setMsg('Please choose a photo (JPG or PNG).'); return }
    setStage('working'); setMsg('Looking at your photo…'); setRes(null); setChosen(null); setUnlocked(false)
    try {
      const img = new Image(); img.src = URL.createObjectURL(file); await img.decode()
      const r = await coach(imageToCanvas(img))
      setRes(r)
      if (r.original.result.petProb < 0.5) { setStage('notpet'); return }
      setChosen(r.best); setStage('done')
    } catch (e) {
      console.error(e); setStage('error'); setMsg('Something went wrong reading that photo. Try another one.')
    }
  }

  const set = <K extends keyof PetInfo>(k: K, v: PetInfo[K]) => setPet((p) => ({ ...p, [k]: v }))

  function download() {
    if (!poster) return
    const a = document.createElement('a')
    a.href = poster.toDataURL('image/jpeg', 0.92); a.download = `${pet.name || 'pet'}-${fmt.replace(':', 'x')}${unlocked ? '' : '-preview'}.jpg`; a.click()
  }

  function finishPublish(type: TypeId, how: string) {
    if (!chosen) return
    ctx.open(null)
    const species = /cat|kitten|kucing/i.test(pet.species) ? 'Cat' : 'Dog'
    const months = (() => { const m = pet.age.match(/(\d+)\s*(m|month|bulan)/i); const y = pet.age.match(/(\d+)\s*(y|yr|year|tahun)/i); return m ? +m[1] : y ? +y[1] * 12 : 12 })()
    const risk = waitRisk({
      species, age_months: months, mixed: true, female: /female|girl|betina/i.test(pet.sex), group: false, large: false, longFur: false,
      vaccinated: pet.vaccinated, dewormed: pet.dewormed, sterilized: pet.neutered, healthy: true, fee: false, photos: 1,
      description: pet.traits, type, photoScore: chosen.result.score,
    }, ctx.models)
    const small = document.createElement('canvas')
    const s = Math.min(1, 480 / Math.max(chosen.canvas.width, chosen.canvas.height))
    small.width = Math.round(chosen.canvas.width * s); small.height = Math.round(chosen.canvas.height * s)
    small.getContext('2d')!.drawImage(chosen.canvas, 0, 0, small.width, small.height)
    const card: Pet = {
      id: 'custom-' + Date.now(), name: pet.name || 'New friend', species, age_months: months, gender: pet.sex, breed: 'Mixed',
      vaccinated: pet.vaccinated, dewormed: pet.dewormed, sterilized: pet.neutered, size: '', description: pet.traits || 'A lovely rescue looking for a friend.',
      type, wait_risk: Math.round(risk * 1000) / 1000, photo_score: Math.round(chosen.result.score * 10) / 10, photo: small.toDataURL('image/jpeg', 0.8), custom: true,
    }
    ctx.addPet(card)
    toast(`${card.name} is live as a ${CATEGORY[type].one} (${how}) ✨`)
    ctx.go('meet')
  }

  function publish() {
    const cls = classifyDescription(pet.traits || '', ctx.models)
    if (cls.via === 'suggest') {
      ctx.open({ kind: 'pick', name: pet.name, suggested: cls.type, onPick: (t) => finishPublish(t, 'picked by you') })
      return
    }
    finishPublish(cls.type, cls.via === 'keywords' ? 'read from your story' : 'read from your story, AI broke a tie')
  }

  if (!state.isRescuer) {
    return (
      <div className="px-4 pt-10 animate-fade-up">
        <div className="bg-white rounded-[28px] p-6 border-2 border-[#E5D5C5] shadow-card text-center">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-peach flex items-center justify-center text-2xl mb-3" aria-hidden="true">🔒</div>
          <span className="inline-block px-2.5 py-0.5 rounded-full bg-butter text-cocoa text-[9.5px] font-extrabold uppercase tracking-wide mb-2">Verified Rescuers Only</span>
          <h1 className="font-display font-bold text-xl text-cocoa mb-1.5">Rescuer Studio</h1>
          <p className="text-xs font-semibold text-warmbrown/80 leading-relaxed mb-5">This studio is for verified rescue partners to upload rescued dogs &amp; cats, get free AI photo coaching and create adoption posters.</p>
          <button onClick={() => { update((s) => ({ ...s, isRescuer: true })); toast('Signed in as Verified Rescuer (Demo)') }} className="w-full py-3 rounded-2xl bg-forest text-white font-display font-bold text-sm shadow-tactile btn-press">
            Log in as Verified Rescuer (Demo)
          </button>
        </div>
      </div>
    )
  }

  const origPct = res && meta ? percentile(res.original.result.score, meta) : 0
  const bestPct = res && meta ? percentile(res.best.result.score, meta) : 0
  const tipList = res && meta ? tips(res.original.result, meta) : []

  return (
    <div className="px-3.5 pt-3 pb-3 space-y-3 animate-fade-up">
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-1.5">
            <h1 className="font-display font-bold text-lg text-cocoa">Rescuer Studio</h1>
            <span className="px-2 py-0.5 rounded-full bg-peach text-terracotta text-[8.5px] font-extrabold uppercase">Rescuer Only</span>
          </div>
          <p className="text-[10.5px] font-semibold text-warmbrown/75">Create adoption posters in a few cozy steps.</p>
        </div>
        <button onClick={() => update((s) => ({ ...s, isRescuer: false }))} className="text-[10px] font-extrabold text-warmbrown underline">Sign out</button>
      </div>

      <Step n={1} title="Upload a photo" badge="AI photo coach">
        <p className="text-[10.5px] font-semibold text-forest">Your photo never leaves your device: the AI runs inside your browser.</p>
        <button onClick={() => fileRef.current?.click()} disabled={!meta || stage === 'working'}
          onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) onFile(f) }}
          className="w-full rounded-2xl border-2 border-dashed border-[#E8C3AE] bg-cream py-6 px-3 text-center text-xs font-extrabold text-terracotta btn-press disabled:opacity-70">
          {!meta && stage !== 'error' ? <span className="flex flex-col items-center gap-2"><span className="spinner" />Loading the photo coach…</span>
            : stage === 'working' ? <span className="flex flex-col items-center gap-2"><span className="spinner" />{msg}</span>
            : <>📷 Tap to choose a photo of a rescued dog or cat</>}
        </button>
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) onFile(f) }} />
        {stage === 'error' && <p className="text-[11px] font-bold text-terracotta">{msg}</p>}
        {stage === 'notpet' && <p className="text-[11px] font-bold text-terracotta">We couldn't find a dog or cat in this photo. The coach only works on pet photos, so try a clearer shot of the pet.</p>}
      </Step>

      {stage === 'done' && res && meta && chosen && (
        <>
          <Step n={2} title="Your photo score">
            <div className="grid grid-cols-2 gap-2">
              {[{ c: res.original, label: 'Original', pct: origPct }, ...(res.best !== res.original ? [{ c: res.best, label: `Suggestion: ${res.best.label.toLowerCase()}`, pct: bestPct }] : [])].map(({ c, label, pct }) => (
                <figure key={label} className="m-0">
                  <CanvasImg canvas={c.canvas} alt={label} className="w-full aspect-square object-cover rounded-xl bg-cream" />
                  <figcaption className="text-[9.5px] font-bold text-warmbrown/70 mt-1 truncate">{label}</figcaption>
                  <div className="flex items-baseline gap-1"><span className="font-display font-bold text-2xl text-terracotta">{pct}%</span><span className="text-[10px] font-extrabold text-cocoa">{scoreLabel(pct)}</span></div>
                </figure>
              ))}
            </div>
            <p className="text-[10px] font-semibold text-warmbrown/70">The score says how this photo compares with {meta.n_train_photos?.toLocaleString() ?? '9,912'} PetFinder.my shelter photos and how many people viewed them.{bestPct > origPct ? ` The suggestion scores ${bestPct - origPct} points higher.` : ''}</p>
            {tipList.length > 0 && (
              <div className="bg-butter/60 rounded-2xl p-2.5">
                <div className="text-[10.5px] font-extrabold text-cocoa mb-1">Tips for your next photo</div>
                <ul className="list-disc pl-4 space-y-0.5">{tipList.map((t) => <li key={t.flag} className="text-[10.5px] font-semibold text-warmbrown">{t.text}</li>)}</ul>
              </div>
            )}
          </Step>

          <Step n={3} title="Pick the photo for your poster">
            <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
              {res.all.map((c, i) => (
                <button key={i} onClick={() => setChosen(c)} aria-label={`Use ${c.label}, score ${percentile(c.result.score, meta)}%`}
                  className={`relative shrink-0 w-[72px] rounded-xl overflow-hidden border-2 ${c === chosen ? 'border-terracotta' : 'border-transparent'}`}>
                  <CanvasImg canvas={c.canvas} alt="" className="w-full aspect-square object-cover" />
                  <span className="absolute bottom-0.5 left-0.5 text-[9px] font-extrabold bg-cocoa/80 text-cream px-1 rounded-md">{percentile(c.result.score, meta)}%</span>
                </button>
              ))}
            </div>
          </Step>

          <Step n={4} title="Live Poster Editor" badge="Rescuer Only">
            <div className="grid grid-cols-3 gap-1.5">
              {FORMATS.map((f) => (
                <button key={f.id} onClick={() => setFmt(f.id)} className={`py-1.5 rounded-xl text-[10.5px] font-extrabold border ${fmt === f.id ? 'bg-cocoa text-cream border-cocoa' : 'bg-cream text-warmbrown border-[#E5D5C5]'}`}>{f.label}</button>
              ))}
            </div>
            <div className="holo-border p-2 rounded-[22px]">
              {poster ? <CanvasImg canvas={poster} alt="Adoption poster preview" className="w-full rounded-[16px]" /> : <div className="aspect-[4/5] grid place-items-center"><span className="spinner" /></div>}
            </div>
            <input value={pet.name} onChange={(e) => set('name', e.target.value)} placeholder="Pet name" aria-label="Pet name" className={input} />
            <div className="grid grid-cols-3 gap-2">
              <select value={pet.species} onChange={(e) => set('species', e.target.value)} aria-label="Species" className={input}>
                <option>Dog</option><option>Cat</option><option>Puppy</option><option>Kitten</option>
              </select>
              <input value={pet.age} onChange={(e) => set('age', e.target.value)} placeholder="Age, e.g. 2 yrs" aria-label="Age" className={input} />
              <input value={pet.sex} onChange={(e) => set('sex', e.target.value)} placeholder="Girl / Boy" aria-label="Gender" className={input} />
            </div>
            <textarea value={pet.traits} onChange={(e) => set('traits', e.target.value)} rows={3} aria-label="Story and personality"
              placeholder="Story and personality, e.g. Rescued from a rainy sidewalk. Loves cuddles and naps on laps." className={`${input} font-semibold`} />
            <button onClick={() => setMore((m) => !m)} className="text-[10.5px] font-extrabold text-terracotta">{more ? '− Hide' : '+ Add'} health, contact and donation QR</button>
            {more && (
              <div className="space-y-2">
                <div className="flex flex-wrap gap-3 text-[11px] font-bold text-cocoa">
                  {([['vaccinated', 'Vaccinated'], ['dewormed', 'Dewormed'], ['neutered', 'Neutered']] as const).map(([k, l]) => (
                    <label key={k} className="flex items-center gap-1"><input type="checkbox" checked={pet[k]} onChange={(e) => set(k, e.target.checked)} />{l}</label>
                  ))}
                </div>
                <input value={pet.rescuer} onChange={(e) => set('rescuer', e.target.value)} placeholder="Rescuer or shelter name" aria-label="Rescuer or shelter" className={input} />
                <input value={pet.contact} onChange={(e) => set('contact', e.target.value)} placeholder="Contact, e.g. WhatsApp number" aria-label="Contact" className={input} />
                <input value={pet.donateUrl} onChange={(e) => set('donateUrl', e.target.value)} placeholder="Donation link (becomes a QR code)" aria-label="Donation link" className={input} />
                <input value={pet.sponsor} onChange={(e) => set('sponsor', e.target.value)} placeholder="Local sponsor (optional)" aria-label="Local sponsor" className={input} />
              </div>
            )}
          </Step>

          <Step n={5} title="Publish & share">
            <div className="grid grid-cols-2 gap-2">
              <button onClick={download} className="py-2.5 rounded-2xl border border-[#D8C5B4] bg-cream text-cocoa font-display font-bold text-xs btn-press">{unlocked ? 'Download poster' : 'Download preview'}</button>
              <button onClick={publish} className="py-2.5 rounded-2xl bg-forest text-white font-display font-bold text-xs shadow-tactile btn-press">Publish Poster ✨</button>
            </div>
            <p className="text-[10px] font-semibold text-warmbrown/70">Publishing adds {pet.name || 'your pal'} to Meet Pets. The AI reads the personality from your story, and asks you when the story doesn't say.</p>
            {unlocked ? (
              <button onClick={() => { navigator.clipboard.writeText(caption(pet)); toast('Caption copied') }} className="w-full py-2 rounded-xl bg-butter border border-[#E8D595] text-[11px] font-extrabold text-cocoa btn-press">Copy social media caption</button>
            ) : (
              <button onClick={() => setKit(true)} className="w-full py-2 rounded-xl bg-butter border border-[#E8D595] text-[11px] font-extrabold text-cocoa btn-press">Remove watermark · pay what you want (demo)</button>
            )}
          </Step>
        </>
      )}

      {kit && (
        <div className="absolute inset-0 bg-cocoa/50 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-3" onClick={() => setKit(false)} role="dialog" aria-modal="true">
          <div className="bg-white rounded-[28px] p-4 w-full max-w-[355px] shadow-card animate-fade-up" onClick={(e) => e.stopPropagation()}>
            <h2 className="font-display font-bold text-lg text-cocoa mb-1">Pay what you want</h2>
            <div className="bg-butter/70 rounded-xl px-2.5 py-1 text-[10px] font-extrabold text-cocoa text-center mb-2">DEMO – No Real Payment</div>
            <p className="text-[11px] font-semibold text-warmbrown/80 mb-3">All of it would go to {pet.rescuer || 'the rescue'} for {pet.name || 'this pet'}'s care. You get the poster without the watermark and a ready-made caption.</p>
            <div className="grid grid-cols-4 gap-2 mb-4">
              {[5, 10, 20, 50].map((a) => <button key={a} onClick={() => setKitAmount(a)} className={`py-2 rounded-xl text-xs font-extrabold border ${kitAmount === a ? 'bg-terracotta text-white border-terracotta' : 'bg-white text-cocoa border-[#E5D5C5]'}`}>RM {a}</button>)}
            </div>
            <button onClick={() => { setUnlocked(true); setKit(false); toast(`Thank you! RM ${kitAmount} for the rescue (demo)`) }} className="w-full py-3 rounded-2xl bg-forest text-white font-display font-bold text-sm shadow-tactile btn-press">Pay RM {kitAmount} (demo)</button>
          </div>
        </div>
      )}
    </div>
  )
}
