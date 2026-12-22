// Celine's cartoon pet art, used for pals living in the virtual world.
import type { Pet } from '../pals'
import { artColor, CATEGORY } from '../pocket'

export function PetArt({ pet, size = 64 }: { pet: Pet; size?: number }) {
  const c = artColor(pet)
  const a = CATEGORY[pet.type].accent
  if (pet.species === 'Cat') {
    return (
      <svg viewBox="0 0 80 80" width={size} height={size} className="mx-auto" aria-hidden="true">
        <path d="M18 32 L16 14 L32 24 Z" fill={c} stroke="#3D2E25" strokeWidth="3" strokeLinejoin="round" />
        <path d="M62 32 L64 14 L48 24 Z" fill={c} stroke="#3D2E25" strokeWidth="3" strokeLinejoin="round" />
        <ellipse cx="40" cy="56" rx="20" ry="16" fill={c} stroke="#3D2E25" strokeWidth="3" />
        <ellipse cx="40" cy="36" rx="22" ry="18" fill={c} stroke="#3D2E25" strokeWidth="3" />
        <circle cx="32" cy="35" r="3" fill="#3D2E25" /><circle cx="48" cy="35" r="3" fill="#3D2E25" />
        <circle cx="31" cy="34" r="1" fill="#fff" /><circle cx="47" cy="34" r="1" fill="#fff" />
        <ellipse cx="40" cy="40" rx="2.5" ry="1.8" fill="#E07A5F" />
        <path d="M36 44 Q40 47 44 44" fill="none" stroke="#3D2E25" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M24 52 Q40 58 56 52" fill="none" stroke={a} strokeWidth="5" strokeLinecap="round" />
      </svg>
    )
  }
  return (
    <svg viewBox="0 0 80 80" width={size} height={size} className="mx-auto" aria-hidden="true">
      <ellipse cx="18" cy="38" rx="9" ry="15" transform="rotate(18 18 38)" fill={c} stroke="#3D2E25" strokeWidth="3" />
      <ellipse cx="62" cy="38" rx="9" ry="15" transform="rotate(-18 62 38)" fill={c} stroke="#3D2E25" strokeWidth="3" />
      <ellipse cx="40" cy="56" rx="19" ry="15" fill={c} stroke="#3D2E25" strokeWidth="3" />
      <ellipse cx="40" cy="36" rx="21" ry="18" fill={c} stroke="#3D2E25" strokeWidth="3" />
      <ellipse cx="40" cy="42" rx="11" ry="8" fill="#FFF9F2" />
      <circle cx="32" cy="34" r="3" fill="#3D2E25" /><circle cx="48" cy="34" r="3" fill="#3D2E25" />
      <circle cx="31" cy="33" r="1" fill="#fff" /><circle cx="47" cy="33" r="1" fill="#fff" />
      <ellipse cx="40" cy="40" rx="3.2" ry="2.2" fill="#3D2E25" />
      <path d="M35 45 Q40 49 45 45" fill="none" stroke="#3D2E25" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M28 52 Q40 57 52 52" fill="none" stroke={a} strokeWidth="5" strokeLinecap="round" />
    </svg>
  )
}

/** The real rescue photo in a soft card panel. */
export function PetPhoto({ pet, className = '' }: { pet: Pet; className?: string }) {
  return (
    <div className={`rounded-xl overflow-hidden ${className}`} style={{ background: CATEGORY[pet.type].cardBg }}>
      <img src={pet.photo} alt={`Photo of ${pet.name}`} className="w-full h-full object-cover" loading="lazy" />
    </div>
  )
}

export function PawLogo() {
  return (
    <svg viewBox="0 0 24 24" className="w-5 h-5" fill="currentColor" aria-hidden="true">
      <circle cx="7.5" cy="9" r="2.1" /><circle cx="12" cy="6.8" r="2.2" /><circle cx="16.5" cy="9" r="2.1" />
      <path d="M12 11.2c-3.1 0-5.4 2.2-5.4 4.8 0 1.8 1.4 3 3.1 3 1 0 1.6-.4 2.3-.4s1.3.4 2.3.4c1.7 0 3.1-1.2 3.1-3 0-2.6-2.3-4.8-5.4-4.8z" />
    </svg>
  )
}

export function AlbumIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 10h18M8 5v5M16 14h2" />
    </svg>
  )
}
