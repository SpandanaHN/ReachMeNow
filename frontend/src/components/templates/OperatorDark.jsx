import { ArrowRight, Check, ChevronRight } from 'lucide-react'

import { getTheme } from './themes'
import {
  PLACEHOLDER_AVATAR,
  initials,
  firstName as firstNameOf,
  buildCalendarSlots,
  defaultOffers,
} from './shared'
import ChatInvite from './ChatInvite'

/**
 * OperatorDark — deep slate canvas, electric lime accent, dashboard
 * register. Tuned for fractional operators, technical founders, and
 * anyone whose value is "I'll take this broken thing and fix it." The
 * layout reads like a status board: nav, active-availability strip,
 * stats grid, capacity widget, engagement tiers, operating principles,
 * portfolio, testimonial, calendar.
 */
export default function OperatorDark({
  profile,
  displayName,
  avatarUrl,
  bio,
  skills,
  onOpenChat,
}) {
  const T = getTheme('operator-dark')
  const p = profile || {}
  const fname = firstNameOf(displayName)
  const avatar = avatarUrl || PLACEHOLDER_AVATAR
  const role = p.role || p.one_liner || 'Fractional Operator'
  const replySLA = p.reply_sla || '24h'
  const location = p.location || 'Remote'
  const offers = defaultOffers(p)
  const slots = buildCalendarSlots(p.booking_slots)
  const portfolio = Array.isArray(p.portfolio_items) ? p.portfolio_items : []
  const principles = p.principles || [
    'No deck on the first call. Just the broken thing.',
    'If the comp band is wrong, every hire after is wrong.',
    'A forecast you cannot defend in one minute is decoration.',
    'Process before product before headcount. Always.',
  ]
  const capacityTotal = p.capacity_total || 5
  const capacityOpen  = p.capacity_open  || 3
  const capacityQuarter = p.capacity_quarter || 'Q2 2026'

  return (
    <div
      style={{
        background: T.canvas,
        color: T.ink,
        fontFamily: T.fontBody,
        minHeight: '100vh',
      }}
    >
      {/* ─── Top nav ─── */}
      <TopNav T={T} username={p.username} />

      {/* ─── Status banner ─── */}
      <StatusBanner T={T} open={capacityOpen} total={capacityTotal} quarter={capacityQuarter} />

      {/* ─── Hero ─── */}
      <section style={{ padding: '40px 24px 24px' }}>
        <div
          style={{
            maxWidth: 1080, margin: '0 auto',
            display: 'flex', gap: 24, alignItems: 'flex-start', flexWrap: 'wrap',
          }}
        >
          <Avatar src={avatar} name={displayName} T={T} size={96} />
          <div style={{ flex: 1, minWidth: 280 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <h1
                style={{
                  fontFamily: T.fontHead, fontSize: 'clamp(28px, 3.6vw, 44px)',
                  fontWeight: 600, color: T.ink, letterSpacing: '-0.022em',
                  lineHeight: 1.05,
                }}
              >
                {displayName || 'Operator'}
              </h1>
              <VerifiedPill T={T} replySLA={replySLA} />
            </div>
            <p style={{ fontSize: 15, color: T.inkSoft, marginTop: 8 }}>
              {role}
            </p>
            <p style={{ fontSize: 13, color: T.sub, marginTop: 4, fontFamily: T.fontMono }}>
              {location}
            </p>
            {bio && (
              <p style={{ fontSize: 14, color: T.inkSoft, lineHeight: 1.6, marginTop: 18, maxWidth: 620 }}>
                {bio}
              </p>
            )}
          </div>
          <div style={{ width: 220 }}>
            <PriceTile T={T} label={`Capacity · ${capacityQuarter}`} value={`${capacityOpen} / ${capacityTotal} open`} />
          </div>
        </div>
      </section>

      {/* ─── Capacity widget ─── */}
      <section style={{ padding: '24px' }}>
        <div style={{ maxWidth: 1080, margin: '0 auto' }}>
          <CapacityWidget T={T} total={capacityTotal} open={capacityOpen} />
        </div>
      </section>

      {/* ─── Stats row ─── */}
      <section style={{ padding: '24px' }}>
        <div
          style={{
            maxWidth: 1080, margin: '0 auto',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
            gap: 12,
          }}
        >
          {(p.stats || [
            { label: 'Q1 reply rate', value: '100%' },
            { label: 'Avg engagement', value: '6.4mo' },
            { label: 'Operator deals', value: '14' },
            { label: 'Portfolio cos', value: '$40M+ ARR' },
            { label: 'Operating years', value: '6' },
            { label: 'Open slots', value: `${capacityOpen} / ${capacityTotal}` },
          ]).map((s, i) => (
            <StatTile key={i} T={T} stat={s} />
          ))}
        </div>
      </section>

      {/* ─── Engagement tiers ─── */}
      <section style={{ padding: '48px 24px' }} id="offers">
        <div style={{ maxWidth: 1080, margin: '0 auto' }}>
          <SectionHeader T={T} eyebrow="Engagement Tiers" heading="Three Ways In" />
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
              gap: 12, marginTop: 24,
            }}
          >
            {offers.map((o, i) => (
              <OfferTile key={i} T={T} offer={o} onOpenChat={onOpenChat} />
            ))}
          </div>
        </div>
      </section>

      {/* ─── Chat invite ─── */}
      <section style={{ padding: '0 24px 32px' }}>
        <div style={{ maxWidth: 720, margin: '0 auto' }}>
          <ChatInvite T={T} onOpen={onOpenChat} firstName={fname} />
        </div>
      </section>

      {/* ─── Operating principles ─── */}
      <section style={{ padding: '48px 24px' }}>
        <div style={{ maxWidth: 1080, margin: '0 auto' }}>
          <SectionHeader T={T} eyebrow="Playbook" heading="Operating principles" />
          <div
            style={{
              marginTop: 28,
              display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
              gap: 12,
            }}
          >
            {principles.map((line, i) => (
              <div
                key={i}
                style={{
                  padding: '20px 22px',
                  borderRadius: T.radius,
                  background: T.surfaceAlt,
                  border: `1px solid ${T.hairline}`,
                }}
              >
                <span
                  style={{
                    fontFamily: T.fontMono, fontSize: 12, color: T.accent,
                    letterSpacing: '0.06em',
                  }}
                >
                  {String(i + 1).padStart(2, '0')}
                </span>
                <p style={{ marginTop: 8, fontSize: 14, color: T.ink, lineHeight: 1.55 }}>
                  {line}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── Active portfolio ─── */}
      {portfolio.length > 0 && (
        <section style={{ padding: '40px 24px' }}>
          <div style={{ maxWidth: 1080, margin: '0 auto' }}>
            <SectionHeader T={T} eyebrow="Active Portfolio" heading="Currently shipping with" />
            <div
              style={{
                marginTop: 24, display: 'flex', flexWrap: 'wrap', gap: 10,
              }}
            >
              {portfolio.slice(0, 12).map((item, i) => (
                <span
                  key={i}
                  style={{
                    padding: '8px 14px',
                    borderRadius: 999,
                    background: T.surfaceAlt,
                    border: `1px solid ${T.hairlineHi}`,
                    color: T.ink,
                    fontSize: 13, fontFamily: T.fontMono,
                  }}
                >
                  {item.title || item.name || item.url}
                </span>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ─── Testimonial ─── */}
      <Testimonial T={T} testimonial={p.featured_testimonial} />

      {/* ─── Calendar ─── */}
      <section style={{ padding: '48px 24px' }} id="booking">
        <div style={{ maxWidth: 720, margin: '0 auto' }}>
          <SectionHeader T={T} eyebrow="Next available" heading="June ’26" />
          <Calendar7 T={T} slots={slots} onOpenChat={onOpenChat} />
        </div>
      </section>

      <Footer T={T} profile={p} displayName={displayName} />

      <ChatInvite T={T} onOpen={onOpenChat} variant="floating" firstName={fname} />
    </div>
  )
}

// ──────────────────────────────────────────────────────────────────────
// Sub-components
// ──────────────────────────────────────────────────────────────────────

function TopNav({ T, username }) {
  return (
    <header
      style={{
        padding: '14px 24px',
        borderBottom: `1px solid ${T.hairline}`,
        background: T.surface,
        position: 'sticky', top: 0, zIndex: 30,
        backdropFilter: 'blur(12px)',
      }}
    >
      <div
        style={{
          maxWidth: 1180, margin: '0 auto',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          gap: 16,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span
            style={{
              width: 28, height: 28, borderRadius: 6,
              background: T.accent, color: '#0D1117',
              display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
              fontWeight: 700, fontSize: 14, fontFamily: T.fontMono,
            }}
          >
            R
          </span>
          <span
            style={{
              fontFamily: T.fontMono, fontSize: 13, color: T.inkSoft,
              letterSpacing: '0.04em',
            }}
          >
            reachmenow{username ? `/${username}` : ''}
          </span>
        </div>
        <span
          style={{
            padding: '6px 12px', borderRadius: 999,
            background: T.accentSoft, color: T.accent,
            fontSize: 11, fontWeight: 700, fontFamily: T.fontMono,
            letterSpacing: '0.06em',
          }}
        >
          Open to work
        </span>
      </div>
    </header>
  )
}

function StatusBanner({ T, open, total, quarter }) {
  return (
    <div
      style={{
        padding: '14px 24px',
        borderBottom: `1px solid ${T.hairline}`,
        background: T.surfaceUp,
      }}
    >
      <div
        style={{
          maxWidth: 1180, margin: '0 auto',
          display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap',
        }}
      >
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <span
            style={{
              width: 8, height: 8, borderRadius: '50%', background: T.accent,
              boxShadow: `0 0 0 4px ${T.accentSoft}`,
            }}
          />
          <span
            style={{
              fontFamily: T.fontMono, fontSize: 11, color: T.accent,
              letterSpacing: '0.12em', textTransform: 'uppercase', fontWeight: 700,
            }}
          >
            STATUS · ACTIVE
          </span>
        </span>
        <span style={{ fontFamily: T.fontMono, fontSize: 12, color: T.inkSoft }}>
          [ {quarter} ]
        </span>
        <span style={{ fontSize: 12, color: T.sub }}>
          <strong style={{ color: T.ink }}>{open}</strong> of <strong style={{ color: T.ink }}>{total}</strong> slots open
        </span>
      </div>
    </div>
  )
}

function Avatar({ src, name, T, size = 96 }) {
  return (
    <div
      style={{
        width: size, height: size, borderRadius: T.radius,
        overflow: 'hidden',
        border: `1px solid ${T.hairlineHi}`,
        boxShadow: `0 0 0 1px ${T.accentRing}, 0 12px 24px -12px rgba(0,0,0,0.6)`,
        background: T.surfaceUp,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        flexShrink: 0,
      }}
    >
      {src
        ? <img src={src} alt={name || ''} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        : (
          <span
            style={{
              fontFamily: T.fontMono, fontSize: size * 0.34, color: T.accent,
              fontWeight: 700,
            }}
          >
            {initials(name)}
          </span>
        )}
    </div>
  )
}

function VerifiedPill({ T, replySLA }) {
  return (
    <span
      style={{
        display: 'inline-flex', alignItems: 'center', gap: 6,
        padding: '4px 10px', borderRadius: 6,
        background: T.accentSoft, color: T.accent,
        fontSize: 10, fontWeight: 700, fontFamily: T.fontMono,
        letterSpacing: '0.08em', textTransform: 'uppercase',
      }}
    >
      <Check size={12} strokeWidth={2.6} /> Verified · {replySLA}
    </span>
  )
}

function PriceTile({ T, label, value }) {
  return (
    <div
      style={{
        padding: '16px 18px',
        borderRadius: T.radius,
        background: T.surfaceAlt,
        border: `1px solid ${T.accentRing}`,
      }}
    >
      <p
        style={{
          fontSize: 10, fontFamily: T.fontMono, color: T.accent, fontWeight: 700,
          letterSpacing: '0.12em', textTransform: 'uppercase',
        }}
      >
        {label}
      </p>
      <p
        style={{
          marginTop: 8, fontSize: 22, fontWeight: 700,
          color: T.ink, letterSpacing: '-0.012em',
        }}
      >
        {value}
      </p>
    </div>
  )
}

function CapacityWidget({ T, total, open }) {
  const filled = Math.max(0, total - open)
  return (
    <div
      style={{
        padding: '20px 22px',
        borderRadius: T.radius,
        background: T.surface,
        border: `1px solid ${T.hairline}`,
        display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap',
      }}
    >
      <p
        style={{
          fontSize: 11, fontFamily: T.fontMono, color: T.sub, fontWeight: 700,
          letterSpacing: '0.12em', textTransform: 'uppercase',
        }}
      >
        Capacity grid
      </p>
      <div style={{ display: 'flex', gap: 6, flex: 1 }}>
        {Array.from({ length: total }).map((_, i) => {
          const isOpen = i >= filled
          return (
            <div
              key={i}
              style={{
                flex: 1, minWidth: 56, height: 36, borderRadius: 6,
                background: isOpen ? T.accentSoft : T.surfaceAlt,
                border: `1px solid ${isOpen ? T.accentRing : T.hairlineHi}`,
                color: isOpen ? T.accent : T.sub,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 10, fontFamily: T.fontMono, fontWeight: 700,
                letterSpacing: '0.08em', textTransform: 'uppercase',
              }}
            >
              {isOpen ? 'Open' : 'Filled'}
            </div>
          )
        })}
      </div>
    </div>
  )
}

function StatTile({ T, stat }) {
  return (
    <div
      style={{
        padding: '16px 18px', borderRadius: T.radius,
        background: T.surface, border: `1px solid ${T.hairline}`,
      }}
    >
      <p
        style={{
          fontSize: 10, fontFamily: T.fontMono, color: T.sub, fontWeight: 700,
          letterSpacing: '0.12em', textTransform: 'uppercase',
        }}
      >
        {stat.label}
      </p>
      <p
        style={{
          marginTop: 8, fontSize: 22, fontWeight: 700,
          color: T.ink, letterSpacing: '-0.012em', fontFamily: T.fontMono,
        }}
      >
        {stat.value}
      </p>
    </div>
  )
}

function SectionHeader({ T, eyebrow, heading }) {
  return (
    <div>
      <p
        style={{
          fontFamily: T.fontMono, fontSize: 11, fontWeight: 700,
          letterSpacing: '0.18em', textTransform: 'uppercase',
          color: T.accent,
        }}
      >
        {eyebrow}
      </p>
      <h2
        style={{
          marginTop: 6,
          fontFamily: T.fontHead, fontSize: 'clamp(24px, 2.6vw, 32px)',
          fontWeight: 600, color: T.ink, letterSpacing: '-0.018em',
          lineHeight: 1.15,
        }}
      >
        {heading}
      </h2>
    </div>
  )
}

function OfferTile({ T, offer, onOpenChat }) {
  const isPriority = offer.type === 'dm'
  return (
    <button
      onClick={onOpenChat}
      className="text-left"
      style={{
        padding: '20px 22px',
        borderRadius: T.radius,
        background: T.surface,
        border: `1px solid ${isPriority ? T.accentRing : T.hairline}`,
        cursor: 'pointer',
        transition: 'transform 200ms ease, border-color 200ms ease',
        display: 'flex', flexDirection: 'column', gap: 10, minHeight: 200,
        boxShadow: isPriority
          ? `0 0 0 1px ${T.accentRing}, 0 16px 32px -16px ${T.accent}40`
          : 'none',
      }}
      onMouseOver={(e) => {
        e.currentTarget.style.transform = 'translateY(-2px)'
        e.currentTarget.style.borderColor = T.accentRing
      }}
      onMouseOut={(e) => {
        e.currentTarget.style.transform = 'translateY(0)'
        e.currentTarget.style.borderColor = isPriority ? T.accentRing : T.hairline
      }}
    >
      {isPriority && (
        <span
          style={{
            display: 'inline-block', padding: '3px 8px', borderRadius: 4,
            background: T.accentSoft, color: T.accent,
            fontSize: 9, fontWeight: 700, fontFamily: T.fontMono,
            letterSpacing: '0.14em', textTransform: 'uppercase',
            alignSelf: 'flex-start',
          }}
        >
          Priority
        </span>
      )}
      <h3
        style={{
          fontFamily: T.fontHead, fontSize: 18, fontWeight: 600, color: T.ink,
          letterSpacing: '-0.01em',
        }}
      >
        {offer.title}
      </h3>
      <p style={{ fontSize: 13, color: T.inkSoft, lineHeight: 1.55, flex: 1 }}>
        {offer.subtitle}
      </p>
      <div
        style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          paddingTop: 12, borderTop: `1px solid ${T.hairline}`,
        }}
      >
        <span style={{ fontFamily: T.fontMono, fontSize: 13, color: T.accent, fontWeight: 700 }}>
          {offer.price}
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12, color: T.inkSoft, fontWeight: 600 }}>
          {offer.cta || 'Open'} <ChevronRight size={13} strokeWidth={2.4} />
        </span>
      </div>
    </button>
  )
}

function Testimonial({ T, testimonial }) {
  const t = testimonial || {
    quote: 'Devon shipped our hiring loop, comp bands, and a working forecast in eight weeks. The fastest meaningful change we ever made.',
    author: 'Ravi Talwar',
    role: 'CEO, Tessera (Series A)',
    initials: 'RT',
  }
  return (
    <section style={{ padding: '48px 24px' }}>
      <div
        style={{
          maxWidth: 880, margin: '0 auto',
          padding: '32px 32px',
          borderRadius: T.radius,
          background: T.surfaceAlt,
          border: `1px solid ${T.accentRing}`,
        }}
      >
        <p
          style={{
            fontFamily: T.fontHead, fontSize: 22, lineHeight: 1.55, color: T.ink,
            letterSpacing: '-0.005em',
          }}
        >
          “{t.quote}”
        </p>
        <div style={{ marginTop: 22, display: 'flex', alignItems: 'center', gap: 12 }}>
          <span
            style={{
              width: 36, height: 36, borderRadius: 6,
              background: T.accentSoft, color: T.accent,
              display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 12, fontWeight: 700, fontFamily: T.fontMono,
            }}
          >
            {t.initials || initials(t.author)}
          </span>
          <div>
            <p style={{ fontSize: 13, fontWeight: 600, color: T.ink }}>{t.author}</p>
            <p style={{ fontSize: 12, color: T.sub }}>{t.role}</p>
          </div>
        </div>
      </div>
    </section>
  )
}

function Calendar7({ T, slots, onOpenChat }) {
  return (
    <div
      style={{
        marginTop: 24,
        padding: '20px 16px',
        borderRadius: T.radius,
        background: T.surface,
        border: `1px solid ${T.hairline}`,
      }}
    >
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 8 }}>
        {slots.map((s, i) => {
          const open = s.status === 'Open'
          return (
            <button
              key={i}
              onClick={open ? onOpenChat : undefined}
              disabled={!open}
              style={{
                padding: '10px 6px',
                borderRadius: 6,
                background: open ? T.accentSoft : T.surfaceUp,
                border: `1px solid ${open ? T.accentRing : T.hairline}`,
                color: open ? T.accent : T.sub,
                textAlign: 'center', fontFamily: T.fontMono,
                cursor: open ? 'pointer' : 'default',
              }}
            >
              <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.08em', display: 'block' }}>
                {s.day.toUpperCase()}
              </span>
              <span style={{ fontSize: 18, fontWeight: 700, display: 'block', marginTop: 4 }}>
                {s.date}
              </span>
              <span style={{ fontSize: 9, display: 'block', marginTop: 4, textTransform: 'uppercase' }}>
                {s.status}
              </span>
            </button>
          )
        })}
      </div>
      <p
        style={{
          marginTop: 16, fontSize: 12, color: T.sub, textAlign: 'center',
          fontFamily: T.fontMono,
        }}
      >
        // open slots unlock via fit-check chat
      </p>
    </div>
  )
}

function Footer({ T, profile, displayName }) {
  const social = profile.social_links || {}
  return (
    <footer
      style={{
        padding: '40px 24px',
        borderTop: `1px solid ${T.hairline}`,
        background: T.surface,
      }}
    >
      <div
        style={{
          maxWidth: 1080, margin: '0 auto',
          display: 'flex', justifyContent: 'space-between', gap: 20,
          flexWrap: 'wrap', alignItems: 'center',
        }}
      >
        <span
          style={{
            width: 44, height: 44, borderRadius: 8,
            background: T.accentSoft, color: T.accent,
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
            fontFamily: T.fontMono, fontSize: 14, fontWeight: 700,
          }}
        >
          {initials(displayName)}
        </span>
        <p
          style={{
            fontFamily: T.fontHead, fontSize: 16, color: T.inkSoft,
            letterSpacing: '-0.005em',
          }}
        >
          Triage fit in 60 seconds.
        </p>
        <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }}>
          {social.x && <FooterLink T={T} label="@x" href={social.x} />}
          {social.linkedin && <FooterLink T={T} label="LinkedIn" href={social.linkedin} />}
          {social.site && <FooterLink T={T} label="Site" href={social.site} />}
          {profile.username && (
            <FooterLink T={T} label={`reachmenow.app/${profile.username}`} href={`/${profile.username}`} />
          )}
        </div>
        <p style={{ fontSize: 11, color: T.subDim, fontFamily: T.fontMono }}>
          © 2026 · Hosted by ReachMeNow
        </p>
      </div>
    </footer>
  )
}

function FooterLink({ T, label, href }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      style={{
        fontSize: 12, color: T.inkSoft, textDecoration: 'none',
        fontFamily: T.fontMono, display: 'inline-flex', alignItems: 'center', gap: 4,
      }}
    >
      {label} <ArrowRight size={11} strokeWidth={2.2} />
    </a>
  )
}
