import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'

function useCountdown(endsAt) {
  const [timeLeft, setTimeLeft] = useState('loading')

  useEffect(() => {
    if (!endsAt) { setTimeLeft(null); return }
    function calc() {
      const diff = Math.max(0, Math.floor((new Date(endsAt) - Date.now()) / 1000))
      if (diff === 0) { setTimeLeft('expired'); return }
      const d = Math.floor(diff / 86400)
      const h = Math.floor((diff % 86400) / 3600)
      const m = Math.floor((diff % 3600) / 60)
      const s = diff % 60
      setTimeLeft({ d, h, m, s })
    }
    calc()
    const id = setInterval(calc, 1000)
    return () => clearInterval(id)
  }, [endsAt])

  return timeLeft
}

function CountdownBlock({ label, value }) {
  return (
    <div className="flex flex-col items-center">
      <span className="bg-white/20 rounded-lg px-2 py-1 text-white font-extrabold text-lg leading-none min-w-[2rem] text-center">
        {String(value).padStart(2, '0')}
      </span>
      <span className="text-white/60 text-[9px] font-bold uppercase mt-0.5">{label}</span>
    </div>
  )
}

export default function PromoBanner() {
  const [promo,   setPromo]   = useState(null)
  const [visible, setVisible] = useState(true)
  const timeLeft = useCountdown(promo?.ends_at)

  useEffect(() => {
    supabase
      .from('promos')
      .select('title, subtitle, code, image, ends_at')
      .eq('active', true)
      .or('ends_at.is.null,ends_at.gt.' + new Date().toISOString())
      .order('created_at', { ascending: false })
      .limit(1)
      .single()
      .then(({ data }) => { if (data) setPromo(data) })
  }, [])

  // Hide when countdown actually expires
  useEffect(() => {
    if (timeLeft === 'expired') setVisible(false)
  }, [timeLeft])

  if (!promo || !visible) return null

  return (
    <div className="max-w-lg mx-auto px-4 pt-4 pb-1">
      <div className="relative overflow-hidden rounded-[20px] shadow-elevated"
        style={{ background: 'linear-gradient(135deg, #1A1A1A 0%, #2C1810 100%)' }}
      >
        {/* Promo image */}
        {promo.image && (
          <div className="relative h-44 w-full">
            <img src={promo.image} alt={promo.title} className="w-full h-full object-cover" />
            <div className="absolute inset-0" style={{ background: 'linear-gradient(to top, rgba(0,0,0,0.60) 0%, transparent 55%)' }} />
          </div>
        )}

        {/* Decorative circles (no image only) */}
        {!promo.image && (
          <>
            <div className="absolute -top-6 -right-6 w-28 h-28 rounded-full opacity-20" style={{ background: 'rgba(255,255,255,0.4)' }} />
            <div className="absolute -bottom-8 -left-4 w-36 h-36 rounded-full opacity-10" style={{ background: 'rgba(255,255,255,0.5)' }} />
          </>
        )}

        {/* Shimmer */}
        <div className="absolute inset-0 pointer-events-none"
          style={{
            background: 'linear-gradient(105deg, transparent 40%, rgba(255,255,255,0.10) 50%, transparent 60%)',
            animation: 'shimmer 3s infinite',
          }}
        />

        <div className="relative px-5 py-4">
          {/* Top row: badge + dismiss */}
          <div className="flex items-center justify-between mb-3">
            <span className="bg-brand-secondary text-brand-dark text-[10px] font-black px-2.5 py-1 rounded-full tracking-wide uppercase">
              Limited Offer
            </span>
            <button
              onClick={() => setVisible(false)}
              className="w-7 h-7 rounded-full bg-white/10 flex items-center justify-center text-white/70 text-xs font-bold active:bg-white/20"
            >
              ✕
            </button>
          </div>

          {/* Title */}
          <p className="text-white font-black text-xl leading-tight mb-1">
            {promo.title}
          </p>

          {/* Subtitle */}
          {promo.subtitle && (
            <p className="text-white/70 text-sm leading-snug mb-3">
              {promo.subtitle}
            </p>
          )}

          {/* Countdown */}
          {timeLeft && timeLeft !== 'loading' && timeLeft !== 'expired' && (
            <div className="flex items-center gap-1.5 mb-3">
              <span className="text-white/50 text-[11px] font-semibold">Ends in</span>
              <span className="text-white font-mono font-bold text-[13px]">
                {timeLeft.d > 0 ? `${timeLeft.d}d ` : ''}
                {String(timeLeft.h).padStart(2,'0')}h {String(timeLeft.m).padStart(2,'0')}m {String(timeLeft.s).padStart(2,'0')}s
              </span>
            </div>
          )}

          {/* Promo code pill */}
          {promo.code && (
            <div className="inline-flex items-center gap-2 bg-white/10 border border-white/20 rounded-full px-4 py-1.5">
              <span className="text-white/60 text-[10px] font-bold uppercase tracking-wider">Code:</span>
              <span className="text-brand-secondary font-black text-sm tracking-widest">{promo.code}</span>
            </div>
          )}
        </div>

        <style>{`
          @keyframes shimmer {
            0%   { transform: translateX(-100%); }
            60%  { transform: translateX(100%); }
            100% { transform: translateX(100%); }
          }
        `}</style>
      </div>
    </div>
  )
}
