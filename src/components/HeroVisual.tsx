import { useState } from 'react'
import { BrandMark } from './BrandMark'

export function HeroVisual() {
  const [imgOk, setImgOk] = useState(true)
  return (
    <div className="relative aspect-[4/5] w-full overflow-hidden rounded-2xl border border-[var(--color-gold)]/15 bg-gradient-to-br from-[#0e0e0e] via-[#0a0a0a] to-black shadow-[0_30px_80px_-20px_rgba(0,0,0,0.8)] sm:aspect-[5/6]">
      {/* Marble-vein texture fallback (CSS only) */}
      <div
        aria-hidden
        className="absolute inset-0 opacity-60"
        style={{
          backgroundImage:
            'radial-gradient(ellipse at 70% 30%, rgba(216,180,106,0.18), transparent 55%),' +
            'radial-gradient(ellipse at 20% 80%, rgba(216,180,106,0.08), transparent 60%),' +
            'linear-gradient(135deg, transparent 30%, rgba(201,163,90,0.06) 31%, transparent 32%),' +
            'linear-gradient(115deg, transparent 60%, rgba(201,163,90,0.05) 61%, transparent 62%),' +
            'linear-gradient(155deg, transparent 75%, rgba(201,163,90,0.04) 76%, transparent 77%)',
        }}
      />
      {/* Gold edge light */}
      <div
        aria-hidden
        className="absolute inset-y-0 right-0 w-1/3 opacity-50"
        style={{
          background:
            'linear-gradient(270deg, rgba(232,200,122,0.18) 0%, rgba(232,200,122,0.04) 40%, transparent 100%)',
        }}
      />

      {/* Real product photo — slots in when /cellvera-box.jpg exists */}
      {imgOk && (
        <img
          src="./cellvera-box.jpg"
          alt="Cellvéra Retatrutide presentation box with reconstitution liquid and lyophilized peptide vials"
          onError={() => setImgOk(false)}
          className="absolute inset-0 h-full w-full object-cover"
        />
      )}

      {/* Elegant fallback content (only shown when no photo) */}
      {!imgOk && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-6 px-8 text-center">
          <BrandMark size={120} />
          <div
            className="font-display text-3xl leading-tight sm:text-4xl"
            style={{
              background: 'linear-gradient(180deg,#f5e0aa 0%,#c9a35a 100%)',
              WebkitBackgroundClip: 'text',
              backgroundClip: 'text',
              color: 'transparent',
            }}
          >
            Cellvéra<span className="align-super text-[0.4em]">®</span>
          </div>
          <div className="text-[10px] uppercase tracking-[0.4em] text-[var(--color-ivory)]/40">
            Presentation imagery
          </div>
        </div>
      )}

      {/* Bottom inscription overlay (shown over photo too, subtly) */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent p-5 sm:p-7">
        <div className="text-[9px] uppercase tracking-[0.45em] text-[var(--color-gold-bright)]/80">
          Retatrutide · 30 mg
        </div>
        <div className="mt-1 font-display text-xl text-[var(--color-ivory)] sm:text-2xl">
          The Reconstitution Set
        </div>
      </div>
    </div>
  )
}
