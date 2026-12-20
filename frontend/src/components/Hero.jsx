import { Link } from 'react-router';
import { useScrollAnimation } from '../hooks/useScrollAnimation';
import { FONT_SERIF as SERIF } from '../lib/typography';
import heroBg from '/hero-bg-ref.png';
import heroBgDark from '/dark-bg.png';

export default function Hero() {
  const badgeAnim = useScrollAnimation(0.1);
  const headlineAnim = useScrollAnimation(0.1);
  const subtextAnim = useScrollAnimation(0.1);
  const ctaAnim = useScrollAnimation(0.1);
  const cardsAnim = useScrollAnimation(0.1);

  return (
    <section className="pt-24 sm:pt-28 md:pt-32 pb-12 sm:pb-14 md:pb-16 px-4 sm:px-6 md:px-12 relative overflow-hidden">
      {/* Background Image: original in light mode */}
      <div className="absolute inset-0 z-0 dark:hidden">
        <img
          src={heroBg}
          alt=""
          className="w-full h-full object-cover"
        />
      </div>

      {/* Background Image: orange-glow in dark mode, blended into black */}
      <div className="absolute inset-0 z-0 hidden dark:block bg-dark-bg">
        <img
          src={heroBgDark}
          alt=""
          className="w-full h-full object-cover opacity-80"
        />
        {/* Blend overlay: keep center glow, fade edges into pure black */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 75% 70% at 50% 35%, transparent 0%, rgba(10,10,10,0.45) 60%, #0A0A0A 100%)',
          }}
        />
        {/* Bottom fade into the page below the hero */}
        <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-b from-transparent to-dark-bg" />
      </div>

      <div className="max-w-5xl mx-auto relative z-10">
        {/* Badge */}
        <div ref={badgeAnim.ref} className={`flex justify-center mb-6 sm:mb-8 transition-all duration-700 ease-out ${badgeAnim.isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'}`}>
          <div className="inline-flex items-center gap-2 bg-[#E6E6FA] rounded-full px-3 sm:px-4 py-2 shadow-lg shadow-[#E6E6FA]/40">
            <span className="bg-dark text-[#E6E6FA] text-[10px] font-bold px-2 py-0.5 rounded-full">NEW</span>
            <span className="text-xs sm:text-sm text-dark font-medium">AI that qualifies leads while you sleep</span>
          </div>
        </div>

        {/* Headline */}
        <div ref={headlineAnim.ref} className={`text-center mb-6 sm:mb-8 transition-all duration-700 ease-out delay-100 ${headlineAnim.isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'}`}>
          <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-normal text-white tracking-tight leading-[1.1] sm:leading-[1.15]" style={{ fontFamily: SERIF }}>
            One link replaces your <span className="italic text-white">bio</span>, inbox,
            <br className="hidden sm:block" /> and Calendly.
          </h1>
        </div>

        {/* Subtext: short, scannable */}
        <p ref={subtextAnim.ref} className={`text-center text-white/80 text-base sm:text-lg max-w-xl mx-auto mb-8 sm:mb-10 leading-snug px-2 sm:px-0 transition-all duration-700 ease-out delay-200 ${subtextAnim.isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'}`}>
          Share <span className="text-white font-semibold">reachmenow.app/you</span>. Your AI qualifies. You take the calls.
        </p>

        {/* CTA Buttons */}
        <div ref={ctaAnim.ref} className={`flex flex-col sm:flex-row justify-center gap-3 mb-4 px-4 sm:px-0 transition-all duration-700 ease-out delay-300 ${ctaAnim.isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'}`}>
          <a href="#" className="cta-glow bg-terracotta hover:bg-terracotta-light text-white px-6 sm:px-8 py-3.5 rounded-full font-semibold text-sm flex items-center justify-center gap-2">
            <span>Claim your link · Free</span>
          </a>
          <Link to="/find-leads" className="bg-white/20 hover:bg-white/30 backdrop-blur-sm text-white px-6 sm:px-8 py-3.5 rounded-full font-medium text-sm transition-all duration-300 border border-white/20 flex items-center justify-center gap-2">
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10"/>
              <path d="M2 12h20"/>
              <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>
            </svg>
            <span>Find your lead</span>
          </Link>
        </div>

        {/* Stats */}
        <p className="text-center text-white/70 text-xs mb-12 sm:mb-16 px-4">
          No credit card · 60 seconds to set up · 3,200+ creators
        </p>

        {/* Three Feature Cards: one short line each */}
        <div ref={cardsAnim.ref} className={`grid sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5 mt-6 sm:mt-8 transition-all duration-700 ease-out delay-400 ${cardsAnim.isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
          {[
            { n: '01', title: 'One link, one page', detail: 'Bio, links, work, calendar, all at reachmenow.app/you.' },
            { n: '02', title: 'AI screens the chat', detail: 'Asks the right questions. Scores fit in real time.' },
            { n: '03', title: 'Only fits reach you', detail: 'Calendar unlocks for qualified leads. Summary in your inbox.' },
          ].map((c, i) => (
            <div
              key={c.n}
              className={`glass-card bg-black/30 backdrop-blur-sm rounded-2xl p-5 sm:p-6 lg:p-7 border border-white/10 shadow-sm ${
                i === 2 ? 'sm:col-span-2 lg:col-span-1' : ''
              }`}
            >
              <span className="text-white/80 text-2xl sm:text-3xl font-normal italic" style={{ fontFamily: SERIF }}>{c.n}</span>
              <h3 className="text-white font-semibold text-sm sm:text-base mt-2 sm:mt-3 mb-1.5">{c.title}</h3>
              <p className="text-white/65 text-xs sm:text-sm leading-snug">{c.detail}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
