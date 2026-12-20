import { ArrowRight, ArrowUpRight, Check } from 'lucide-react'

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
 * StudioWarm — warm cream bands, magenta-coral accent, project-led
 * layout. Tuned for design studios, branding shops, agencies, and
 * partnerships that lead with case studies. Sections: nav, location
 * tag, big serifed brand identity, partner row, recent projects
 * carousel, engagements grid, testimonial, selected clients strip,
 * stats trio, calendar, footer.
 */
export default function StudioWarm({
  profile,
  displayName,
  avatarUrl,
  bio,
  skills,
  onOpenChat,
}) {
  const T = getTheme('studio-warm')
  const p = profile || {}
  const fname = firstNameOf(displayName)
  const avatar = avatarUrl || PLACEHOLDER_AVATAR
  const role = p.role || p.one_liner || 'Studio'
  const replySLA = p.reply_sla || '24h'
  const location = p.location || 'Remote'
  const offers = defaultOffers(p)
  const slots = buildCalendarSlots(p.booking_slots)
  const portfolio = Array.isArray(p.portfolio_items) ? p.portfolio_items : []
  const clients = p.clients || ['Quiet Labs', 'Tessera', 'Stack', 'Bridge', 'Hollow', 'Cabin']
  const partners = p.partners || (p.team || [
    { initials: 'AM', name: 'Ana' },
    { initials: 'RK', name: 'Ravi' },
    { initials: 'JS', name: 'Jules' },
  ])
  const studioName = p.studio_name || `Studio ${displayName || 'Lumen'}`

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

      {/* ─── Location bar ─── */}
      <section style={{ padding: '20px 24px 8px' }}>
        <div
          style={{
            maxWidth: 1080, margin: '0 auto',
            display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap',
            fontFamily: T.fontMono, fontSize: 12, color: T.sub,
          }}
        >
          <span style={{ color: T.accent, fontWeight: 700, letterSpacing: '0.08em' }}>
            STUDIO
          </span>
          <span>·</span>
          <span>{location}</span>
          <span style={{ flex: 1 }} />
          <span
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 6,
              padding: '4px 10px', borderRadius: 999,
              background: T.accentSoft, color: T.accent,
              fontWeight: 700, fontSize: 11, letterSpacing: '0.06em',
            }}
          >
            <Check size={12} strokeWidth={2.4} /> Verified · {replySLA}
          </span>
        </div>
      </section>

      {/* ─── Hero ─── */}
      <section style={{ padding: '40px 24px 24px' }}>
        <div style={{ maxWidth: 1080, margin: '0 auto' }}>
          <h1
            style={{
              fontFamily: T.fontHead, fontSize: 'clamp(40px, 6vw, 80px)',
              fontWeight: 600, color: T.ink, letterSpacing: '-0.026em',
              lineHeight: 1.02,
            }}
          >
            {studioName}
          </h1>
          {bio && (
            <p
              style={{
                marginTop: 22, fontSize: 16, lineHeight: 1.65, color: T.inkSoft,
                maxWidth: 640,
              }}
            >
              {bio}
            </p>
          )}
          <div
            style={{
              marginTop: 26, display: 'flex', alignItems: 'center', gap: 18,
              flexWrap: 'wrap',
            }}
          >
            <PartnerRow T={T} partners={partners} />
            <p style={{ fontSize: 14, color: T.inkSoft }}>
              {p.partner_caption || 'Three partners. '}
              <span style={{ color: T.accent, fontWeight: 600 }}>
                creative · design · strategy.
              </span>
            </p>
          </div>
        </div>
      </section>

      {/* ─── Recent projects ─── */}
      <section style={{ padding: '48px 24px', background: T.surfaceUp }}>
        <div style={{ maxWidth: 1080, margin: '0 auto' }}>
          <SectionHeader T={T} eyebrow="Recent Projects" heading="Selected 2025" />
          <div
            style={{
              marginTop: 28,
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
              gap: 18,
            }}
          >
            {(portfolio.length ? portfolio : SAMPLE_PROJECTS).slice(0, 3).map((proj, i) => (
              <ProjectTile key={i} T={T} project={proj} index={i + 1} total={Math.min(portfolio.length || 3, 3)} />
            ))}
          </div>
        </div>
      </section>

      {/* ─── Engagements ─── */}
      <section style={{ padding: '64px 24px' }} id="offers">
        <div style={{ maxWidth: 1080, margin: '0 auto' }}>
          <SectionHeader T={T} eyebrow="Engagements" heading="Three Ways In" />
          <div
            style={{
              marginTop: 28,
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
              gap: 16,
            }}
          >
            {offers.map((o, i) => (
              <OfferTile key={i} T={T} offer={o} onOpenChat={onOpenChat} />
            ))}
          </div>
        </div>
      </section>

      {/* ─── Chat invite ─── */}
      <section style={{ padding: '0 24px 40px' }}>
        <div style={{ maxWidth: 720, margin: '0 auto' }}>
          <ChatInvite T={T} onOpen={onOpenChat} firstName={fname} />
        </div>
      </section>

      {/* ─── Testimonial ─── */}
      <Testimonial T={T} testimonial={p.featured_testimonial} />

      {/* ─── Selected clients ─── */}
      <section style={{ padding: '40px 24px', background: T.surface }}>
        <div style={{ maxWidth: 1080, margin: '0 auto' }}>
          <p
            style={{
              fontSize: 10, fontWeight: 700, letterSpacing: '0.22em',
              textTransform: 'uppercase', color: T.sub, textAlign: 'center',
              marginBottom: 22,
            }}
          >
            Selected clients
          </p>
          <div
            style={{
              display: 'flex', flexWrap: 'wrap', justifyContent: 'center',
              gap: 28, rowGap: 16, alignItems: 'center',
            }}
          >
            {clients.map((c, i) => (
              <span
                key={i}
                style={{
                  fontFamily: T.fontHead, fontSize: 18, color: T.inkSoft,
                  letterSpacing: '-0.005em',
                  fontStyle: i % 3 === 0 ? 'italic' : 'normal',
                  fontWeight: 600,
                }}
              >
                {c}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* ─── Stats ─── */}
      <Stats T={T} stats={p.stats || [
        { label: 'Years operating', value: '7' },
        { label: 'Identity systems', value: '42' },
        { label: 'Avg project', value: '6 wk' },
      ]} />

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

const SAMPLE_PROJECTS = [
  { kind: 'Identity', title: 'Bridge', subtitle: 'Six week rebrand for a Series B fintech.' },
  { kind: 'System', title: 'Quiet Labs', subtitle: 'Type, motion, and product surface system.' },
  { kind: 'Naming', title: 'Cabin', subtitle: 'Naming sprint for a stealth AI startup.' },
]

function TopNav({ T, username }) {
  return (
    <header
      style={{
        padding: '14px 24px',
        borderBottom: `1px solid ${T.hairline}`,
        background: T.surface,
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
              width: 30, height: 30, borderRadius: 999,
              background: T.accent, color: '#FFFFFF',
              display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
              fontWeight: 700, fontSize: 14, fontFamily: T.fontHead,
            }}
          >
            R
          </span>
          <span
            style={{
              fontFamily: T.fontHead, fontSize: 18, color: T.ink, fontWeight: 600,
              letterSpacing: '-0.005em',
            }}
          >
            reachmenow{username ? `/${username}` : ''}
          </span>
        </div>
        <span
          style={{
            padding: '6px 12px', borderRadius: 999,
            background: T.accentSoft, color: T.accentDeep,
            fontSize: 11, fontWeight: 700, letterSpacing: '0.06em',
            textTransform: 'uppercase',
          }}
        >
          Taking briefs
        </span>
      </div>
    </header>
  )
}

function PartnerRow({ T, partners }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center' }}>
      {partners.slice(0, 3).map((p, i) => (
        <span
          key={i}
          style={{
            width: 44, height: 44, borderRadius: '50%',
            background: T.surface, color: T.accent,
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
            border: `2px solid ${T.canvas}`,
            fontSize: 13, fontWeight: 700, fontFamily: T.fontMono,
            marginLeft: i === 0 ? 0 : -10,
            boxShadow: `0 4px 12px -4px ${T.accent}33`,
          }}
        >
          {p.initials || initials(p.name)}
        </span>
      ))}
      {partners.length > 0 && (
        <span style={{ marginLeft: 12, fontSize: 13, fontWeight: 600, color: T.ink }}>
          {partners.map((p) => p.name).join(', ')}
        </span>
      )}
    </div>
  )
}

function SectionHeader({ T, eyebrow, heading }) {
  return (
    <div>
      <p
        style={{
          fontSize: 11, fontWeight: 700, letterSpacing: '0.22em',
          textTransform: 'uppercase', color: T.accent,
        }}
      >
        {eyebrow}
      </p>
      <h2
        style={{
          marginTop: 8,
          fontFamily: T.fontHead, fontSize: 'clamp(28px, 3.4vw, 42px)',
          fontWeight: 600, color: T.ink, letterSpacing: '-0.022em',
          lineHeight: 1.08,
        }}
      >
        {heading}
      </h2>
    </div>
  )
}

function ProjectTile({ T, project, index, total }) {
  return (
    <a
      href={project.url || '#'}
      style={{
        display: 'block',
        padding: '24px',
        borderRadius: T.radius,
        background: T.surface,
        border: `1px solid ${T.hairline}`,
        textDecoration: 'none',
        color: T.ink,
        position: 'relative',
        minHeight: 220,
        transition: 'transform 220ms ease, box-shadow 220ms ease',
        boxShadow: `0 18px 36px -22px ${T.accent}30`,
      }}
      onMouseOver={(e) => {
        e.currentTarget.style.transform = 'translateY(-3px)'
        e.currentTarget.style.boxShadow = `0 22px 44px -22px ${T.accent}50`
      }}
      onMouseOut={(e) => {
        e.currentTarget.style.transform = 'translateY(0)'
        e.currentTarget.style.boxShadow = `0 18px 36px -22px ${T.accent}30`
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <span
          style={{
            fontSize: 10, fontWeight: 700, letterSpacing: '0.22em',
            textTransform: 'uppercase', color: T.accent,
          }}
        >
          {project.kind || project.role || 'Project'}
        </span>
        <span
          style={{
            fontFamily: T.fontMono, fontSize: 11, color: T.sub,
          }}
        >
          {String(index).padStart(2, '0')} / {String(total).padStart(2, '0')}
        </span>
      </div>
      <h3
        style={{
          marginTop: 36,
          fontFamily: T.fontHead, fontSize: 28, fontWeight: 600,
          color: T.ink, letterSpacing: '-0.018em', lineHeight: 1.08,
        }}
      >
        {project.title || project.name}
      </h3>
      <p
        style={{
          marginTop: 12, fontSize: 13, color: T.sub, lineHeight: 1.55,
        }}
      >
        {project.subtitle || project.description}
      </p>
      <span
        style={{
          position: 'absolute', bottom: 18, right: 18,
          width: 32, height: 32, borderRadius: '50%',
          background: T.accent, color: '#FFFFFF',
          display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
        }}
      >
        <ArrowUpRight size={14} strokeWidth={2.4} />
      </span>
    </a>
  )
}

function OfferTile({ T, offer, onOpenChat }) {
  const isPriority = offer.type === 'dm'
  return (
    <button
      onClick={onOpenChat}
      className="text-left"
      style={{
        padding: '24px',
        borderRadius: T.radius,
        background: isPriority ? T.surfaceUp : T.surface,
        border: `1px solid ${isPriority ? T.accentRing : T.hairlineHi}`,
        cursor: 'pointer',
        transition: 'transform 220ms ease',
        display: 'flex', flexDirection: 'column', gap: 12, minHeight: 220,
        boxShadow: `0 14px 32px -22px ${T.accent}40`,
      }}
      onMouseOver={(e) => { e.currentTarget.style.transform = 'translateY(-3px)' }}
      onMouseOut={(e) => { e.currentTarget.style.transform = 'translateY(0)' }}
    >
      {isPriority && (
        <span
          style={{
            display: 'inline-block', padding: '4px 10px', borderRadius: 999,
            background: T.accentSoft, color: T.accentDeep,
            fontSize: 10, fontWeight: 700, letterSpacing: '0.16em',
            textTransform: 'uppercase', alignSelf: 'flex-start',
          }}
        >
          Priority
        </span>
      )}
      <h3
        style={{
          fontFamily: T.fontHead, fontSize: 22, fontWeight: 600,
          color: T.ink, letterSpacing: '-0.012em',
        }}
      >
        {offer.title}
      </h3>
      <p style={{ fontSize: 14, color: T.inkSoft, lineHeight: 1.55, flex: 1 }}>
        {offer.subtitle}
      </p>
      <div
        style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          paddingTop: 12, borderTop: `1px solid ${T.hairline}`,
        }}
      >
        <span style={{ fontSize: 14, fontWeight: 700, color: T.accentDeep }}>
          {offer.price}
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 13, fontWeight: 600, color: T.accent }}>
          {offer.cta || 'Open'} <ArrowRight size={13} strokeWidth={2.4} />
        </span>
      </div>
    </button>
  )
}

function Testimonial({ T, testimonial }) {
  const t = testimonial || {
    quote: 'Lumen treated our brand like the long-term asset it is. Six weeks of work, three years of clarity. Worth every cent.',
    author: 'Sam Iyer',
    role: 'Founder, Bridge',
    initials: 'SI',
  }
  return (
    <section style={{ padding: '64px 24px' }}>
      <div
        style={{
          maxWidth: 880, margin: '0 auto',
          padding: '40px 36px',
          borderRadius: T.radius,
          background: T.surface,
          border: `1px solid ${T.hairlineHi}`,
          boxShadow: `0 24px 48px -22px ${T.accent}40`,
          position: 'relative',
        }}
      >
        <span
          aria-hidden
          style={{
            position: 'absolute', top: -28, left: 28,
            fontFamily: T.fontHead, fontSize: 104, lineHeight: 1,
            color: T.accent, opacity: 0.8,
          }}
        >
          “
        </span>
        <p
          style={{
            fontFamily: T.fontHead, fontSize: 24, lineHeight: 1.45, color: T.ink,
            letterSpacing: '-0.01em', marginBottom: 22,
          }}
        >
          {t.quote}
        </p>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span
            style={{
              width: 40, height: 40, borderRadius: '50%',
              background: T.accentSoft, color: T.accentDeep,
              display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 13, fontWeight: 700,
            }}
          >
            {t.initials || initials(t.author)}
          </span>
          <div>
            <p style={{ fontSize: 14, fontWeight: 600, color: T.ink }}>{t.author}</p>
            <p style={{ fontSize: 12, color: T.sub }}>{t.role}</p>
          </div>
        </div>
      </div>
    </section>
  )
}

function Stats({ T, stats }) {
  return (
    <section style={{ padding: '48px 24px', background: T.surfaceUp }}>
      <div
        style={{
          maxWidth: 880, margin: '0 auto',
          display: 'grid', gridTemplateColumns: `repeat(${stats.length}, 1fr)`,
          gap: 24, textAlign: 'center',
        }}
      >
        {stats.map((s, i) => (
          <div key={i}>
            <p
              style={{
                fontFamily: T.fontHead, fontSize: 'clamp(28px, 3.4vw, 42px)',
                fontWeight: 600, color: T.accentDeep, letterSpacing: '-0.022em',
                lineHeight: 1,
              }}
            >
              {s.value}
            </p>
            <p
              style={{
                fontSize: 11, fontWeight: 700, letterSpacing: '0.18em',
                textTransform: 'uppercase', color: T.sub, marginTop: 8,
              }}
            >
              {s.label}
            </p>
          </div>
        ))}
      </div>
    </section>
  )
}

function Calendar7({ T, slots, onOpenChat }) {
  return (
    <div
      style={{
        marginTop: 24,
        padding: '24px 20px',
        borderRadius: T.radius,
        background: T.surface,
        border: `1px solid ${T.hairline}`,
        boxShadow: `0 14px 32px -22px ${T.accent}30`,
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
                padding: '12px 8px',
                borderRadius: 12,
                background: open ? T.accent : T.surfaceUp,
                border: `1px solid ${open ? T.accent : T.hairline}`,
                color: open ? '#FFFFFF' : T.sub,
                textAlign: 'center',
                cursor: open ? 'pointer' : 'default',
              }}
            >
              <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.08em', display: 'block' }}>
                {s.day.toUpperCase()}
              </span>
              <span style={{ fontSize: 18, fontWeight: 700, display: 'block', marginTop: 4 }}>
                {s.date}
              </span>
              <span style={{ fontSize: 10, display: 'block', marginTop: 4 }}>{s.status}</span>
            </button>
          )
        })}
      </div>
      <p
        style={{
          marginTop: 18, fontSize: 13, color: T.sub, textAlign: 'center',
        }}
      >
        Tell us what you’re building.{' '}
        <a onClick={onOpenChat} style={{ color: T.accent, fontWeight: 600, cursor: 'pointer' }}>
          Start the chat
        </a>
        .
      </p>
    </div>
  )
}

function Footer({ T, profile, displayName }) {
  const social = profile.social_links || {}
  return (
    <footer
      style={{
        padding: '48px 24px',
        borderTop: `1px solid ${T.hairline}`,
        background: T.surface,
      }}
    >
      <div
        style={{
          maxWidth: 1080, margin: '0 auto',
          display: 'flex', justifyContent: 'space-between', gap: 22,
          flexWrap: 'wrap', alignItems: 'center',
        }}
      >
        <span
          style={{
            width: 52, height: 52, borderRadius: '50%',
            background: T.accent, color: '#FFFFFF',
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
            fontFamily: T.fontHead, fontSize: 18, fontWeight: 700,
          }}
        >
          {initials(displayName)}
        </span>
        <p
          style={{
            fontFamily: T.fontHead, fontSize: 20, color: T.inkSoft,
            letterSpacing: '-0.012em',
          }}
        >
          Tell us what’s broken.
        </p>
        <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }}>
          {social.linkedin && <FooterLink T={T} label="LinkedIn" href={social.linkedin} />}
          {social.site && <FooterLink T={T} label="Site" href={social.site} />}
          {profile.username && (
            <FooterLink T={T} label={`reachmenow.app/${profile.username}`} href={`/${profile.username}`} />
          )}
        </div>
        <p style={{ fontSize: 12, color: T.subDim }}>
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
        fontSize: 13, color: T.inkSoft, textDecoration: 'none',
        display: 'inline-flex', alignItems: 'center', gap: 6,
      }}
    >
      {label} <ArrowRight size={12} strokeWidth={2.2} />
    </a>
  )
}
