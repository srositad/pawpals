import type { Ctx } from '../App'
import { FACILITIES } from '../pocket'
import { PetArt } from './Art'

const SLOTS: [number, number][] = [[14, 58], [32, 66], [52, 56], [72, 65], [86, 54], [22, 48], [44, 46], [64, 47], [80, 74], [38, 76], [12, 74], [58, 76]]

export default function Home({ ctx }: { ctx: Ctx }) {
  const { state, pets, open, go } = ctx
  const byId = new Map(pets.map((p) => [p.id, p]))
  const garden = state.sponsored.filter((s) => s.location === 'garden' && byId.has(s.petId))
  const inShelter = state.sponsored.length - garden.length
  const owned = FACILITIES.filter((f) => state.facilities.includes(f.id))

  if (state.sponsored.length === 0) {
    return (
      <div className="relative w-full animate-fade-up flex flex-col items-center justify-center text-center px-6 overflow-hidden"
        style={{ minHeight: 'calc(100% + 92px)', marginBottom: '-92px', background: 'linear-gradient(180deg, #CFEAFF 0%, #E7F6FF 50%, #C5E8B7 50%, #A8D89A 100%)' }}>
        <div className="absolute top-6 left-6 w-14 h-5 rounded-full bg-white/80 animate-cloud" />
        <div className="absolute top-12 right-8 w-12 h-4 rounded-full bg-white/75 animate-cloud" />
        <div className="absolute top-[41%] left-[10%] text-4xl" aria-hidden="true">🌳</div>
        <div className="absolute top-[39%] right-[10%] text-4xl" aria-hidden="true">🏡</div>
        <div className="absolute bottom-24 left-6 text-2xl" aria-hidden="true">🌼</div>
        <div className="absolute bottom-28 right-8 text-2xl" aria-hidden="true">🌷</div>
        <div className="relative z-10 bg-cream/90 backdrop-blur-sm border-2 border-white rounded-[30px] p-6 shadow-card max-w-[300px] w-full my-16">
          <div className="text-4xl mb-2" aria-hidden="true">🐾</div>
          <h1 className="font-display font-bold text-xl text-cocoa leading-tight">Your little world is waiting for its first pal!</h1>
          <p className="text-xs font-semibold text-warmbrown/85 mt-2 mb-5 leading-relaxed">Sponsor a rescued dog or cat to bring them into your cozy virtual world.</p>
          <button onClick={() => go('meet')} className="w-full py-3 rounded-full bg-terracotta text-white font-display font-bold text-sm shadow-tactile btn-press animate-pulse-glow">
            Meet Your First Pal
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="animate-fade-up">
      <div className="px-3.5 pt-3 space-y-2.5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-display font-bold text-lg text-cocoa leading-tight">My Virtual Pet World</h1>
            <p className="text-[11px] font-semibold text-warmbrown/75">Every sponsored pal lives cozy in your sanctuary.</p>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-sage text-forest text-[10px] font-extrabold">{garden.length} in Garden</span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button onClick={() => open({ kind: 'facilities' })} className="py-2.5 px-2 rounded-2xl bg-butter border border-[#E8D595] text-cocoa font-display font-bold text-[11px] btn-press flex items-center justify-center gap-1">
            <span aria-hidden="true">🛠️</span> Expand Your World
          </button>
          <button onClick={() => open({ kind: 'move' })} className="py-2.5 px-2 rounded-2xl bg-peach border border-[#F0C8B0] text-cocoa font-display font-bold text-[11px] btn-press flex items-center justify-center gap-1">
            <span aria-hidden="true">🏡</span> Move pals to Shelter
          </button>
        </div>

        <div className="relative w-full rounded-[24px] overflow-hidden border-2 border-[#E5D5C5] shadow-card"
          style={{ aspectRatio: '16 / 9', background: 'linear-gradient(180deg, #CFEAFF 0%, #E7F6FF 44%, #C5E8B7 44%, #A8D89A 100%)' }}>
          <div className="absolute top-3 left-5 w-12 h-4 rounded-full bg-white/80 animate-cloud" />
          <div className="absolute top-5 right-8 w-10 h-3.5 rounded-full bg-white/75 animate-cloud" />
          <div className="absolute top-[28%] left-[8%] text-2xl" aria-hidden="true">🌳</div>
          <div className="absolute top-[26%] right-[8%] text-2xl" aria-hidden="true">🏡</div>
          <div className="absolute bottom-2 left-4 text-sm" aria-hidden="true">🌼</div>
          <div className="absolute bottom-3 right-5 text-sm" aria-hidden="true">🌷</div>
          {owned.map((f, i) => (
            <div key={f.id} className="absolute text-lg" style={{ left: `${30 + i * 12}%`, top: '30%' }} title={f.name} aria-hidden="true">{f.icon}</div>
          ))}
          {garden.slice(0, 12).map((s, i) => {
            const p = byId.get(s.petId)!
            const [x, y] = SLOTS[i % SLOTS.length]
            return (
              <button key={i} onClick={() => open({ kind: 'card', petId: p.id })} title={p.name} aria-label={`Open ${p.name}'s card`}
                className="absolute z-10 animate-pet" style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${(i % 5) * 0.3}s` }}>
                <div className="drop-shadow-md"><PetArt pet={p} size={38} /></div>
                <span className="block text-[8px] font-extrabold bg-white/90 text-cocoa px-1.5 rounded-full -mt-1 shadow-sm max-w-[64px] truncate">{p.name}</span>
              </button>
            )
          })}
        </div>
        {garden.length > 12 && <p className="text-[10px] font-semibold text-warmbrown/75 text-center">{garden.length - 12} more pals are napping out of sight. Move some to the shelter to keep the garden cozy.</p>}
      </div>

      <div className="px-3.5 pt-2.5 pb-1">
        <div className="bg-white rounded-[22px] p-3 border border-[#EFE3D6] shadow-cozy">
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="text-[11px] font-extrabold text-cocoa flex items-center gap-1.5">
              <span aria-hidden="true">🌿</span><span>Garden: <strong className="text-forest">{garden.length}</strong></span>
              <span className="text-warmbrown/40">•</span>
              <span aria-hidden="true">🏡</span><span>Shelter: <strong className="text-terracotta">{inShelter}</strong></span>
            </div>
            <button onClick={() => open({ kind: 'shelter' })} className="text-[10px] font-extrabold text-forest underline">Your Pals Shelter</button>
          </div>
          <button onClick={() => open({ kind: 'move' })} className="w-full py-2.5 rounded-2xl bg-peach border border-[#F0C8B0] text-cocoa font-display font-bold text-xs flex items-center justify-center gap-1.5 btn-press">
            <span aria-hidden="true">🏡</span> Move pals to Shelter
          </button>
          <p className="text-[10px] font-semibold text-warmbrown/75 text-center mt-1.5">You can still switch them at 'Your Pals Shelter' to move back to the garden.</p>
        </div>
      </div>
    </div>
  )
}
