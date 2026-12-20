import { useRef } from 'react';
import { useScrollAnimation } from '../hooks/useScrollAnimation';
import { FONT_SERIF as SERIF } from '../lib/typography';

const CHAT = [
  { from: 'ai',      text: "Hey, I'm Arjun's AI. What are you working on?", time: '2:14', ref: 1 },
  { from: 'visitor', text: "Series A SaaS pivoting to mid-market. Need positioning help.", time: '2:15' },
  { from: 'ai',      text: "Sounds like Arjun's wheelhouse. Budget and timeline?", time: '2:15', ref: 2 },
  { from: 'visitor', text: "$5K–$10K, before next month.", time: '2:16' },
];

const CALLOUTS = [
  { n: '01', title: 'Greets in your voice',           desc: 'Trained on your bio, work, and tone. The opener never sounds like a bot.' },
  { n: '02', title: 'Asks the right questions',       desc: 'Surfaces budget, timeline, and project specifics from natural conversation, no forms.' },
  { n: '03', title: 'Scores fit in real time',        desc: 'Four-axis qualification: intent, budget, timeline, technical fit. Updates after each reply.' },
  { n: '04', title: 'Opens calendar only when qualified', desc: 'Cold leads see "thanks, not a fit." Real ones get booking slots, instantly.' },
];

function ChatHeader() {
  return (
    <div className="flex items-center gap-2 pb-2 mb-3 border-b border-white/[0.06]">
      <div className="relative shrink-0">
        <div className="w-7 h-7 rounded-full bg-gradient-to-br from-terracotta to-terracotta-light flex items-center justify-center text-white text-[9px] font-bold shadow shadow-terracotta/30">
          AK
        </div>
        <span className="absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full bg-green-text ring-2 ring-black" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <p className="text-[11px] font-semibold text-text-primary truncate leading-tight">Arjun's AI</p>
          <span className="inline-flex items-center gap-0.5 text-[8px] text-terracotta bg-terracotta/15 border border-terracotta/30 px-1 py-px rounded font-bold tracking-wider">
            AI
          </span>
        </div>
        <p className="text-[9px] text-text-secondary flex items-center gap-1 leading-tight mt-0.5">
          <span className="relative flex h-1 w-1">
            <span className="absolute inline-flex h-full w-full rounded-full bg-green-text opacity-75 animate-ping" />
            <span className="relative inline-flex h-1 w-1 rounded-full bg-green-text" />
          </span>
          Online
        </p>
      </div>
      <span className="text-[8px] tracking-widest uppercase text-text-secondary/70 shrink-0">2:14</span>
    </div>
  );
}

function MiniAvatar() {
  return (
    <div className="w-5 h-5 rounded-full bg-gradient-to-br from-terracotta to-terracotta-light flex items-center justify-center text-white text-[7px] font-bold shrink-0 shadow shadow-terracotta/20">
      AK
    </div>
  );
}

function VisitorAvatar() {
  return (
    <div
      className="w-5 h-5 rounded-full flex items-center justify-center text-white/85 text-[7px] font-semibold shrink-0"
      style={{
        background: 'linear-gradient(135deg, #3A3A3A 0%, #1F1F1F 100%)',
        border: '1px solid rgba(255,255,255,0.08)',
        boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.06)',
      }}
    >
      RM
    </div>
  );
}

function ChatBubble({ msg }) {
  const isAi = msg.from === 'ai';
  return (
    <div className={`flex items-end gap-1.5 ${isAi ? 'justify-start' : 'justify-end'}`}>
      {isAi && <MiniAvatar />}
      <div
        className={`relative max-w-[80%] px-2.5 py-1.5 rounded-xl ${
          isAi
            ? 'text-text-primary rounded-bl-md'
            : 'text-white rounded-br-md shadow-md shadow-black/40'
        }`}
        style={
          isAi
            ? {
                background:
                  'linear-gradient(180deg, rgba(255,255,255,0.07) 0%, rgba(255,255,255,0.04) 100%)',
                boxShadow:
                  'inset 0 1px 0 rgba(255,255,255,0.06)',
                border: '1px solid rgba(255,255,255,0.07)',
              }
            : {
                background: 'linear-gradient(135deg, #2A2A2A 0%, #1A1A1A 100%)',
                border: '1px solid rgba(255,255,255,0.06)',
                boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.04)',
              }
        }
      >
        <p className="text-[9px] leading-relaxed">{msg.text}</p>
        <span className={`block text-[7px] mt-1 tracking-wide ${isAi ? 'text-text-secondary/70' : 'text-white/55'}`}>
          {msg.time} PM
        </span>
        {msg.ref && (
          <span
            className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-terracotta text-white text-[8px] font-bold flex items-center justify-center"
            style={{
              boxShadow: '0 0 0 1.5px #121212, 0 1.5px 4px rgba(0,0,0,0.5)',
            }}
            aria-hidden="true"
          >
            {msg.ref}
          </span>
        )}
      </div>
      {!isAi && <VisitorAvatar />}
    </div>
  );
}

function QualifiedResult() {
  const slots = ['Tue · 2:00 PM', 'Wed · 11:00 AM', 'Thu · 4:30 PM'];
  return (
    <div className="flex items-end gap-1.5 justify-start">
      <MiniAvatar />
      <div className="relative max-w-[85%]">
        <span
          className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-terracotta text-white text-[8px] font-bold flex items-center justify-center z-10"
          style={{ boxShadow: '0 0 0 1.5px #121212, 0 1.5px 4px rgba(0,0,0,0.5)' }}
          aria-hidden="true"
        >
          4
        </span>
        <div
          className="rounded-xl rounded-bl-md overflow-hidden"
          style={{
            background:
              'linear-gradient(180deg, rgba(255,255,255,0.07) 0%, rgba(255,255,255,0.04) 100%)',
            border: '1px solid rgba(255,255,255,0.08)',
            boxShadow:
              'inset 0 1px 0 rgba(255,255,255,0.06), 0 4px 12px rgba(0,0,0,0.25)',
          }}
        >
          <div className="px-2 pt-1.5 pb-1">
            <p className="text-[9px] leading-relaxed text-text-primary">
              Great fit. Calendar unlocked. Pick a slot:
            </p>
          </div>

          {/* Booking slot chips */}
          <div className="px-2 pb-1.5 flex gap-1 flex-wrap">
            {slots.map((s) => (
              <button
                key={s}
                className="text-[8px] font-medium text-text-primary bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] rounded-md px-1.5 py-0.5 transition-colors"
              >
                {s}
              </button>
            ))}
          </div>

          {/* Qualified strip */}
          <div className="border-t border-white/[0.06] px-2 py-1 flex items-center justify-between bg-white/[0.02]">
            <div className="flex items-center gap-1">
              <span className="relative flex w-1 h-1">
                <span className="absolute inline-flex h-full w-full rounded-full bg-green-text opacity-60 animate-ping" />
                <span className="relative inline-flex w-1 h-1 rounded-full bg-green-text" />
              </span>
              <span className="text-[8px] font-semibold text-text-primary tracking-wide">Qualified</span>
            </div>
            <div className="flex items-center gap-1 text-[8px]">
              <span className="font-bold text-text-primary">92<span className="text-text-secondary font-normal">/100</span></span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function HowItWorks() {
  const headerAnim = useScrollAnimation(0.1);
  const bodyAnim = useScrollAnimation(0.1);

  const sectionRef = useRef(null);
  const spotlightRef = useRef(null);
  const handleMouseMove = (e) => {
    const el = sectionRef.current;
    const spot = spotlightRef.current;
    if (!el || !spot) return;
    const rect = el.getBoundingClientRect();
    spot.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    spot.style.setProperty('--my', `${e.clientY - rect.top}px`);
  };
  const showSpot = () => { if (spotlightRef.current) spotlightRef.current.style.opacity = '1'; };
  const hideSpot = () => { if (spotlightRef.current) spotlightRef.current.style.opacity = '0'; };

  return (
    <section
      ref={sectionRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={showSpot}
      onMouseLeave={hideSpot}
      className="relative overflow-hidden py-16 sm:py-24 px-4 sm:px-6 md:px-12 bg-[#FAF8F3] dark:bg-dark-bg"
      id="how-it-works"
    >
      <div
        ref={spotlightRef}
        className="absolute inset-0 pointer-events-none opacity-0 transition-opacity duration-500 ease-out"
        style={{
          background:
            'radial-gradient(circle 220px at var(--mx, 50%) var(--my, 50%), rgba(255, 106, 0, 0.32) 0%, rgba(255, 106, 0, 0.12) 35%, transparent 70%)',
        }}
      />

      <div className="relative max-w-6xl mx-auto">
        {/* ── Header ── */}
        <div
          ref={headerAnim.ref}
          className={`text-center mb-12 sm:mb-16 transition-all duration-700 ease-out ${
            headerAnim.isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'
          }`}
        >
          <p className="text-terracotta text-xs font-bold tracking-widest uppercase mb-3">
            HOW IT WORKS
          </p>
          <h2
            className="text-3xl sm:text-4xl md:text-5xl font-bold text-dark dark:text-text-primary tracking-tight mb-4"
            style={{ fontFamily: SERIF }}
          >
            Your AI does the work.
            <br />
            <span className="text-terracotta">You take the calls.</span>
          </h2>
          <p className="text-gray dark:text-text-secondary text-sm sm:text-base max-w-xl mx-auto">
            Watch a real-style conversation. The numbers point to what's happening behind the scenes.
          </p>
        </div>

        {/* ── Body: compact chat on left, callouts as timeline on right ── */}
        <div
          ref={bodyAnim.ref}
          className={`grid lg:grid-cols-12 gap-5 items-stretch transition-all duration-700 ease-out delay-200 ${
            bodyAnim.isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
          }`}
        >
          {/* ── Chat panel inside a phone mockup ── */}
          <div className="lg:col-span-5 flex justify-center lg:justify-end">
            <div className="relative w-full max-w-[290px]">
              {/* Phone bezel */}
              <div
                className="relative p-2 rounded-[2.25rem] border border-white/[0.08]"
                style={{
                  background:
                    'linear-gradient(145deg, #1F1F1F 0%, #0A0A0A 100%)',
                  boxShadow:
                    '0 30px 60px -20px rgba(0,0,0,0.75), inset 0 1px 0 rgba(255,255,255,0.05)',
                }}
              >
                {/* Dynamic-island style camera/notch */}
                <span
                  aria-hidden="true"
                  className="absolute top-[10px] left-1/2 -translate-x-1/2 w-16 h-[18px] rounded-full bg-black z-20 border border-white/[0.05] flex items-center justify-end pr-2"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-white/15" />
                </span>

                {/* Screen */}
                <div
                  className="relative rounded-[1.75rem] overflow-hidden border border-white/[0.06]"
                  style={{
                    background:
                      'linear-gradient(180deg, rgba(20,20,20,0.95) 0%, rgba(10,10,10,0.95) 100%)',
                  }}
                >
                  {/* Status bar pushes content below the notch */}
                  <div className="h-7" aria-hidden="true" />
              {/* Thin top edge highlight: gives a clean "lit edge" */}
              <div
                aria-hidden="true"
                className="absolute top-0 inset-x-0 h-px pointer-events-none"
                style={{
                  background:
                    'linear-gradient(90deg, transparent, rgba(255,255,255,0.18) 50%, transparent)',
                }}
              />

              {/* Mobile status row: time + signal icons */}
              <div className="flex items-center justify-between px-4 pt-1 pb-2 text-[9px] text-white/55 font-semibold">
                <span>9:41</span>
                <div className="flex items-center gap-1">
                  {/* signal bars */}
                  <span className="flex items-end gap-px h-2.5">
                    <span className="w-0.5 h-1 bg-white/55 rounded-sm" />
                    <span className="w-0.5 h-1.5 bg-white/55 rounded-sm" />
                    <span className="w-0.5 h-2 bg-white/55 rounded-sm" />
                    <span className="w-0.5 h-2.5 bg-white/55 rounded-sm" />
                  </span>
                  {/* battery */}
                  <span className="relative w-4 h-2 border border-white/55 rounded-[2px]">
                    <span className="absolute inset-0.5 bg-white/55 rounded-[1px]" />
                  </span>
                </div>
              </div>

              <div className="px-3 pb-2 pt-1">
                <ChatHeader />
                <div className="space-y-3">
                  {CHAT.map((msg, i) => <ChatBubble key={i} msg={msg} />)}
                  <QualifiedResult />
                </div>
              </div>

              {/* Home indicator */}
              <div className="flex justify-center pb-1.5 pt-1">
                <span className="w-20 h-1 rounded-full bg-white/35" />
              </div>
                </div>
              </div>
            </div>
          </div>

          {/* ── Callouts: vertical journey timeline ── */}
          <div className="lg:col-span-7 relative flex flex-col justify-between py-2">
            {/* The journey line connecting the four steps */}
            <div
              aria-hidden="true"
              className="absolute left-[14px] top-6 bottom-6 w-px pointer-events-none"
              style={{
                background:
                  'linear-gradient(180deg, transparent 0%, rgba(255,107,53,0.45) 8%, rgba(255,107,53,0.45) 92%, transparent 100%)',
              }}
            />

            {CALLOUTS.map((c) => (
              <div
                key={c.n}
                className="group relative flex gap-3.5 items-start z-10"
              >
                <span
                  className="shrink-0 w-7 h-7 rounded-full text-terracotta text-[10px] font-bold flex items-center justify-center transition-colors group-hover:bg-terracotta group-hover:text-white"
                  style={{
                    background: '#0F0E0D',
                    boxShadow:
                      '0 0 0 1px rgba(255,107,53,0.45), 0 0 0 4px rgba(255,107,53,0.08)',
                  }}
                >
                  {c.n}
                </span>
                <div className="min-w-0 pt-0.5">
                  <h3 className="text-[13px] font-semibold text-dark dark:text-text-primary mb-0.5 leading-tight">
                    {c.title}
                  </h3>
                  <p className="text-[11.5px] text-gray dark:text-text-secondary leading-relaxed">
                    {c.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ── Bottom strip ── */}
        <div className="mt-14 sm:mt-16 flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-8 py-6 border-t border-gray-200 dark:border-dark-border">
          <p className="text-gray dark:text-text-secondary text-sm flex items-center gap-2">
            <svg className="w-4 h-4 text-terracotta" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10" />
              <path d="M8 12h8" />
            </svg>
            No more unqualified DMs or wasted coffee chats.
          </p>
          <a
            href="#features"
            className="inline-flex items-center gap-2 text-terracotta font-semibold text-sm hover:gap-3 transition-all border-b-2 border-terracotta/30 hover:border-terracotta pb-0.5"
          >
            See all features
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M5 12h14" />
              <path d="m12 5 7 7-7 7" />
            </svg>
          </a>
        </div>
      </div>
    </section>
  );
}
