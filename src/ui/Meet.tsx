import { useState } from 'react'
import type { Ctx } from '../App'
import type { TypeId } from '../pals'
import { CATEGORY, identity, needsMoreLove, shortDesc, TYPE_ORDER } from '../pocket'
import { PetPhoto } from './Art'

export const GOAL = 60

/** Today's featured pal: a Hopeless Romantic who is likely to wait longest, rotating daily. */
function featured(ctx: Ctx) {
  const shy = ctx.pets.filter((p) => p.type === 'shy_soul' && !p.custom).sort((a, b) => b.wait_risk - a.wait_risk)
  const pool = shy.slice(0, Math.max(3, Math.ceil(shy.length / 2)))
  return pool.length ? pool[Math.floor(Date.now() / 864e5) % pool.length] : ctx.pets[0]
}

export default function Meet({ ctx }: { ctx: Ctx }) {
  const [cat, setCat] = useState<TypeId | 'all'>('all')
  const star = featured(ctx)
  const gifts = ctx.state.sponsored.filter((s) => s.petId === star.id)
  const raised = gifts.reduce((n, s) => n + s.amount, 0)
  const pct = Math.min(100, Math.round((raised / GOAL) * 100))
  const shown = cat === 'all' ? ctx.pets : ctx.pets.filter((p) => p.type === cat)

  return (
    <div className="px-3.5 pt-3 space-y-3 animate-fade-up">
      <div className="rounded-[26px] p-3.5 border-2" style={{ background: '#FDF0F2', borderColor: '#9B3D53' }}>
        <div className="flex items-start justify-between gap-2 mb-2.5">
          <div className="text-[10px] font-extrabold tracking-wide leading-tight uppercase" style={{ color: '#6E2235' }}>Today's Hopeless<br />Romantic Pal</div>
          {needsMoreLove(star) && (
            <span className="px-2.5 py-1 rounded-full text-white text-[10px] font-extrabold flex items-center gap-1" style={{ background: '#9B3D53' }}>
              <span aria-hidden="true">♡</span> Needs More Love
            </span>
          )}
        </div>
        <button className="flex items-center gap-3 text-left w-full" onClick={() => ctx.open({ kind: 'card', petId: star.id })}>
          <PetPhoto pet={star} className="w-24 h-24 shrink-0 border-2 border-white shadow-sm rounded-2xl" />
          <div className="min-w-0">
            <h2 className="font-display font-bold text-2xl text-cocoa leading-none">{star.name}</h2>
            <div className="text-[10.5px] font-extrabold mt-1" style={{ color: '#7C2B3F' }}>{identity(star)} • {gifts.length} {gifts.length === 1 ? 'Supporter' : 'Supporters'}</div>
            <p className="text-[10.5px] font-semibold text-warmbrown/85 leading-snug mt-1">{shortDesc(star, 100)}</p>
          </div>
        </button>
        <div className="mt-3">
          <div className="flex items-center justify-between text-[10.5px] font-extrabold mb-1">
            <span className="text-cocoa">Monthly Care Goal</span>
            <span style={{ color: '#9B3D53' }}>RM {raised} / RM {GOAL}</span>
          </div>
          <div className="w-full h-2.5 rounded-full bg-white border border-[#DEC2C9] overflow-hidden">
            <div className="h-full rounded-full transition-all" style={{ width: `${Math.max(4, pct)}%`, background: '#9B3D53' }} />
          </div>
        </div>
        <button onClick={() => ctx.open({ kind: 'sponsor', petId: star.id })} className="w-full mt-3 py-2.5 rounded-full text-white font-display font-bold text-xs flex items-center justify-center gap-1.5 btn-press" style={{ background: '#9B3D53' }}>
          <span aria-hidden="true">♡</span> {gifts.length ? `Support ${star.name} again` : 'Be Their First Supporter'}
        </button>
        <button onClick={() => ctx.open({ kind: 'meal', petId: star.id })} className="w-full mt-2 py-2 rounded-full bg-white border font-display font-bold text-xs flex items-center justify-center gap-1.5 btn-press" style={{ color: '#9B3D53', borderColor: '#DEC2C9' }}>
          <span aria-hidden="true">🍲</span> Give a meal today · RM 3
        </button>
      </div>

      <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
        {(['all', ...TYPE_ORDER] as const).map((t) => (
          <button key={t} onClick={() => setCat(t)}
            className={`shrink-0 px-3 py-1.5 rounded-full text-[10.5px] font-extrabold border transition ${cat === t ? 'bg-cocoa text-cream border-cocoa' : 'bg-white text-warmbrown border-[#E5D5C5]'}`}>
            {t === 'all' ? 'All' : CATEGORY[t].plural}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        {shown.map((p) => (
          <button key={p.id} onClick={() => ctx.open({ kind: 'card', petId: p.id })} className="text-left rounded-[22px] p-2.5 holo-border shadow-cozy btn-press">
            <div className="bg-white/95 rounded-[18px] p-2.5 h-full flex flex-col">
              <div className="text-[8.5px] font-extrabold px-2 py-0.5 rounded-full bg-peach text-terracotta self-start mb-1.5">{CATEGORY[p.type].plural}</div>
              <div className="relative mb-2">
                <PetPhoto pet={p} className="aspect-square" />
                {needsMoreLove(p) && <span className="absolute bottom-1 left-1 text-[8px] font-extrabold px-1.5 py-0.5 rounded-full text-white" style={{ background: '#9B3D53' }}>♡ Needs More Love</span>}
                {p.custom && <span className="absolute top-1 right-1 text-[8px] font-extrabold px-1.5 py-0.5 rounded-full bg-sage text-forest">New</span>}
              </div>
              <div className="font-display font-bold text-sm text-cocoa leading-tight truncate">{p.name}</div>
              <div className="text-[9.5px] font-bold text-terracotta mb-1">{identity(p)}</div>
              <p className="text-[9.5px] font-semibold text-warmbrown/75 leading-snug line-clamp-2">{shortDesc(p)}</p>
            </div>
          </button>
        ))}
      </div>
      <p className="text-[9.5px] font-semibold text-warmbrown/60 text-center px-2 pb-2">{ctx.attribution} Personality types are read by AI from each rescuer's own description.</p>
    </div>
  )
}
