import { Link, useOutletContext } from 'react-router'
import {
  ArrowUpRight,
  Calendar,
  Check,
  Copy,
  ExternalLink,
  MessageSquare,
  Palette,
  Plus,
  Sparkles,
  UserCircle,
  Users,
} from 'lucide-react'
import { FONT_SANS as SANS, FONT_SERIF as SERIF } from '../lib/typography'
import { resolveTemplateId, THEMES } from '../components/templates'

// Theme-aware palette — values come from CSS vars in index.css and
// flip the moment ThemeContext toggles data-theme="dark".
const C = {
  canvas:     'var(--db-canvas)',
  surface:    'var(--db-surface)',
  surfaceAlt: 'var(--db-surface-up)',
  ink:        'var(--db-ink)',
  inkSoft:    'var(--db-ink-soft)',
  sub:        'var(--db-sub)',
  subDim:     'var(--db-sub-dim)',
  hairline:   'var(--db-hairline)',
  hairlineHi: 'var(--db-hairline-hi)',
  accent:     'var(--db-accent)',
  accentHi:   'var(--db-accent-hi)',
  accentSoft: 'var(--db-accent-soft)',
  good:       'var(--db-good)',
  goodSoft:   'var(--db-good-soft)',
}


function Section({ title, description, action, children }) {
  return (
    <section style={{ marginBottom: 36 }}>
      <div className="flex items-start justify-between gap-4 mb-4">
        <div>
          <h2 style={{ color: C.ink, fontSize: 16, fontWeight: 600, letterSpacing: '-0.005em' }}>
            {title}
          </h2>
          {description && (
            <p className="mt-0.5" style={{ color: C.sub, fontSize: 13, lineHeight: 1.5 }}>
              {description}
            </p>
          )}
        </div>
        {action}
      </div>
      <div
        className="rounded-2xl overflow-hidden"
        style={{
          background: C.surface,
          border: `1px solid ${C.hairline}`,
          boxShadow: '0 1px 0 rgba(31,18,8,0.03), 0 4px 16px -8px rgba(31,18,8,0.08)',
        }}
      >
        {children}
      </div>
    </section>
  )
}

function Row({ children, last = false }) {
  return (
    <div
      className="flex items-center gap-4 px-5 py-4"
      style={{ borderBottom: last ? 'none' : `1px solid ${C.hairline}` }}
    >
      {children}
    </div>
  )
}

function ActiveBadge() {
  return (
    <span
      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full"
      style={{
        background: C.goodSoft, color: C.good,
        fontSize: 11, fontWeight: 600, letterSpacing: '-0.005em',
      }}
    >
      <span
        className="inline-block w-1.5 h-1.5 rounded-full"
        style={{ background: C.good, boxShadow: `0 0 6px ${C.good}99` }}
      />
      Active
    </span>
  )
}

function GhostLink({ to, target, children, danger = false }) {
  return (
    <Link
      to={to}
      target={target}
      style={{
        color: danger ? '#DC2626' : C.accent,
        fontSize: 13, fontWeight: 500,
      }}
      className="hover:underline underline-offset-2"
    >
      {children}
    </Link>
  )
}

function GhostButton({ onClick, icon: Icon, children }) {
  return (
    <button
      onClick={onClick}
      className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 transition-all"
      style={{
        background: C.surface,
        border: `1px solid ${C.hairlineHi}`,
        color: C.ink,
        fontSize: 12, fontWeight: 500,
      }}
      onMouseOver={(e) => {
        e.currentTarget.style.borderColor = C.accent
        e.currentTarget.style.color = C.accent
      }}
      onMouseOut={(e) => {
        e.currentTarget.style.borderColor = C.hairlineHi
        e.currentTarget.style.color = C.ink
      }}
    >
      {Icon && <Icon size={12} strokeWidth={2} />}
      {children}
    </button>
  )
}

function PrimaryButton({ onClick, to, target, icon: Icon, children }) {
  const style = {
    background: `linear-gradient(180deg, ${C.accent} 0%, ${C.accentHi} 100%)`,
    color: '#FFFFFF',
    fontSize: 13, fontWeight: 600, letterSpacing: '-0.005em',
    border: `1px solid ${C.accentHi}`,
    boxShadow: `0 1px 0 rgba(255,255,255,0.18) inset, 0 4px 10px -3px ${C.accent}66`,
  }
  const className = 'inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 transition-all'
  if (to) {
    return (
      <Link to={to} target={target} className={className} style={style}>
        {Icon && <Icon size={13} strokeWidth={2} />}
        {children}
      </Link>
    )
  }
  return (
    <button onClick={onClick} className={className} style={style}>
      {Icon && <Icon size={13} strokeWidth={2} />}
      {children}
    </button>
  )
}

export default function DashboardHome() {
  const { profile } = useOutletContext()
  const username = profile?.username || 'your-username'
  const link = `reachmenow.app/${username}`

  const copyLink = () => navigator.clipboard.writeText(`https://${link}`)

  return (
    <div
      style={{ background: C.canvas, fontFamily: SANS, color: C.ink, minHeight: '100%' }}
    >
      <div className="dashboard-page">
        {/* Page heading: bulged 3D card */}
        <header
          className="rounded-3xl px-7 py-6 mb-8 relative overflow-hidden"
          style={{
            background: C.surface,
            border: `1px solid ${C.hairline}`,
            boxShadow:
              'inset 0 1px 0 rgba(255,255,255,0.9), 0 1px 0 rgba(31,18,8,0.04), 0 22px 44px -22px rgba(31,18,8,0.18), 0 8px 18px -12px rgba(0,119,182,0.10)',
          }}
        >
          <div
            aria-hidden
            className="absolute pointer-events-none"
            style={{
              top: -60, right: -40, width: 240, height: 140, filter: 'blur(70px)',
              background: `radial-gradient(circle at center, ${C.accent}18, transparent 70%)`,
            }}
          />
          <div className="relative">
            <p
              style={{
                color: C.accent, fontSize: 11,
                letterSpacing: '0.22em', textTransform: 'uppercase',
                fontWeight: 700, marginBottom: 6,
              }}
            >
              Dashboard
            </p>
            <h1 style={{
              fontFamily: SERIF, color: C.ink, fontWeight: 400,
              fontSize: 'clamp(30px, 3.6vw, 44px)',
              lineHeight: 1.05, letterSpacing: '-0.02em',
            }}>
              Welcome <span style={{ fontStyle: 'italic', color: C.accent }}>home</span>.
            </h1>
            <p className="mt-1.5" style={{ color: C.sub, fontSize: 14 }}>
              Manage your link, conversations, and bookings.
            </p>
          </div>
        </header>

        {/* Your link */}
        <Section
          title="Your link"
          description="Share this anywhere. Your AI qualifies every visitor before they reach you."
          action={profile?.username && (
            <GhostButton onClick={copyLink} icon={Copy}>Copy</GhostButton>
          )}
        >
          <Row>
            <div
              className="w-9 h-9 rounded-lg shrink-0 flex items-center justify-center"
              style={{ background: C.accentSoft, color: C.accent }}
            >
              <ExternalLink size={15} strokeWidth={1.8} />
            </div>
            <div className="flex-1 min-w-0">
              <p style={{ color: C.ink, fontSize: 14, fontWeight: 600, letterSpacing: '-0.005em' }}>
                {link}
              </p>
              <p style={{ color: C.subDim, fontSize: 12 }}>
                {profile?.username ? 'Live public profile' : 'Set your username in Profile'}
              </p>
            </div>
            <ActiveBadge />
            {profile?.username && (
              <GhostLink to={`/${profile.username}`} target="_blank">Visit</GhostLink>
            )}
          </Row>
          <Row last>
            <div
              className="w-9 h-9 rounded-lg shrink-0 flex items-center justify-center"
              style={{ background: 'var(--db-surface-up)', color: C.sub, border: `1px solid ${C.hairline}` }}
            >
              <Palette size={15} strokeWidth={1.8} />
            </div>
            <div className="flex-1 min-w-0">
              <p style={{ color: C.ink, fontSize: 14, fontWeight: 600, letterSpacing: '-0.005em' }}>
                Template
              </p>
              <p style={{ color: C.subDim, fontSize: 12 }}>
                Currently using {THEMES[resolveTemplateId(profile?.template)].name}. Change anytime.
              </p>
            </div>
            <GhostLink to="/templates">Change</GhostLink>
          </Row>
        </Section>

        {/* This week */}
        <Section
          title="This week"
          description="A quick look at conversation and booking activity."
        >
          <div className="grid grid-cols-1 sm:grid-cols-3" style={{ background: C.surface }}>
            <Metric icon={Users} label="Leads" value="0" sub="No leads yet" borderRight />
            <Metric icon={MessageSquare} label="Conversations" value="0" sub="Across visitors" borderRight />
            <Metric icon={Calendar} label="Bookings" value="0" sub="Qualified meetings" />
          </div>
        </Section>

        {/* Quick actions */}
        <Section
          title="Quick actions"
          description="Common things you'll do on ReachMeNow."
        >
          <ActionRow
            icon={Sparkles}
            title="Find leads"
            description="Discover qualified prospects with the AI lead finder."
            to="/find-leads"
            tag="New"
          />
          <ActionRow
            icon={UserCircle}
            title="Edit profile"
            description="Tune your AI's voice, criteria, and content visitors see."
            to="/edit-profile"
          />
          <ActionRow
            icon={Palette}
            title="Try a different template"
            description="Same content, different look. Pick what suits you."
            to="/templates"
            last
          />
        </Section>

        {/* Getting started checklist */}
        <Section
          title="Getting started"
          description="A few quick wins to make the most of ReachMeNow."
        >
          <ChecklistRow done text="Created your AI persona" />
          <ChecklistRow done text="Set qualification criteria" />
          <ChecklistRow text="Share your link in one place (LinkedIn / email signature / Twitter)" />
          <ChecklistRow text="Run your first lead discovery" cta={{ label: 'Find leads', to: '/find-leads' }} last />
        </Section>
      </div>
    </div>
  )
}

function Metric({ icon: Icon, label, value, sub, borderRight }) {
  return (
    <div
      className="px-5 py-5"
      style={{ borderRight: borderRight ? `1px solid ${C.hairline}` : 'none' }}
    >
      <div className="flex items-center gap-2 mb-3" style={{ color: C.subDim }}>
        <Icon size={14} strokeWidth={1.8} />
        <span style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase' }}>
          {label}
        </span>
      </div>
      <p style={{ color: C.ink, fontSize: 28, fontWeight: 600, letterSpacing: '-0.018em', lineHeight: 1.05 }}>
        {value}
      </p>
      <p className="mt-1" style={{ color: C.subDim, fontSize: 12 }}>
        {sub}
      </p>
    </div>
  )
}

function ActionRow({ icon: Icon, title, description, to, tag, last }) {
  return (
    <Link
      to={to}
      className="flex items-center gap-4 px-5 py-4 transition-colors"
      style={{ borderBottom: last ? 'none' : `1px solid ${C.hairline}` }}
      onMouseOver={(e) => (e.currentTarget.style.background = 'var(--db-surface-up)')}
      onMouseOut={(e) => (e.currentTarget.style.background = 'transparent')}
    >
      <div
        className="w-9 h-9 rounded-lg shrink-0 flex items-center justify-center"
        style={{ background: C.accentSoft, color: C.accent }}
      >
        <Icon size={15} strokeWidth={1.8} />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <p style={{ color: C.ink, fontSize: 14, fontWeight: 600, letterSpacing: '-0.005em' }}>
            {title}
          </p>
          {tag && (
            <span
              className="px-1.5 py-0.5 rounded"
              style={{
                background: C.goodSoft, color: C.good,
                fontSize: 9.5, fontWeight: 700, letterSpacing: '0.08em',
              }}
            >
              {tag.toUpperCase()}
            </span>
          )}
        </div>
        <p style={{ color: C.subDim, fontSize: 12 }}>
          {description}
        </p>
      </div>
      <ArrowUpRight size={16} strokeWidth={1.8} style={{ color: C.subDim }} />
    </Link>
  )
}

function ChecklistRow({ done, text, cta, last }) {
  return (
    <div
      className="flex items-center gap-3 px-5 py-3.5"
      style={{ borderBottom: last ? 'none' : `1px solid ${C.hairline}` }}
    >
      <span
        className="w-5 h-5 rounded-full flex items-center justify-center shrink-0"
        style={{
          background: done ? C.good : 'transparent',
          border: done ? `1px solid ${C.good}` : `1.5px solid ${C.hairlineHi}`,
        }}
      >
        {done && <Check size={12} strokeWidth={3} style={{ color: '#FFFFFF' }} />}
      </span>
      <p
        className="flex-1"
        style={{
          color: done ? C.subDim : C.ink,
          fontSize: 14,
          textDecoration: done ? 'line-through' : 'none',
        }}
      >
        {text}
      </p>
      {cta && !done && (
        <PrimaryButton to={cta.to}>{cta.label}</PrimaryButton>
      )}
    </div>
  )
}
