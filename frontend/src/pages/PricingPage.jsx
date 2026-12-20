import { Link } from 'react-router'
import { Check, Sparkles, Zap, Clock } from 'lucide-react'

import BrandMark from '../components/BrandMark'
import { FONT_SERIF as SERIF, FONT_SANS as SANS } from '../lib/typography'
import { useScrollAnimation } from '../hooks/useScrollAnimation'
import { useSmoothScroll } from '../hooks/useSmoothScroll'

// Theme-aware palette — every value comes from CSS vars in index.css
// and flips automatically when ThemeContext toggles data-theme="dark".
const C = {
  canvas:    'var(--db-canvas)',
  surface:   'var(--db-surface)',
  surfaceUp: 'var(--db-surface-up)',
  ink:       'var(--db-ink)',
  inkSoft:   'var(--db-ink-soft)',
  sub:       'var(--db-sub)',
  subDim:    'var(--db-sub-dim)',
  hairline:  'var(--db-hairline)',
  hairlineHi:'var(--db-hairline-hi)',
  accent:    'var(--db-accent)',
  accentHi:  'var(--db-accent-hi)',
  accentSoft:'var(--db-accent-soft)',
  good:      'var(--db-good)',
}

const PLANS = [
  {
    name: 'Free',
    icon: Sparkles,
    description: 'For creators just getting started.',
    price: '₹0',
    period: '/ month',
    features: [
      'Your reachmenow.app/you link',
      'AI chat with visitors',
      'Basic lead qualification',
      'Up to 50 chats / month',
      'Email notifications',
    ],
    cta: 'Get started free',
    ctaHref: '/login',
    available: true,
    popular: false,
  },
  {
    name: 'Pro',
    icon: Zap,
    description: 'For professionals who mean business.',
    features: [
      'Everything in Free',
      'All 3 profile templates',
      'Priority DM (set your price)',
      'Custom domain',
      'Calendar integration',
      'Unlimited chats',
      'Remove ReachMeNow branding',
    ],
    available: false,
    popular: true,
  },
]


export default function PricingPage() {
  useSmoothScroll()
  const headerAnim = useScrollAnimation(0.1)
  const plansAnim = useScrollAnimation(0.1)

  return (
    <div
      style={{
        minHeight: '100vh',
        background: C.canvas,
        color: C.ink,
        fontFamily: SANS,
      }}
    >
      {/* ── Nav ── */}
      <nav
        style={{
          position: 'sticky', top: 0, zIndex: 50,
          background: C.canvas,
          borderBottom: `1px solid ${C.hairline}`,
        }}
      >
        <div
          className="max-w-5xl mx-auto px-6"
          style={{ height: 56, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}
        >
          <BrandMark size="sm" />
          <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
            <Link
              to="/"
              style={{ fontSize: 12, color: C.sub, textDecoration: 'none' }}
            >
              Home
            </Link>
            <Link
              to="/login"
              style={{
                fontSize: 12, fontWeight: 600, padding: '8px 16px',
                borderRadius: 999, background: C.accent, color: '#FFFFFF',
                textDecoration: 'none',
              }}
            >
              Get started
            </Link>
          </div>
        </div>
      </nav>

      {/* ── Pricing section ── */}
      <section
        className="max-w-5xl mx-auto px-6"
        style={{ paddingTop: 80, paddingBottom: 80 }}
      >
        {/* Header */}
        <div
          ref={headerAnim.ref}
          className={`text-center transition-all duration-700 ease-out ${
            headerAnim.isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'
          }`}
          style={{ marginBottom: 48 }}
        >
          <span
            style={{
              display: 'inline-flex', alignItems: 'center',
              padding: '6px 14px', borderRadius: 999,
              background: C.accentSoft, color: C.accent,
              fontSize: 11, fontWeight: 700, letterSpacing: '0.18em',
              textTransform: 'uppercase',
              marginBottom: 20,
            }}
          >
            Pricing
          </span>

          <h1
            style={{
              fontFamily: SERIF, fontWeight: 400,
              fontSize: 'clamp(36px, 5vw, 56px)',
              lineHeight: 1.05, letterSpacing: '-0.022em',
              color: C.ink, marginBottom: 16,
            }}
          >
            Start free.{' '}
            <span style={{ fontStyle: 'italic', color: C.accent }}>
              Pro is on the way.
            </span>
          </h1>
          <p
            style={{
              fontSize: 15, lineHeight: 1.6, color: C.sub,
              maxWidth: 520, margin: '0 auto',
            }}
          >
            Get your profile live in minutes. Pro features land soon.
          </p>
        </div>

        {/* Plans */}
        <div
          ref={plansAnim.ref}
          className={`grid md:grid-cols-2 gap-5 max-w-3xl mx-auto transition-all duration-700 ease-out delay-100 ${
            plansAnim.isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
          }`}
        >
          {PLANS.map((plan) => (
            <PlanCard key={plan.name} plan={plan} />
          ))}
        </div>

        {/* Tiny footnote */}
        <p
          style={{
            marginTop: 36, textAlign: 'center',
            fontSize: 12, color: C.subDim,
          }}
        >
          Prices are not final. Early access waitlist opens soon.
        </p>
      </section>
    </div>
  )
}

// ──────────────────────────────────────────────────────────────────────
// PlanCard
// ──────────────────────────────────────────────────────────────────────

function PlanCard({ plan }) {
  const Icon = plan.icon
  const isPopular = plan.popular
  const isAvailable = plan.available
  return (
    <div
      style={{
        position: 'relative',
        padding: '32px 28px',
        borderRadius: 24,
        background: C.surface,
        border: `1px solid ${isPopular ? C.accent : C.hairline}`,
        boxShadow: isPopular
          ? `0 0 0 1px ${C.accent}, 0 24px 48px -24px ${C.accent}40`
          : `0 1px 2px ${C.hairline}, 0 12px 28px -16px rgba(0,0,0,0.12)`,
        display: 'flex', flexDirection: 'column',
      }}
    >
      {/* Badge — "Most popular" on Pro, nothing on Free */}
      {isPopular && (
        <span
          style={{
            position: 'absolute', top: -12, left: '50%', transform: 'translateX(-50%)',
            padding: '4px 12px', borderRadius: 999,
            background: C.accent, color: '#FFFFFF',
            fontSize: 10, fontWeight: 700, letterSpacing: '0.18em',
            textTransform: 'uppercase',
          }}
        >
          Most popular
        </span>
      )}

      {/* Title row */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 18 }}>
        <span
          style={{
            width: 40, height: 40, borderRadius: 10,
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
            background: C.accentSoft, color: C.accent,
          }}
        >
          <Icon size={18} strokeWidth={1.8} />
        </span>
        <div>
          <h3
            style={{
              fontFamily: SERIF, fontSize: 22, fontWeight: 500,
              color: C.ink, letterSpacing: '-0.012em',
            }}
          >
            {plan.name}
          </h3>
          <p style={{ fontSize: 12, color: C.sub, marginTop: 2 }}>
            {plan.description}
          </p>
        </div>
      </div>

      {/* Price block: real number for Free, "Coming soon" for Pro */}
      {isAvailable ? (
        <div
          style={{
            display: 'flex', alignItems: 'baseline', gap: 6,
            marginBottom: 22,
          }}
        >
          <span
            style={{
              fontFamily: SERIF, fontSize: 40, fontWeight: 500,
              color: C.ink, letterSpacing: '-0.018em', lineHeight: 1,
            }}
          >
            {plan.price}
          </span>
          <span style={{ fontSize: 14, color: C.sub }}>{plan.period}</span>
        </div>
      ) : (
        <div
          style={{
            padding: '18px 16px',
            borderRadius: 14,
            background: C.surfaceUp,
            border: `1px dashed ${C.hairlineHi}`,
            marginBottom: 22,
            textAlign: 'center',
          }}
        >
          <p
            style={{
              fontFamily: SERIF, fontStyle: 'italic',
              fontSize: 24, fontWeight: 400, color: C.ink,
              letterSpacing: '-0.01em',
            }}
          >
            Coming soon
          </p>
          <p style={{ fontSize: 11, color: C.subDim, marginTop: 4 }}>
            Pricing locked in shortly
          </p>
        </div>
      )}

      {/* Features */}
      <ul
        style={{
          listStyle: 'none', padding: 0, margin: 0,
          display: 'flex', flexDirection: 'column', gap: 10,
          marginBottom: 24, flex: 1,
        }}
      >
        {plan.features.map((f) => (
          <li
            key={f}
            style={{ display: 'flex', alignItems: 'flex-start', gap: 10, fontSize: 13 }}
          >
            <Check
              size={14} strokeWidth={2.4}
              style={{ marginTop: 2, color: C.good, flexShrink: 0 }}
            />
            <span style={{ color: C.inkSoft, lineHeight: 1.5 }}>{f}</span>
          </li>
        ))}
      </ul>

      {/* CTA: live for Free, disabled for Pro */}
      {isAvailable ? (
        <Link
          to={plan.ctaHref}
          style={{
            padding: '12px 16px',
            borderRadius: 12,
            background: `linear-gradient(135deg, ${C.accent} 0%, ${C.accentHi} 100%)`,
            color: '#FFFFFF',
            fontSize: 13, fontWeight: 600,
            fontFamily: SANS,
            textAlign: 'center', textDecoration: 'none',
            boxShadow: `0 8px 18px -8px ${C.accent}66`,
          }}
        >
          {plan.cta}
        </Link>
      ) : (
        <button
          disabled
          style={{
            padding: '12px 16px',
            borderRadius: 12,
            background: C.surfaceUp,
            color: C.sub,
            border: `1px solid ${C.hairline}`,
            fontSize: 13, fontWeight: 600,
            fontFamily: SANS,
            cursor: 'not-allowed',
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8,
          }}
        >
          <Clock size={13} strokeWidth={2.4} /> Notify me when live
        </button>
      )}
    </div>
  )
}
