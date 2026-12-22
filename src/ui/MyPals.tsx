import type { Ctx } from '../App'
import { CATEGORY } from '../pocket'
import { PetPhoto } from './Art'

export default function MyPals({ ctx }: { ctx: Ctx }) {
  const { state, pets, open } = ctx
  const total = state.sponsored.length
  const contributed = state.sponsored.reduce((n, s) => n + s.amount, 0)
  const inGarden = state.sponsored.filter((s) => s.location === 'garden').length
  const saved = pets.filter((p) => state.saved.includes(p.id))
  const badges = [
    { title: 'First Paw', icon: '🐾', ok: total >= 1 },
    { title: 'Snuggle Champ', icon: '💛', ok: total >= 5 },
    { title: 'Shelter Hero', icon: '🏡', ok: state.facilities.length >= 1 },
    { title: 'Kind Collector', icon: '✨', ok: total >= 10 },
  ]
  const stats: [string, string, string][] = [
    ['Total Sponsored', String(total), 'text-cocoa'],
    ['Contributions', `RM ${contributed}`, 'text-forest'],
    ['In Garden / Shelter', `${inGarden} / ${total - inGarden}`, 'text-cocoa'],
    ['Facilities', String(state.facilities.length), 'text-terracotta'],
  ]

  return (
    <div className="px-3.5 pt-3 space-y-3 animate-fade-up">
      <div className="flex items-center justify-between">
        <h1 className="font-display font-bold text-lg text-cocoa">My Pals</h1>
        <button onClick={() => open({ kind: 'shelter' })} className="px-3 py-1 rounded-full bg-butter border border-[#E8D595] text-[10px] font-extrabold text-cocoa btn-press">Your Pals Shelter</button>
      </div>
      <div className="grid grid-cols-2 gap-2">
        {stats.map(([label, value, color]) => (
          <div key={label} className="bg-white rounded-2xl p-3 border border-[#EFE3D6]">
            <div className="text-[10px] font-bold text-warmbrown/70">{label}</div>
            <div className={`font-display font-bold text-xl ${color}`}>{value}</div>
          </div>
        ))}
      </div>
      <p className="text-[10px] font-semibold text-warmbrown/60">Demo totals on this device only. No real money has moved.</p>
      <div>
        <h2 className="font-display font-bold text-sm text-cocoa mb-2">Achievements</h2>
        <div className="grid grid-cols-2 gap-2">
          {badges.map((b) => (
            <div key={b.title} className={`p-2.5 rounded-2xl border flex items-center gap-2 ${b.ok ? 'bg-sage/60 border-[#9BCBAE]' : 'bg-cream border-[#EFE3D6] opacity-60'}`}>
              <span className="text-xl" aria-hidden="true">{b.icon}</span>
              <span className="text-[11px] font-extrabold text-cocoa">{b.title}{b.ok ? '' : ' (locked)'}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="pb-2">
        <h2 className="font-display font-bold text-sm text-cocoa mb-2">Saved Pets ({saved.length})</h2>
        {saved.length === 0 && <p className="text-[11px] font-semibold text-warmbrown/70">Tap ♡ Save on any pet card to keep them here.</p>}
        <div className="grid grid-cols-2 gap-2">
          {saved.map((p) => (
            <button key={p.id} onClick={() => open({ kind: 'card', petId: p.id })} className="bg-white rounded-2xl p-2.5 border border-[#EFE3D6] text-left btn-press">
              <PetPhoto pet={p} className="aspect-[4/3] mb-1.5" />
              <div className="font-display font-bold text-sm text-cocoa truncate">{p.name}</div>
              <div className="text-[9.5px] font-bold text-terracotta">{CATEGORY[p.type].one}</div>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
