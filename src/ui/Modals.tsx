import { useState, type ReactNode } from 'react'
import type { Ctx } from '../App'
import type { Pet, TypeId } from '../pals'
import { CATEGORY, FACILITIES, factsLine, healthLine, identity, shortDesc, today, TYPE_ORDER } from '../pocket'
import { blurb } from '../pals'
import { typeLabels } from '../pocket'
import { AlbumIcon, PetArt, PetPhoto } from './Art'

export type Modal =
  | null
  | { kind: 'card'; petId: string }
  | { kind: 'sponsor'; petId: string }
  | { kind: 'meal'; petId: string }
  | { kind: 'thanks'; petId: string; amount: number; freq: 'monthly' | 'once' }
  | { kind: 'facilities' }
  | { kind: 'move' }
  | { kind: 'shelter' }
  | { kind: 'pick'; name: string; suggested: TypeId; onPick: (t: TypeId) => void }

function Sheet({ onClose, children, max = 'max-w-[365px]', center = false }: { onClose: () => void; children: ReactNode; max?: string; center?: boolean }) {
  return (
    <div className={`absolute inset-0 bg-cocoa/50 backdrop-blur-sm z-50 flex justify-center p-3 ${center ? 'items-center' : 'items-end sm:items-center'}`} onClick={onClose} role="dialog" aria-modal="true">
      <div className={`bg-white rounded-[28px] p-4 w-full ${max} max-h-[85%] flex flex-col shadow-card animate-fade-up`} onClick={(e) => e.stopPropagation()}>{children}</div>
    </div>
  )
}

function Close({ onClick }: { onClick: () => void }) {
  return <button onClick={onClick} aria-label="Close" className="w-7 h-7 rounded-full bg-cream text-xs font-bold shrink-0">✕</button>
}

/** Share a pet with the phone's share sheet, or copy a message with the demo link. */
export async function sharePet(ctx: Ctx, pet: Pet) {
  const url = window.location.href.split('?')[0].split('#')[0]
  const text = `Meet ${pet.name}, a rescued ${pet.species.toLowerCase()} and a true ${CATEGORY[pet.type].one} waiting for a home. You can sponsor their care on PawPocket:`
  try {
    if (navigator.share) { await navigator.share({ title: `Meet ${pet.name} on PawPocket`, text, url }); return }
    await navigator.clipboard.writeText(`${text} ${url}`)
    ctx.toast('Link copied. Paste it to a friend 💌')
  } catch { /* the person closed the share sheet */ }
}

function ShareIcon() {
  return (
    <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="18" cy="5" r="2.5" /><circle cx="6" cy="12" r="2.5" /><circle cx="18" cy="19" r="2.5" /><path d="M8.2 10.8l7.6-4.4M8.2 13.2l7.6 4.4" />
    </svg>
  )
}

function PetCard({ ctx, pet }: { ctx: Ctx; pet: Pet }) {
  const [flipped, setFlipped] = useState(false)
  const close = () => ctx.open(null)
  const saved = ctx.state.saved.includes(pet.id)
  const toggleSave = () => {
    ctx.update((s) => ({ ...s, saved: saved ? s.saved.filter((x) => x !== pet.id) : [...s.saved, pet.id] }))
    ctx.toast(saved ? `Removed ${pet.name} from saved.` : `Saved ${pet.name} to My Pals! 💛`)
  }
  return (
    <div className="absolute inset-0 bg-cocoa/50 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={close} role="dialog" aria-modal="true" aria-label={`${pet.name}'s card`}>
      <div className="w-full max-w-[330px] flip-perspective" onClick={(e) => e.stopPropagation()}>
        <div className={`flip-inner ${flipped ? 'is-flipped' : ''}`}>
          <div className="flip-face holo-border p-2.5 rounded-[28px] shadow-card" aria-hidden={flipped}>
            <div className="bg-white rounded-[22px] p-4 text-center">
              <div className="flex justify-between items-center mb-2">
                <span className="text-[9.5px] font-extrabold px-2.5 py-0.5 rounded-full bg-peach text-terracotta">{CATEGORY[pet.type].plural}</span>
                <Close onClick={close} />
              </div>
              <PetPhoto pet={pet} className="aspect-square mb-3 rounded-2xl" />
              <h2 className="font-display font-bold text-2xl text-cocoa leading-tight">{pet.name}</h2>
              <div className="text-xs font-extrabold text-terracotta mb-1">{identity(pet)}</div>
              <p className="text-[11px] font-semibold text-warmbrown/70 mb-2">{factsLine(pet)}</p>
              <p className="text-xs font-semibold text-warmbrown/80 mb-4 line-clamp-2">{shortDesc(pet)}</p>
              <button onClick={() => setFlipped(true)} className="w-full py-2.5 rounded-2xl bg-cocoa text-cream font-display font-bold text-xs btn-press">Flip Card for Rescue Story ↻</button>
            </div>
          </div>
          <div className="flip-face flip-back holo-border p-2.5 rounded-[28px] shadow-card" aria-hidden={!flipped}>
            <div className="bg-white rounded-[22px] p-4 h-full flex flex-col justify-between">
              <div className="min-h-0 flex flex-col">
                <div className="flex justify-between items-center mb-2">
                  <span className="font-display font-bold text-sm text-cocoa">{pet.name}'s Story</span>
                  <div className="flex items-center gap-2">
                    <button onClick={() => sharePet(ctx, pet)} className="flex items-center gap-1 text-[10px] font-extrabold text-forest" aria-label={`Share ${pet.name}`}><ShareIcon /> Share</button>
                    <button onClick={() => setFlipped(false)} className="text-[10px] font-extrabold text-terracotta">↺ Front</button>
                  </div>
                </div>
                <p className="text-xs font-semibold text-warmbrown/85 bg-cream rounded-2xl p-3 mb-2.5 leading-relaxed overflow-y-auto max-h-[260px]">{blurb(pet, typeLabels)}</p>
                <div className="text-[10.5px] font-bold text-cocoa mb-1">Habits &amp; Personality</div>
                <p className="text-[11px] font-semibold text-warmbrown/75 mb-1">{CATEGORY[pet.type].tagline}.</p>
                {healthLine(pet) && <p className="text-[11px] font-bold text-forest mb-3">✓ {healthLine(pet)}</p>}
              </div>
              <div className="flex gap-2">
                <button onClick={toggleSave} className="flex-1 py-2.5 rounded-2xl border border-[#D8C5B4] bg-cream text-cocoa font-display font-bold text-xs btn-press">{saved ? '♥ Saved' : '♡ Save'}</button>
                <button onClick={() => ctx.open({ kind: 'sponsor', petId: pet.id })} className="flex-1 py-2.5 rounded-2xl bg-terracotta text-white font-display font-bold text-xs btn-press">Sponsor</button>
              </div>
              <button onClick={() => ctx.open({ kind: 'meal', petId: pet.id })} className="mt-2 w-full text-[10.5px] font-extrabold text-terracotta">🍲 Or give {pet.name} a meal today · RM 3</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function Sponsor({ ctx, pet }: { ctx: Ctx; pet: Pet }) {
  const [freq, setFreq] = useState<'monthly' | 'once'>('monthly')
  const [amount, setAmount] = useState(10)
  const close = () => ctx.open(null)
  function confirm() {
    ctx.update((s) => ({ ...s, demoMode: 'mine', sponsored: [...s.sponsored, { petId: pet.id, amount, freq, date: today(), location: 'garden' }] }))
    ctx.open({ kind: 'thanks', petId: pet.id, amount, freq })
  }
  return (
    <Sheet onClose={close} max="max-w-[355px]">
      <div className="flex justify-between items-center mb-2">
        <h2 className="font-display font-bold text-lg text-cocoa truncate">Sponsor {pet.name}</h2>
        <Close onClick={close} />
      </div>
      <div className="bg-butter/70 rounded-xl px-2.5 py-1 text-[10px] font-extrabold text-cocoa text-center mb-3">DEMO – No Real Payment</div>
      <div className="flex items-center gap-3 p-2.5 rounded-2xl bg-cream border border-[#EFE3D6] mb-3">
        <PetPhoto pet={pet} className="w-14 h-14 shrink-0" />
        <div className="min-w-0">
          <div className="font-display font-bold text-sm text-cocoa truncate">{pet.name}</div>
          <div className="text-[10px] font-bold text-terracotta">{identity(pet)} • {CATEGORY[pet.type].one}</div>
        </div>
      </div>
      <p className="text-[10.5px] font-semibold text-warmbrown/80 mb-3">All of it would go to {pet.name}'s rescuer for food, vaccines and vet care.</p>
      <div className="grid grid-cols-2 gap-2 mb-3">
        {(['monthly', 'once'] as const).map((f) => (
          <button key={f} onClick={() => setFreq(f)} className={`py-2 rounded-xl text-xs font-extrabold border ${freq === f ? 'bg-cocoa text-cream border-cocoa' : 'bg-cream text-warmbrown border-[#E5D5C5]'}`}>{f === 'monthly' ? 'Monthly' : 'One-Time'}</button>
        ))}
      </div>
      <div className="grid grid-cols-3 gap-2 mb-4">
        {[5, 10, 20].map((a) => (
          <button key={a} onClick={() => setAmount(a)} className={`py-2 rounded-xl text-xs font-extrabold border ${amount === a ? 'bg-terracotta text-white border-terracotta' : 'bg-white text-cocoa border-[#E5D5C5]'}`}>RM {a}</button>
        ))}
      </div>
      <button onClick={confirm} className="w-full py-3 rounded-2xl bg-forest text-white font-display font-bold text-sm shadow-tactile btn-press">Confirm Sponsorship (demo)</button>
    </Sheet>
  )
}

function Meal({ ctx, pet }: { ctx: Ctx; pet: Pet }) {
  const close = () => ctx.open(null)
  function give() {
    ctx.update((s) => ({ ...s, demoMode: 'mine', sponsored: [...s.sponsored, { petId: pet.id, amount: 3, freq: 'once', date: today(), location: 'garden' }] }))
    ctx.open({ kind: 'thanks', petId: pet.id, amount: 3, freq: 'once' })
  }
  return (
    <Sheet onClose={close} max="max-w-[340px]">
      <div className="flex justify-between items-center mb-2">
        <h2 className="font-display font-bold text-lg text-cocoa truncate">A meal for {pet.name}</h2>
        <Close onClick={close} />
      </div>
      <div className="bg-butter/70 rounded-xl px-2.5 py-1 text-[10px] font-extrabold text-cocoa text-center mb-3">DEMO – No Real Payment</div>
      <div className="flex items-center gap-3 p-2.5 rounded-2xl bg-cream border border-[#EFE3D6] mb-3">
        <PetPhoto pet={pet} className="w-14 h-14 shrink-0" />
        <p className="text-[11px] font-semibold text-warmbrown/85 leading-snug">RM 3 covers a day of food for {pet.name}. It goes to {pet.name}'s rescuer, one time only.</p>
      </div>
      <button onClick={give} className="w-full py-3 rounded-2xl bg-terracotta text-white font-display font-bold text-sm shadow-tactile btn-press">🍲 Give a meal · RM 3 (demo)</button>
    </Sheet>
  )
}

function Thanks({ ctx, pet, amount, freq }: { ctx: Ctx; pet: Pet; amount: number; freq: 'monthly' | 'once' }) {
  return (
    <div className="absolute inset-0 bg-cocoa/50 backdrop-blur-sm z-50 flex items-center justify-center p-5" role="dialog" aria-modal="true">
      <div className="bg-white rounded-[28px] p-6 w-full max-w-[320px] shadow-card text-center animate-fade-up">
        <div className="text-3xl mb-1" aria-hidden="true">🎉✨💛</div>
        <h2 className="font-display font-bold text-xl text-cocoa leading-tight">You just made a little world brighter!</h2>
        <div className="my-3 animate-float"><PetArt pet={pet} size={108} /></div>
        <p className="text-xs font-semibold text-warmbrown/80 mb-4">{pet.name} received your <strong>RM {amount}</strong> {amount === 3 && freq === 'once' ? 'meal' : freq === 'monthly' ? 'monthly sponsorship' : 'one-time sponsorship'} (demo) and moved into your Pet World!</p>
        <button onClick={() => { ctx.open(null); ctx.go('home') }} className="w-full py-3 rounded-2xl bg-forest text-white font-display font-bold text-sm shadow-tactile btn-press">Visit Your Pet World →</button>
        <button onClick={() => sharePet(ctx, pet)} className="w-full mt-2 py-2.5 rounded-2xl bg-cream border border-[#D8C5B4] text-cocoa font-display font-bold text-xs btn-press flex items-center justify-center gap-1.5"><ShareIcon /> Ask a friend to help {pet.name}</button>
      </div>
    </div>
  )
}

function Facilities({ ctx }: { ctx: Ctx }) {
  const close = () => ctx.open(null)
  return (
    <Sheet onClose={close}>
      <div className="flex justify-between items-center mb-1">
        <h2 className="font-display font-bold text-lg text-cocoa">Expand Your World</h2>
        <Close onClick={close} />
      </div>
      <div className="bg-butter/70 rounded-xl px-2.5 py-1.5 text-[10px] font-bold text-cocoa mb-3">DEMO – No Real Payment • Facility support helps real rescue spaces separately from individual pet sponsorships.</div>
      <div className="space-y-2 overflow-y-auto">
        {FACILITIES.map((f) => {
          const owned = ctx.state.facilities.includes(f.id)
          return (
            <div key={f.id} className="flex items-center gap-3 p-2.5 rounded-2xl border border-[#EFE3D6]" style={{ background: owned ? '#F1FAF4' : f.color }}>
              <div className="text-2xl" aria-hidden="true">{f.icon}</div>
              <div className="flex-1 min-w-0">
                <div className="font-display font-bold text-xs text-cocoa">{f.name}</div>
                <div className="text-[10px] font-semibold text-warmbrown/80 leading-tight">{f.desc}</div>
              </div>
              {owned
                ? <span className="text-[10px] font-extrabold text-forest px-2 py-1 rounded-full bg-white">Unlocked ✓</span>
                : <button onClick={() => { ctx.update((s) => ({ ...s, facilities: [...s.facilities, f.id] })); ctx.toast(`Unlocked ${f.name}! 🏡`) }}
                    className="shrink-0 bg-cocoa text-cream text-[10px] font-extrabold px-2.5 py-1.5 rounded-xl btn-press" aria-label={`Unlock ${f.name} for RM ${f.cost} (demo)`}>RM {f.cost}</button>}
            </div>
          )
        })}
      </div>
    </Sheet>
  )
}

function MoveToShelter({ ctx }: { ctx: Ctx }) {
  const close = () => ctx.open(null)
  const byId = new Map(ctx.pets.map((p) => [p.id, p]))
  const entries = ctx.state.sponsored.map((entry, idx) => ({ entry, idx }))
  const garden = entries.filter(({ entry }) => entry.location === 'garden')
  const inShelter = entries.length - garden.length
  const move = (idx: number) => {
    const p = byId.get(ctx.state.sponsored[idx].petId)
    ctx.update((s) => ({ ...s, sponsored: s.sponsored.map((e, i) => (i === idx ? { ...e, location: 'shelter' } : e)) }))
    ctx.toast(`${p?.name || 'Your pal'} moved to Your Pals Shelter 🏡`)
  }
  const keepSix = () => {
    let kept = 0; let moved = 0
    ctx.update((s) => ({
      ...s, sponsored: s.sponsored.map((e) => {
        if (e.location !== 'garden') return e
        if (kept < 6) { kept++; return e }
        moved++; return { ...e, location: 'shelter' as const }
      }),
    }))
    ctx.toast(moved || garden.length > 6 ? `Moved ${garden.length - 6} pals to Your Pals Shelter! 🏡` : 'Your garden already has 6 or fewer pals.')
  }
  return (
    <Sheet onClose={close}>
      <div className="flex items-center justify-between mb-1">
        <div className="flex items-center gap-2"><span className="text-lg" aria-hidden="true">🏡</span><h2 className="font-display font-bold text-lg text-cocoa">Move pals to Shelter</h2></div>
        <Close onClick={close} />
      </div>
      <p className="text-[11px] font-semibold text-warmbrown/80 mb-3 leading-snug">Keep your Home garden cozy and uncrowded. You can still switch them at <strong>'Your Pals Shelter'</strong> to move back to the garden.</p>
      <div className="flex items-center justify-between bg-sage/50 border border-[#B3DBC4] rounded-xl px-3 py-1.5 text-[10.5px] font-extrabold text-forest mb-3">
        <span>In Garden: {garden.length}</span><span>In Shelter: {inShelter}</span>
      </div>
      {garden.length > 6 && <button onClick={keepSix} className="w-full py-2 mb-3 rounded-xl bg-butter text-cocoa border border-[#E8D595] font-display font-semibold text-xs btn-press">Keep 6 in Garden &amp; Move Rest to Shelter</button>}
      <div className="space-y-2 overflow-y-auto pr-0.5 flex-1 mb-3 min-h-0">
        {garden.length === 0 ? (
          <div className="bg-cream rounded-2xl p-5 text-center border border-[#EFE3D6]">
            <div className="text-3xl mb-1" aria-hidden="true">🏡</div>
            <div className="font-display font-bold text-sm text-cocoa">Your garden is super tidy!</div>
            <p className="text-[11px] font-semibold text-warmbrown/75 mt-1">All your sponsored pals are resting cozy in Your Pals Shelter.</p>
          </div>
        ) : garden.map(({ entry, idx }) => {
          const p = byId.get(entry.petId); if (!p) return null
          return (
            <div key={idx} className="flex items-center justify-between gap-2.5 p-2.5 rounded-2xl bg-cream border border-[#EFE3D6]">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0" style={{ background: CATEGORY[p.type].cardBg }}><PetArt pet={p} size={38} /></div>
                <div className="min-w-0"><div className="font-display font-bold text-sm text-cocoa truncate">{p.name}</div><div className="text-[10px] font-bold text-forest">In Garden • RM {entry.amount}</div></div>
              </div>
              <button onClick={() => move(idx)} className="shrink-0 px-3 py-1.5 rounded-xl bg-white border border-[#D8C5B4] text-[10.5px] font-extrabold text-cocoa hover:bg-peach/50 btn-press">Move to Shelter</button>
            </div>
          )
        })}
      </div>
      <button onClick={() => ctx.open({ kind: 'shelter' })} className="w-full py-2.5 rounded-2xl bg-cocoa text-cream font-display font-semibold text-xs btn-press flex items-center justify-center gap-1.5">
        <AlbumIcon className="w-3.5 h-3.5" /> Open Your Pals Shelter
      </button>
    </Sheet>
  )
}

function PalsShelter({ ctx }: { ctx: Ctx }) {
  const close = () => ctx.open(null)
  const byId = new Map(ctx.pets.map((p) => [p.id, p]))
  const all = ctx.state.sponsored
  const inGarden = all.filter((e) => e.location === 'garden').length
  const toggle = (idx: number) => {
    const e = all[idx]; const p = byId.get(e.petId)
    ctx.update((s) => ({ ...s, sponsored: s.sponsored.map((x, i) => (i === idx ? { ...x, location: x.location === 'garden' ? 'shelter' : 'garden' } : x)) }))
    ctx.toast(e.location === 'garden' ? `${p?.name || 'Your pal'} moved to Your Pals Shelter 🏡` : `${p?.name || 'Your pal'} moved back to the Garden! 🌿`)
  }
  return (
    <Sheet onClose={close} max="max-w-[375px]">
      <div className="flex items-center justify-between mb-1">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-xl bg-butter border border-[#E8D595] flex items-center justify-center text-cocoa"><AlbumIcon /></div>
          <h2 className="font-display font-bold text-lg text-cocoa">Your Pals Shelter</h2>
        </div>
        <Close onClick={close} />
      </div>
      <div className="bg-cream border border-[#EFE3D6] rounded-xl px-3 py-1.5 text-[10.5px] font-extrabold text-warmbrown flex items-center justify-between mb-3">
        <span>In Garden: <span className="text-forest">{inGarden}</span></span><span>•</span>
        <span>In Shelter: <span className="text-cocoa">{all.length - inGarden}</span></span><span>•</span>
        <span>Total: <span className="text-terracotta">{all.length}</span></span>
      </div>
      <div className="overflow-y-auto pr-0.5 flex-1 min-h-0">
        {all.length === 0 ? (
          <div className="bg-cream rounded-2xl p-6 text-center border-2 border-dashed border-[#D8C5B4]">
            <div className="text-4xl mb-2" aria-hidden="true">💌</div>
            <div className="font-display font-bold text-base text-cocoa">Your Pals Shelter is empty</div>
            <p className="text-xs font-semibold text-warmbrown/75 mt-1 mb-3">Sponsor a rescued dog or cat to collect their postcard stamp here!</p>
            <button onClick={() => { close(); ctx.go('meet') }} className="px-4 py-2 rounded-xl bg-terracotta text-white font-display font-semibold text-xs btn-press">Meet Pets</button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2.5">
            {all.map((e, idx) => {
              const p = byId.get(e.petId); if (!p) return null
              const g = e.location === 'garden'
              return (
                <div key={idx} className="stamp-card rounded-2xl p-2.5 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-1 mb-1.5">
                      <span className={`text-[9px] font-extrabold px-2 py-0.5 rounded-full ${g ? 'bg-sage text-forest' : 'bg-[#EFE3D6] text-warmbrown'}`}>{g ? 'In Garden' : 'In Shelter'}</span>
                      <span className="text-[8.5px] font-bold text-warmbrown/60">RM {e.amount}</span>
                    </div>
                    <div className="rounded-xl py-2 mb-1.5 flex items-center justify-center" style={{ background: CATEGORY[p.type].cardBg }}><PetArt pet={p} size={50} /></div>
                    <div className="font-display font-bold text-sm text-cocoa leading-tight truncate">{p.name}</div>
                    <div className="text-[9px] font-semibold text-warmbrown/70 mb-2">{e.date}</div>
                  </div>
                  <button onClick={() => toggle(idx)} className={`w-full py-1.5 rounded-xl text-[10px] font-extrabold btn-press border ${g ? 'bg-cream border-[#D8C5B4] text-cocoa' : 'bg-sage border-[#9BCBAE] text-forest'}`}>{g ? 'Move to Shelter' : 'Move to Garden'}</button>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </Sheet>
  )
}

function TypePicker({ ctx, name, suggested, onPick }: { ctx: Ctx; name: string; suggested: TypeId; onPick: (t: TypeId) => void }) {
  const close = () => ctx.open(null)
  return (
    <Sheet onClose={close} max="max-w-[340px]" center>
      <div className="flex justify-between items-center mb-1">
        <h2 className="font-display font-bold text-lg text-cocoa">What is {name || 'this pal'} like?</h2>
        <Close onClick={close} />
      </div>
      <p className="text-[11px] font-semibold text-warmbrown/80 mb-3">The story doesn't say much about personality yet, so you know best. My guess is <strong>{CATEGORY[suggested].one}</strong>.</p>
      <div className="space-y-2">
        {TYPE_ORDER.map((t) => (
          <button key={t} onClick={() => onPick(t)} className={`w-full text-left px-3.5 py-2.5 rounded-2xl border font-bold text-xs btn-press ${t === suggested ? 'bg-peach border-terracotta text-cocoa' : 'bg-cream border-[#E5D5C5] text-cocoa'}`}>
            {CATEGORY[t].one}<span className="block text-[10px] font-semibold text-warmbrown/70">{CATEGORY[t].tagline}</span>
          </button>
        ))}
      </div>
    </Sheet>
  )
}

export default function Modals({ ctx, modal }: { ctx: Ctx; modal: Modal }) {
  if (!modal) return null
  const pet = 'petId' in modal ? ctx.pets.find((p) => p.id === modal.petId) : undefined
  switch (modal.kind) {
    case 'card': return pet ? <PetCard key={pet.id} ctx={ctx} pet={pet} /> : null
    case 'sponsor': return pet ? <Sponsor key={pet.id} ctx={ctx} pet={pet} /> : null
    case 'meal': return pet ? <Meal key={pet.id} ctx={ctx} pet={pet} /> : null
    case 'thanks': return pet ? <Thanks ctx={ctx} pet={pet} amount={modal.amount} freq={modal.freq} /> : null
    case 'facilities': return <Facilities ctx={ctx} />
    case 'move': return <MoveToShelter ctx={ctx} />
    case 'shelter': return <PalsShelter ctx={ctx} />
    case 'pick': return <TypePicker ctx={ctx} name={modal.name} suggested={modal.suggested} onPick={modal.onPick} />
  }
}
