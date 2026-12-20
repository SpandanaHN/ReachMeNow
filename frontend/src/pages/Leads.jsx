import { useState, useEffect } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { FONT_SANS as SANS, FONT_SERIF as SERIF } from '../lib/typography'
import {
  AlertCircle,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  DollarSign,
  Mail,
  Search,
  Users,
  XCircle,
} from 'lucide-react'

import { authedFetch } from '../lib/chatbotApi'

// Theme-aware palette — values come from CSS vars in index.css.
const C = {
  canvas:     'var(--db-canvas)',
  surface:    'var(--db-surface)',
  ink:        'var(--db-ink)',
  sub:        'var(--db-sub)',
  subDim:     'var(--db-sub-dim)',
  hairline:   'var(--db-hairline)',
  hairlineHi: 'var(--db-hairline-hi)',
  accent:     'var(--db-accent)',
  accentHi:   'var(--db-accent-hi)',
  accentSoft: 'var(--db-accent-soft)',
  skyLight:   'var(--db-sky)',
  good:       'var(--db-good)',
  goodSoft:   'var(--db-good-soft)',
  warn:       'var(--db-warn)',
  warnSoft:   'var(--db-warn-soft)',
  danger:     'var(--db-danger)',
  dangerSoft: 'var(--db-danger-soft)',
}


const STATUS_STYLES = {
  qualified:     { bg: C.goodSoft,   fg: C.good,   icon: CheckCircle2, label: 'Qualified' },
  in_progress:   { bg: C.warnSoft,   fg: C.warn,   icon: AlertCircle,  label: 'In progress' },
  not_qualified: { bg: C.dangerSoft, fg: C.danger, icon: XCircle,      label: 'Not qualified' },
}

function Card({ children, className = '', style = {} }) {
  return (
    <div
      className={`rounded-2xl ${className}`}
      style={{
        background: C.surface,
        border: `1px solid ${C.hairline}`,
        boxShadow: '0 1px 0 rgba(31,18,8,0.03), 0 4px 16px -8px rgba(31,18,8,0.08)',
        ...style,
      }}
    >
      {children}
    </div>
  )
}

function MetricTile({ icon: Icon, label, value, accent = false }) {
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between mb-3">
        <div
          className="w-9 h-9 rounded-xl flex items-center justify-center"
          style={{
            background: accent ? C.accentSoft : 'rgba(31,18,8,0.04)',
            color: accent ? C.accent : C.sub,
          }}
        >
          <Icon className="w-4 h-4" strokeWidth={2} />
        </div>
        <span
          style={{
            color: C.subDim, fontSize: 11, fontWeight: 700,
            letterSpacing: '0.18em', textTransform: 'uppercase',
          }}
        >
          {label}
        </span>
      </div>
      <p style={{ color: C.ink, fontSize: 28, fontWeight: 600, letterSpacing: '-0.02em', lineHeight: 1.05 }}>
        {value}
      </p>
    </Card>
  )
}

function StatusBadge({ status }) {
  const meta = STATUS_STYLES[status] || STATUS_STYLES.in_progress
  const Icon = meta.icon
  return (
    <span
      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full"
      style={{
        background: meta.bg, color: meta.fg,
        fontSize: 11, fontWeight: 600, letterSpacing: '-0.005em',
      }}
    >
      <Icon className="w-3 h-3" strokeWidth={2.4} />
      {meta.label}
    </span>
  )
}

function Field({ icon: Icon, label, value }) {
  return (
    <div
      className="rounded-xl px-3 py-2.5"
      style={{ background: 'var(--db-surface-up)', border: `1px solid ${C.hairline}` }}
    >
      <div className="flex items-center gap-1.5 mb-1" style={{ color: C.subDim }}>
        <Icon className="w-3 h-3" strokeWidth={2} />
        <span style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.12em', textTransform: 'uppercase' }}>
          {label}
        </span>
      </div>
      <p style={{ color: C.ink, fontSize: 14, fontWeight: 500 }}>
        {value || '–'}
      </p>
    </div>
  )
}

export default function Leads() {
  const { user } = useAuth()
  const [leads, setLeads] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')

  const fetchLeads = async () => {
    if (!user) return
    try {
      setLoading(true)
      const path = filter === 'all'
        ? `/leads/${user.id}`
        : `/leads/${user.id}?status=${filter}`
      const response = await authedFetch(path)
      if (response.ok) {
        const data = await response.json()
        setLeads(data.leads || [])
      } else {
        console.error('Failed to fetch leads:', await response.text())
      }
    } catch (error) {
      console.error('Error fetching leads:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchLeads()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, filter])

  const formatDate = (s) => {
    if (!s) return 'N/A'
    return new Date(s).toLocaleDateString('en-US', {
      month: 'short', day: 'numeric', year: 'numeric',
      hour: '2-digit', minute: '2-digit',
    })
  }

  const avgBudget = leads.length > 0
    ? `$${Math.round(leads.reduce((acc, l) => {
        const b = l.budget_range?.replace(/[^0-9]/g, '') || 0
        return acc + parseInt(b)
      }, 0) / leads.length).toLocaleString()}`
    : '$0'

  return (
    <div style={{ fontFamily: SANS, color: C.ink }}>
      <div className="dashboard-page">
        {/* Header: bulged 3D card */}
        <header
          className="rounded-3xl px-7 py-7 mb-8 relative overflow-hidden"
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
              top: -80, right: -60, width: 280, height: 160, filter: 'blur(80px)',
              background: `radial-gradient(circle at center, ${C.accent}18, transparent 70%)`,
            }}
          />
          <div className="relative">
            <p
              style={{
                color: C.accent, fontSize: 12, fontWeight: 700,
                letterSpacing: '0.22em', textTransform: 'uppercase',
                marginBottom: 10,
              }}
            >
              Inbound
            </p>
            <h1
              style={{
                fontFamily: SERIF, fontWeight: 400, color: C.ink,
                fontSize: 'clamp(30px, 3.6vw, 44px)',
                lineHeight: 1.05, letterSpacing: '-0.02em',
              }}
            >
              Your <span style={{ fontStyle: 'italic', color: C.accent }}>leads</span>.
            </h1>
            <p className="mt-2" style={{ color: C.sub, fontSize: 15, lineHeight: 1.55, maxWidth: 620 }}>
              Every chat your AI has runs through your qualification criteria. Qualified leads land here, ready to book.
            </p>
          </div>
        </header>

        {/* Metrics */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <MetricTile icon={Users} label="Total" value={leads.length} accent />
          <MetricTile icon={CheckCircle2} label="Qualified" value={leads.filter(l => l.is_qualified === 'qualified').length} />
          <MetricTile icon={AlertCircle} label="In progress" value={leads.filter(l => l.is_qualified === 'in_progress').length} />
          <MetricTile icon={DollarSign} label="Avg budget" value={avgBudget} />
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2 mb-6">
          {[
            { id: 'all',           label: 'All leads' },
            { id: 'qualified',     label: 'Qualified' },
            { id: 'in_progress',   label: 'In progress' },
            { id: 'not_qualified', label: 'Not qualified' },
          ].map((opt) => {
            const isActive = filter === opt.id
            return (
              <button
                key={opt.id}
                onClick={() => setFilter(opt.id)}
                className="px-4 py-2 rounded-full transition-all"
                style={{
                  background: isActive
                    ? `linear-gradient(135deg, ${C.accent} 0%, ${C.accentHi} 100%)`
                    : C.surface,
                  color: isActive ? '#FFFFFF' : C.ink,
                  fontSize: 13, fontWeight: 600,
                  border: `1px solid ${isActive ? C.accentHi : C.hairlineHi}`,
                  boxShadow: isActive ? `0 8px 18px -8px ${C.accent}66` : 'none',
                }}
                onMouseOver={(e) => {
                  if (!isActive) e.currentTarget.style.borderColor = `${C.accent}80`
                }}
                onMouseOut={(e) => {
                  if (!isActive) e.currentTarget.style.borderColor = C.hairlineHi
                }}
              >
                {opt.label}
              </button>
            )
          })}
        </div>

        {/* List */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <span
              className="inline-block w-7 h-7 rounded-full animate-spin"
              style={{ border: `2px solid ${C.accent}33`, borderTopColor: C.accent }}
            />
          </div>
        ) : leads.length === 0 ? (
          <Card className="p-12 text-center">
            <div
              className="w-12 h-12 rounded-2xl mx-auto mb-4 flex items-center justify-center"
              style={{ background: C.accentSoft, color: C.accent }}
            >
              <Search className="w-5 h-5" strokeWidth={1.8} />
            </div>
            <h3 style={{
              fontFamily: SERIF, color: C.ink, fontSize: 22, fontWeight: 400,
              letterSpacing: '-0.012em', marginBottom: 8,
            }}>
              No leads yet
            </h3>
            <p style={{ color: C.sub, fontSize: 14, lineHeight: 1.55, maxWidth: 420, margin: '0 auto' }}>
              Your AI starts qualifying the moment visitors land. Share your link to begin collecting leads.
            </p>
          </Card>
        ) : (
          <div className="space-y-4">
            {leads.map((lead) => (
              <Card key={lead.id} className="p-6">
                <div className="flex items-start justify-between mb-4 gap-4">
                  <div className="min-w-0">
                    <p style={{
                      color: C.subDim, fontSize: 11, fontWeight: 700,
                      letterSpacing: '0.18em', textTransform: 'uppercase',
                    }}>
                      Visitor
                    </p>
                    <p
                      className="font-mono truncate"
                      style={{ color: C.ink, fontSize: 12, fontWeight: 500, marginTop: 2 }}
                    >
                      {lead.visitor_id?.slice(0, 26) || '–'}…
                    </p>
                  </div>
                  <StatusBadge status={lead.is_qualified} />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
                  <Field icon={DollarSign} label="Budget" value={lead.budget_range} />
                  <Field icon={Clock} label="Timeline" value={lead.timeline} />
                  <Field
                    icon={CheckCircle2}
                    label="Score"
                    value={`${lead.qualification_score || 0}/100`}
                  />
                </div>

                {lead.project_description && (
                  <div className="mb-3">
                    <p style={{
                      color: C.subDim, fontSize: 11, fontWeight: 700,
                      letterSpacing: '0.18em', textTransform: 'uppercase',
                      marginBottom: 6,
                    }}>
                      Project
                    </p>
                    <p
                      className="rounded-xl px-3.5 py-3"
                      style={{
                        background: 'var(--db-surface-up)', border: `1px solid ${C.hairline}`,
                        color: C.ink, fontSize: 14, lineHeight: 1.55,
                      }}
                    >
                      {lead.project_description}
                    </p>
                  </div>
                )}

                {lead.requirements && (
                  <div className="mb-3">
                    <p style={{
                      color: C.subDim, fontSize: 11, fontWeight: 700,
                      letterSpacing: '0.18em', textTransform: 'uppercase',
                      marginBottom: 6,
                    }}>
                      Requirements
                    </p>
                    <p style={{ color: C.ink, fontSize: 14, lineHeight: 1.55 }}>
                      {lead.requirements}
                    </p>
                  </div>
                )}

                <div
                  className="flex items-center justify-between pt-4"
                  style={{ borderTop: `1px solid ${C.hairline}` }}
                >
                  <p style={{ color: C.subDim, fontSize: 12 }}>
                    Captured {formatDate(lead.created_at)}
                  </p>
                  {lead.is_qualified === 'qualified' && (
                    <button
                      className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 transition-all"
                      style={{
                        background: `linear-gradient(135deg, ${C.accent} 0%, ${C.accentHi} 100%)`,
                        color: '#FFFFFF', fontSize: 12, fontWeight: 600,
                        border: `1px solid ${C.accentHi}`,
                        boxShadow: `0 6px 14px -6px ${C.accent}99`,
                      }}
                    >
                      <Mail className="w-3 h-3" strokeWidth={2.4} />
                      Contact
                      <ArrowUpRight className="w-3 h-3" strokeWidth={2.4} />
                    </button>
                  )}
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
