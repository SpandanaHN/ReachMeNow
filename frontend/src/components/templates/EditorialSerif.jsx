import { ArrowRight, Check, ExternalLink } from 'lucide-react'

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
 * EditorialSerif — paper-stock cream canvas, serif headlines, terracotta
 * accent. Best for advisors, executive coaches, and writers whose value
 * comes from clarity of thought. Layout follows the long-form
 * magazine/journal pattern: masthead, hero quote, drop-cap intro,
 * featured testimonial, "Three Ways In" offers, essay list, stats,
 * availability calendar, and a featured-in strip.
 */
export default function EditorialSerif({
  profile,
  displayName,
  avatarUrl,
  bio,
  skills,
  onOpenChat,
}) {
  const T = getTheme('editorial-serif')
  const p = profile || {}
  const fname = firstNameOf(displayName)
  const avatar = avatarUrl || PLACEHOLDER_AVATAR
  const role = p.role || p.one_liner || 'Practitioner'
  const replySLA = p.reply_sla || '48h'
  const location = p.location || 'Remote'
  const tagline = p.tagline || `${fname || 'A'} answers questions you’ve been avoiding.`
  const offers = defaultOffers(p)
  const slots = buildCalendarSlots(p.booking_slots)
  const work = Array.isArray(p.work_items) ? p.work_items : []
  const portfolio = Array.isArray(p.portfolio_items) ? p.portfolio_items : []
  const featuredIn = p.featured_in || ['First Round', 'Reforge', 'Lenny’s', 'Y Combinator', 'The Information']

  return (
    <div
      style={{
        background: T.canvas,
        color: T.ink,
        fontFamily: T.fontBody,
        minHeight: '100vh',
      }}
    >
      {/* ─── Masthead ─── */}
      <Masthead T={T} username={p.username} location={location} />

      {/* ─── Hero quote ─── */}
      <section style={{ padding: '64px 24px 28px' }}>
        <div style={{ maxWidth: 880, margin: '0 auto', textAlign: 'center' }}>
          <p
            style={{
              fontFamily: T.fontBody, fontSize: 11, fontWeight: 700,
              letterSpacing: '0.22em', textTransform: 'uppercase',
              color: T.accent, marginBottom: 24,
            }}
          >
            № 47 · Practitioner Series
          </p>
          <h1
            style={{
              fontFamily: T.fontHead,
              fontWeight: 400,
              fontSize: 'clamp(34px, 4.8vw, 64px)',
              lineHeight: 1.06,
              letterSpacing: '-0.02em',
              color: T.ink,
              marginBottom: 28,
            }}
          >
            {tagline}
          </h1>
          <p
            style={{
              fontSize: 15,
              lineHeight: 1.7,
              color: T.inkSoft,
              maxWidth: 580,
              margin: '0 auto',
            }}
          >
            {p.bio_intro || 'A quiet practice for founders between Series A and B — the season when scale meets self-doubt.'}
          </p>
        </div>
      </section>

      {/* ─── Identity strip (avatar + name + verified pill) ─── */}
      <section style={{ padding: '12px 24px 40px' }}>
        <div
          style={{
            maxWidth: 880, margin: '0 auto',
            display: 'flex', alignItems: 'center', gap: 18,
            flexWrap: 'wrap', justifyContent: 'center',
          }}
        >
          <Avatar src={avatar} name={displayName} T={T} size={56} />
          <div style={{ textAlign: 'left' }}>
            <p
              style={{
                fontFamily: T.fontHead, fontSize: 22, fontWeight: 400,
                color: T.ink, letterSpacing: '-0.01em',
              }}
            >
              By {displayName || 'Practitioner'}
            </p>
            <p style={{ fontSize: 13, color: T.sub, marginTop: 2 }}>
              {role}
            </p>
          </div>
          <span
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 6,
              padding: '6px 12px', borderRadius: 999,
              background: T.accentSoft, color: T.accent,
              fontSize: 11, fontWeight: 600, letterSpacing: '0.04em',
            }}
          >
            <Check size={13} strokeWidth={2.4} /> Verified · {replySLA}
          </span>
        </div>
      </section>

      {/* ─── Drop-cap intro paragraph ─── */}
      {bio && (
        <section style={{ padding: '32px 24px' }}>
          <div
            style={{
              maxWidth: 680, margin: '0 auto',
              borderTop: `1px solid ${T.hairline}`,
              borderBottom: `1px solid ${T.hairline}`,
              padding: '40px 0',
            }}
          >
            <p
              style={{
                fontFamily: T.fontHead,
                fontSize: 18, lineHeight: 1.75, color: T.ink,
                textAlign: 'left',
              }}
            >
              <span
                style={{
                  float: 'left',
                  fontFamily: T.fontHead,
                  fontSize: 64,
                  lineHeight: 0.85,
                  paddingTop: 6,
                  paddingRight: 12,
                  color: T.accent,
                  fontWeight: 400,
                }}
              >
                {bio.trim().charAt(0).toUpperCase() || 'M'}
              </span>
              {bio.trim().slice(1)}
            </p>
          </div>
        </section>
      )}

      {/* ─── Featured testimonial ─── */}
      <FeaturedTestimonial T={T} testimonial={p.featured_testimonial} />

      {/* ─── Three Ways In ─── */}
      <section style={{ padding: '64px 24px' }} id="offers">
        <div style={{ maxWidth: 980, margin: '0 auto' }}>
          <SectionHeader T={T} eyebrow="The Practice" heading="Three Ways In" />
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
              gap: 16,
              marginTop: 32,
            }}
          >
            {offers.map((o, i) => (
              <OfferCard key={i} T={T} offer={o} onOpenChat={onOpenChat} />
            ))}
          </div>
        </div>
      </section>

      {/* ─── Chat invite ─── */}
      <section style={{ padding: '0 24px 48px' }}>
        <div style={{ maxWidth: 680, margin: '0 auto' }}>
          <ChatInvite T={T} onOpen={onOpenChat} firstName={fname} />
        </div>
      </section>

      {/* ─── From the desk (work/essays) ─── */}
      {(work.length > 0 || portfolio.length > 0) && (
        <section style={{ padding: '64px 24px', background: T.surfaceUp }}>
          <div style={{ maxWidth: 880, margin: '0 auto' }}>
            <SectionHeader T={T} eyebrow="From the desk" heading="Recent writing" />
            <ul style={{ listStyle: 'none', padding: 0, marginTop: 32 }}>
              {(work.length ? work : portfolio).slice(0, 5).map((item, i) => (
                <li
                  key={i}
                  style={{
                    display: 'flex', alignItems: 'baseline', gap: 24,
                    padding: '20px 0',
                    borderBottom: `1px solid ${T.hairline}`,
                  }}
                >
                  <span
                    style={{
                      fontFamily: T.fontMono, fontSize: 12, color: T.accent,
                      minWidth: 28, letterSpacing: '0.04em',
                    }}
                  >
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <div style={{ flex: 1 }}>
                    <h4
                      style={{
                        fontFamily: T.fontHead, fontSize: 20, fontWeight: 400,
                        color: T.ink, letterSpacing: '-0.012em',
                        marginBottom: 4,
                      }}
                    >
                      {item.title || item.name || `Essay ${i + 1}`}
                    </h4>
                    <p style={{ fontSize: 13, color: T.sub }}>
                      {item.subtitle || item.description || item.role || 'Essay'}
                    </p>
                  </div>
                  {item.url && (
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noreferrer"
                      style={{ color: T.accent }}
                    >
                      <ExternalLink size={16} strokeWidth={1.8} />
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* ─── Stats trio ─── */}
      <Stats T={T} stats={p.stats || [
        { label: 'Founders coached', value: p.stat_value_1 || '184' },
        { label: 'Reply time', value: replySLA },
        { label: 'Operating years', value: p.stat_value_2 || '12' },
      ]} />

      {/* ─── Calendar ─── */}
      <section style={{ padding: '48px 24px' }} id="booking">
        <div style={{ maxWidth: 680, margin: '0 auto' }}>
          <SectionHeader T={T} eyebrow="Next available" heading="June ’26" />
          <Calendar7 T={T} slots={slots} onOpenChat={onOpenChat} />
        </div>
      </section>

      {/* ─── Featured In ─── */}
      <section
        style={{
          padding: '40px 24px',
          borderTop: `1px solid ${T.hairline}`,
          background: T.surface,
        }}
      >
        <div
          style={{
            maxWidth: 980, margin: '0 auto',
            display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 18,
          }}
        >
          <p
            style={{
              fontSize: 10, fontWeight: 700, letterSpacing: '0.22em',
              textTransform: 'uppercase', color: T.subDim,
            }}
          >
            Featured in
          </p>
          <div
            style={{
              display: 'flex', flexWrap: 'wrap', justifyContent: 'center',
              gap: 32, alignItems: 'center',
            }}
          >
            {featuredIn.map((name, i) => (
              <span
                key={i}
                style={{
                  fontFamily: T.fontHead, fontSize: 18, color: T.inkSoft,
                  fontStyle: i % 2 === 0 ? 'italic' : 'normal',
                  letterSpacing: '-0.005em',
                }}
              >
                {name}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* ─── Footer ─── */}
      <Footer T={T} profile={p} displayName={displayName} />

      {/* Floating chat bubble */}
      <ChatInvite T={T} onOpen={onOpenChat} variant="floating" firstName={fname} />
    </div>
  )
}

// ──────────────────────────────────────────────────────────────────────
// Sub-components
// ──────────────────────────────────────────────────────────────────────

function Masthead({ T, username, location }) {
  return (
    <header
      style={{
        padding: '18px 24px',
        borderBottom: `1px solid ${T.hairline}`,
        background: T.surface,
      }}
    >
      <div
        style={{
          maxWidth: 1080, margin: '0 auto',
          display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16,
          flexWrap: 'wrap',
        }}
      >
        <span
          style={{
            fontFamily: T.fontHead, fontSize: 22, fontWeight: 400,
            color: T.ink, letterSpacing: '-0.015em', fontStyle: 'italic',
          }}
        >
          The Practice
        </span>
        <span
          style={{
            fontSize: 11, fontFamily: T.fontMono, color: T.sub,
            letterSpacing: '0.08em', textTransform: 'uppercase',
          }}
        >
          № 47 · Volume IX · {location}
        </span>
        {username && (
          <span style={{ fontSize: 12, color: T.sub, fontFamily: T.fontMono }}>
            reachmenow.app/{username}
          </span>
        )}
      </div>
    </header>
  )
}

function Avatar({ src, name, T, size = 48 }) {
  return (
    <div
      style={{
        width: size, height: size, borderRadius: '50%',
        overflow: 'hidden',
        border: `1px solid ${T.hairlineHi}`,
        boxShadow: `0 8px 18px -8px ${T.accent}33`,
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
              fontFamily: T.fontHead, fontSize: size * 0.36, color: T.accent,
              fontWeight: 400,
            }}
          >
            {initials(name)}
          </span>
        )}
    </div>
  )
}

function SectionHeader({ T, eyebrow, heading }) {
  return (
    <div style={{ textAlign: 'center' }}>
      <p
        style={{
          fontFamily: T.fontBody, fontSize: 11, fontWeight: 700,
          letterSpacing: '0.22em', textTransform: 'uppercase',
          color: T.accent, marginBottom: 10,
        }}
      >
        {eyebrow}
      </p>
      <h2
        style={{
          fontFamily: T.fontHead, fontSize: 'clamp(28px, 3.4vw, 40px)',
          fontWeight: 400, color: T.ink, letterSpacing: '-0.015em',
          lineHeight: 1.1,
        }}
      >
        {heading}
      </h2>
    </div>
  )
}

function OfferCard({ T, offer, onOpenChat }) {
  const isPriority = offer.type === 'dm'
  return (
    <button
      onClick={onOpenChat}
      className="text-left"
      style={{
        padding: '24px 22px',
        borderRadius: T.radius,
        background: T.surface,
        border: `1px solid ${T.hairlineHi}`,
        cursor: 'pointer',
        transition: 'transform 220ms ease, box-shadow 220ms ease, border-color 220ms ease',
        boxShadow: isPriority
          ? `0 18px 36px -20px ${T.accent}55`
          : `0 1px 2px ${T.hairline}`,
        display: 'flex', flexDirection: 'column', gap: 12, minHeight: 200,
      }}
      onMouseOver={(e) => {
        e.currentTarget.style.transform = 'translateY(-2px)'
        e.currentTarget.style.borderColor = T.accentRing
      }}
      onMouseOut={(e) => {
        e.currentTarget.style.transform = 'translateY(0)'
        e.currentTarget.style.borderColor = T.hairlineHi
      }}
    >
      {isPriority && (
        <span
          style={{
            display: 'inline-block', padding: '4px 10px', borderRadius: 999,
            background: T.accentSoft, color: T.accent,
            fontSize: 10, fontWeight: 700, letterSpacing: '0.12em',
            textTransform: 'uppercase', alignSelf: 'flex-start',
          }}
        >
          Priority
        </span>
      )}
      <h3
        style={{
          fontFamily: T.fontHead, fontSize: 22, fontWeight: 400,
          color: T.ink, letterSpacing: '-0.012em',
        }}
      >
        {offer.title}
      </h3>
      <p style={{ fontSize: 13, color: T.sub, lineHeight: 1.55, flex: 1 }}>
        {offer.subtitle}
      </p>
      <div
        style={{
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          paddingTop: 12, borderTop: `1px solid ${T.hairline}`,
        }}
      >
        <span
          style={{
            fontFamily: T.fontMono, fontSize: 12, color: T.ink, fontWeight: 600,
          }}
        >
          {offer.price}
        </span>
        <span
          style={{
            display: 'inline-flex', alignItems: 'center', gap: 6,
            fontSize: 12, fontWeight: 600, color: T.accent,
          }}
        >
          {offer.cta || 'Open'} <ArrowRight size={13} strokeWidth={2.2} />
        </span>
      </div>
    </button>
  )
}

function FeaturedTestimonial({ T, testimonial }) {
  const t = testimonial || {
    quote: 'He asked one question in our second session that reshaped how I think about my co-founder relationship. The right one at the right time.',
    author: 'Diane Park',
    role: 'CEO, Quiet Labs (Series B)',
    initials: 'DP',
  }
  return (
    <section style={{ padding: '40px 24px' }}>
      <div
        style={{
          maxWidth: 760, margin: '0 auto', position: 'relative',
          padding: '40px 36px',
          background: T.surface,
          borderRadius: T.radius,
          border: `1px solid ${T.hairline}`,
          boxShadow: `0 24px 48px -24px ${T.accent}26`,
        }}
      >
        <span
          aria-hidden
          style={{
            position: 'absolute', top: -24, left: 24,
            fontFamily: T.fontHead, fontSize: 96, lineHeight: 1, color: T.accent,
          }}
        >
          “
        </span>
        <p
          style={{
            fontFamily: T.fontHead, fontSize: 22, lineHeight: 1.5, color: T.ink,
            letterSpacing: '-0.01em', marginBottom: 20,
          }}
        >
          {t.quote}
        </p>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span
            style={{
              width: 36, height: 36, borderRadius: '50%',
              background: T.accentSoft, color: T.accent,
              display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 12, fontWeight: 700,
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

function Stats({ T, stats }) {
  return (
    <section style={{ padding: '40px 24px', background: T.surfaceUp }}>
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
                fontWeight: 400, color: T.ink, letterSpacing: '-0.015em',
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
        marginTop: 32,
        background: T.surface,
        borderRadius: T.radius,
        border: `1px solid ${T.hairline}`,
        padding: '24px 20px',
      }}
    >
      <div
        style={{
          display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 8,
        }}
      >
        {slots.map((s, i) => {
          const open = s.status === 'Open'
          return (
            <button
              key={i}
              onClick={open ? onOpenChat : undefined}
              disabled={!open}
              style={{
                padding: '12px 8px',
                borderRadius: 10,
                background: open ? T.accentSoft : T.surfaceUp,
                border: `1px solid ${open ? T.accentRing : T.hairline}`,
                color: open ? T.accent : T.sub,
                textAlign: 'center',
                cursor: open ? 'pointer' : 'default',
                fontFamily: T.fontBody,
              }}
            >
              <span style={{ fontSize: 10, display: 'block', fontWeight: 600, letterSpacing: '0.08em' }}>
                {s.day.toUpperCase()}
              </span>
              <span style={{ fontSize: 18, fontWeight: 600, display: 'block', marginTop: 4 }}>
                {s.date}
              </span>
              <span style={{ fontSize: 10, display: 'block', marginTop: 4 }}>{s.status}</span>
            </button>
          )
        })}
      </div>
      <p
        style={{
          marginTop: 18, fontSize: 12, color: T.sub, textAlign: 'center',
        }}
      >
        Slots unlock after a short chat. <a onClick={onOpenChat} style={{ color: T.accent, cursor: 'pointer', textDecoration: 'underline' }}>Start the chat</a>.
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
          maxWidth: 980, margin: '0 auto',
          display: 'flex', justifyContent: 'space-between', gap: 24,
          flexWrap: 'wrap', alignItems: 'flex-start',
        }}
      >
        <div>
          <p
            style={{
              fontFamily: T.fontHead, fontStyle: 'italic',
              fontSize: 20, color: T.ink, marginBottom: 6,
            }}
          >
            Read first. Decide second.
          </p>
          <p style={{ fontSize: 12, color: T.sub }}>
            © 2026 · Hosted by ReachMeNow
          </p>
        </div>
        <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap' }}>
          {social.linkedin && (
            <FooterLink T={T} label="LinkedIn" href={social.linkedin} />
          )}
          {social.site && (
            <FooterLink T={T} label="Site" href={social.site} />
          )}
          {profile.username && (
            <FooterLink
              T={T}
              label={`reachmenow.app/${profile.username}`}
              href={`/${profile.username}`}
            />
          )}
        </div>
        <span
          style={{
            width: 48, height: 48, borderRadius: '50%',
            background: T.accentSoft, color: T.accent,
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
            fontFamily: T.fontHead, fontSize: 18, fontWeight: 500,
          }}
        >
          {initials(displayName)}
        </span>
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
        fontSize: 12, color: T.sub, textDecoration: 'none',
        display: 'inline-flex', alignItems: 'center', gap: 6,
        fontFamily: T.fontBody,
      }}
    >
      {label} <ArrowRight size={11} strokeWidth={2.2} />
    </a>
  )
}
