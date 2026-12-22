import { useState } from 'react'
import type { Ctx } from '../App'
import type { TypeId } from '../pals'
import { CATEGORY, identity, matchFromAnswers, needsMoreLove, QUIZ_QUESTIONS, shortDesc } from '../pocket'
import { PetPhoto } from './Art'

export default function Match({ ctx }: { ctx: Ctx }) {
  const [answers, setAnswers] = useState<TypeId[]>([])
  const [species, setSpecies] = useState<'Either' | 'Dog' | 'Cat'>('Either')
  const done = answers.length === QUIZ_QUESTIONS.length

  if (done) {
    const recs = matchFromAnswers(ctx.pets.filter((p) => !p.custom && (species === 'Either' || p.species === species)), answers).slice(0, 3)
    return (
      <div className="px-3.5 pt-3 space-y-3 animate-fade-up">
        <div>
          <h1 className="font-display font-bold text-lg text-cocoa">Your Pawsome Matches ✨</h1>
          <p className="text-[11px] font-semibold text-warmbrown/75">Three rescued pals who match your cozy energy. Pals who usually wait longest get a little boost, because your support helps them most.</p>
        </div>
        <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Show dogs, cats or both">
          {([['Either', '🐾 Dogs & cats'], ['Dog', '🐶 Dogs'], ['Cat', '🐱 Cats']] as const).map(([v, label]) => (
            <button key={v} onClick={() => setSpecies(v)} aria-pressed={species === v}
              className={`py-1.5 rounded-xl text-[10.5px] font-extrabold border ${species === v ? 'bg-cocoa text-cream border-cocoa' : 'bg-cream text-warmbrown border-[#E5D5C5]'}`}>{label}</button>
          ))}
        </div>
        {recs.map(({ pet, fits }, i) => {
          const saved = ctx.state.saved.includes(pet.id)
          return (
            <div key={pet.id} className="bg-white rounded-[24px] p-3 border border-[#EFE3D6] shadow-cozy">
              <div className="flex justify-between items-center mb-2">
                <span className="px-2.5 py-0.5 rounded-full bg-butter text-cocoa text-[10px] font-extrabold">#{i + 1} Match</span>
                <span className="text-[11px] font-extrabold text-forest">Fits {fits} of your {answers.length} answers</span>
              </div>
              <button className="flex gap-3 items-center mb-2.5 text-left w-full" onClick={() => ctx.open({ kind: 'card', petId: pet.id })}>
                <PetPhoto pet={pet} className="w-16 h-16 shrink-0 rounded-2xl" />
                <div className="min-w-0">
                  <div className="font-display font-bold text-base text-cocoa truncate">{pet.name}</div>
                  <div className="text-[10px] font-bold text-terracotta">{identity(pet)} • {CATEGORY[pet.type].one}</div>
                  <p className="text-[10.5px] font-semibold text-warmbrown/80 mt-0.5 leading-snug line-clamp-2">{shortDesc(pet)}</p>
                  {needsMoreLove(pet) && <p className="text-[10px] font-extrabold mt-0.5" style={{ color: '#9B3D53' }}>♡ Likely to wait longer for a home</p>}
                </div>
              </button>
              <div className="flex gap-2">
                <button onClick={() => ctx.update((s) => ({ ...s, saved: saved ? s.saved.filter((x) => x !== pet.id) : [...s.saved, pet.id] }))}
                  className="px-3.5 py-2 rounded-xl bg-cream border border-[#E5D5C5] text-[11px] font-extrabold text-cocoa btn-press">{saved ? '♥ Saved' : '♡ Save'}</button>
                <button onClick={() => ctx.open({ kind: 'sponsor', petId: pet.id })} className="flex-1 py-2 rounded-xl bg-terracotta text-white font-display font-bold text-xs btn-press truncate px-2">Sponsor {pet.name}</button>
              </div>
            </div>
          )
        })}
      </div>
    )
  }

  const i = answers.length
  const current = QUIZ_QUESTIONS[i]
  return (
    <div className="px-3.5 pt-4 space-y-4 animate-fade-up">
      <div>
        <div className="flex justify-between text-[10.5px] font-extrabold text-warmbrown mb-1">
          <span>Find My Match</span><span>Question {i + 1} / {QUIZ_QUESTIONS.length}</span>
        </div>
        <div className="w-full h-2.5 rounded-full bg-[#EFE3D6] overflow-hidden">
          <div className="h-full rounded-full bg-terracotta transition-all" style={{ width: `${((i + 1) / QUIZ_QUESTIONS.length) * 100}%` }} />
        </div>
      </div>
      <div key={i} className="bg-white rounded-[26px] p-5 border border-[#EFE3D6] shadow-cozy animate-fade-up">
        <div className="text-3xl mb-2 text-center" aria-hidden="true">🐾</div>
        <h2 className="font-display font-bold text-lg text-cocoa text-center mb-4">{current.q}</h2>
        <div className="space-y-2.5">
          {current.opts.map(([label, type]) => (
            <button key={label} onClick={() => setAnswers((a) => [...a, type])}
              className="w-full text-left px-4 py-3 rounded-2xl bg-cream hover:bg-peach border border-[#E5D5C5] font-bold text-xs text-cocoa btn-press">{label}</button>
          ))}
        </div>
      </div>
      <p className="text-[10px] font-semibold text-warmbrown/60 text-center">No sign-up needed. Your answers stay on this device.</p>
    </div>
  )
}
