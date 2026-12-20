import { Check, Quote, Shield, Zap } from 'lucide-react'
import { useScrollAnimation } from '../hooks/useScrollAnimation'
import { FONT_SERIF as SERIF } from '../lib/typography'

const BULLETS = [
  'Filters out spam, pitches, and "quick questions"',
  'You set the price: ₹500 to ₹50,000',
  '24-hour SLA, auto-refund if missed',
]

const STATS = [
  { value: '94%', label: 'Reply rate' },
  { value: '₹2,500', label: 'Avg. price' },
  { value: '23h', label: 'Avg. SLA' },
]

export default function PriorityDM() {
  const leftAnim = useScrollAnimation(0.1)
  const rightAnim = useScrollAnimation(0.1)

  return (
    <section
      id="priority-dm"
      className="relative isolate py-16 sm:py-20 md:py-28 px-4 sm:px-6 md:px-12 overflow-hidden"
    >
      {/* ─── Section background slot ───
          Drop an <img> / radial gradient / video here.
          Examples:
            <img src="/your-bg.png" className="w-full h-full object-cover" />
            style={{ background: 'radial-gradient(...)' }}
      */}
      <div className="absolute inset-0 -z-10 pointer-events-none" aria-hidden="true">
        <img
          src="/priority-dm-bg.png"
          alt=""
          className="w-full h-full object-cover"
          loading="lazy"
        />
        {/* Soft wash so the card stays readable in both themes */}
        <div className="absolute inset-0 bg-[#FAF8F3]/90 dark:bg-dark-bg/90" />
      </div>

      <div className="max-w-5xl mx-auto relative">
        {/* Outer card: same glass style as the Hero feature cards */}
        <div className="glass-card relative overflow-hidden">
            <div className="grid md:grid-cols-2 gap-6 sm:gap-10 p-5 sm:p-8 md:p-12">

              {/* ── Left ── */}
              <div
                ref={leftAnim.ref}
                className={`flex flex-col transition-all duration-700 ease-out ${
                  leftAnim.isVisible
                    ? 'opacity-100 translate-x-0 scale-100'
                    : 'opacity-0 -translate-x-8 scale-95'
                }`}
              >
                <div className="inline-flex items-center gap-1.5 self-start bg-terracotta/10 text-terracotta text-[10px] font-semibold tracking-widest uppercase px-2.5 py-1 rounded-full mb-4">
                  <Zap size={10} className="fill-terracotta" />
                  Priority DM
                </div>

                <h2
                  className="text-2xl sm:text-3xl md:text-4xl font-normal text-dark dark:text-text-primary tracking-tight mb-4 leading-[1.15]"
                  style={{ fontFamily: SERIF }}
                >
                  Charge for your <span className="italic text-terracotta">attention</span>.
                </h2>

                <p className="text-gray dark:text-text-secondary text-sm leading-snug mb-6">
                  Price your inbox. Paid upfront. Auto-refund if you miss the 24-hour SLA.
                </p>

                <ul className="space-y-3 mb-7">
                  {BULLETS.map((b) => (
                    <li
                      key={b}
                      className="flex items-start gap-3 text-sm text-dark/80 dark:text-text-secondary hover:text-dark dark:hover:text-text-primary transition-colors group"
                    >
                      <span className="mt-0.5 shrink-0 w-4 h-4 rounded-full bg-terracotta/10 flex items-center justify-center group-hover:bg-terracotta/20 transition-colors">
                        <Check size={10} className="text-terracotta" strokeWidth={3} />
                      </span>
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>

                {/* Stat strip */}
                <div className="mt-auto grid grid-cols-3 gap-3 pt-5 border-t border-dark/5 dark:border-dark-border">
                  {STATS.map((s) => (
                    <div key={s.label}>
                      <p className="text-base sm:text-lg font-semibold text-dark dark:text-text-primary leading-none">{s.value}</p>
                      <p className="text-[10px] text-gray dark:text-text-muted uppercase tracking-wider mt-1.5">{s.label}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* ── Right: DM preview ── */}
              <div
                ref={rightAnim.ref}
                className={`relative transition-all duration-700 ease-out delay-200 ${
                  rightAnim.isVisible
                    ? 'opacity-100 translate-x-0 scale-100'
                    : 'opacity-0 translate-x-8 scale-95'
                }`}
              >
                {/* Soft glow behind card */}
                <div className="absolute -inset-3 bg-terracotta/10 blur-2xl rounded-3xl pointer-events-none" />

                <div className="relative bg-dark rounded-2xl p-5 sm:p-6 border border-white/10 shadow-2xl shadow-dark/20">
                  {/* Header */}
                  <div className="flex items-start justify-between mb-4 gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="relative shrink-0">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue to-blue/60 flex items-center justify-center text-white text-sm font-semibold shadow-lg">
                          RM
                        </div>
                        {/* Verified ring */}
                        <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-green-text border-2 border-dark flex items-center justify-center">
                          <Shield size={7} className="text-white" strokeWidth={3} />
                        </span>
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className="text-white text-sm font-medium truncate">Rohan Mehta</p>
                          <span className="relative flex h-1.5 w-1.5 shrink-0">
                            <span className="absolute inline-flex h-full w-full rounded-full bg-green-text opacity-75 animate-ping" />
                            <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-green-text" />
                          </span>
                        </div>
                        <p className="text-white/50 text-xs truncate">Founder, Lumen AI · just now</p>
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1 bg-terracotta/20 text-terracotta text-[10px] font-bold tracking-wider px-2 py-1 rounded-md shrink-0 border border-terracotta/30">
                      <Zap size={9} className="fill-terracotta" />
                      PRIORITY
                    </span>
                  </div>

                  {/* Message bubble */}
                  <div className="relative bg-white/[0.04] rounded-xl p-4 mb-5 border border-white/5">
                    <Quote
                      size={14}
                      className="absolute -top-1.5 left-3 text-terracotta/70 fill-terracotta/70 rotate-180"
                    />
                    <p className="text-white/85 text-sm leading-relaxed">
                      Hey Arjun, pre-Series-A, pivoting from pro-sumer to mid-market.
                      Would love 30 mins on positioning before our board meeting. Time-sensitive.
                    </p>
                  </div>

                  {/* Price + actions */}
                  <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                    <div>
                      <p className="text-white text-2xl font-light leading-none">₹2,500</p>
                      <div className="mt-2 inline-flex items-center gap-1.5 bg-white/[0.06] text-white/60 text-[10px] px-2 py-0.5 rounded-full border border-white/10">
                        <span className="w-1 h-1 rounded-full bg-terracotta" />
                        Auto-refund in 23h 42m
                      </div>
                    </div>
                    <div className="flex gap-2 w-full sm:w-auto">
                      <button className="flex-1 sm:flex-none px-4 py-2 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-white/70 hover:text-white text-xs font-medium transition-colors border border-white/10">
                        Decline
                      </button>
                      <button className="flex-1 sm:flex-none px-4 py-2 rounded-lg bg-terracotta hover:bg-terracotta-light text-white text-xs font-semibold transition-all hover:-translate-y-0.5 shadow-lg shadow-terracotta/30">
                        Reply now
                      </button>
                    </div>
                  </div>
                </div>
              </div>

            </div>
          </div>
      </div>
    </section>
  )
}
