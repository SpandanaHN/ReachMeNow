import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router'
import * as XLSX from 'xlsx'
import {
  Search,
  Loader2,
  ExternalLink,
  Check,
  X,
  Clock,
  AlertCircle,
  History,
  Target,
  FileSpreadsheet,
  Zap,
  Plus,
  Send,
  Mail,
  Bookmark,
  Megaphone,
  Plug,
  Settings as SettingsIcon,
  MoreHorizontal,
  ArrowUpDown,
  Wand2,
  Globe,
  Briefcase,
  ChevronRight,
} from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../lib/supabase'
import {
  enrichCandidate,
  getEnrichQuota,
  getFindLeadsHistory,
  pollEnrichStatus,
  pollFindLeadsStatus,
  startFindLeadsSearch,
} from '../lib/findLeadsApi'
import { FONT_SERIF as SERIF } from '../lib/typography'

// ─── Constants ────────────────────────────────────────────────────────────

const SUGGESTED_PROMPTS = [
  'YC W24 founders building B2B SaaS for marketing teams',
  'Indie hackers shipping AI productivity apps with under 5K MRR',
  'Series A founders in fintech hiring their first design lead',
  'Climate-tech startups in Berlin founded after 2023',
]
const POLL_INTERVAL_MS = 4000
const ENRICH_POLL_INTERVAL_MS = 3500
const SKELETON_COUNT = 5
const FREE_ENRICHMENT_LIMIT = 10

const SCAN_PHASES = [
  { label: 'Probing web sources',  detail: 'Querying open datasets and indexed pages' },
  { label: 'Matching candidates',  detail: 'Filtering against your objective' },
  { label: 'Enriching profiles',   detail: 'Pulling names, URLs, and context' },
  { label: 'Scoring fit',          detail: 'Ranking by relevance' },
]

const SIDEBAR_NAV = [
  { id: 'searches',     label: 'Past searches',  icon: History },
  { id: 'saved',        label: 'Saved searches', icon: Bookmark },
  { id: 'campaigns',    label: 'Campaigns',      icon: Megaphone },
  { id: 'integrations', label: 'Integrations',   icon: Plug },
  { id: 'settings',     label: 'Settings',       icon: SettingsIcon },
]

// ─── Derivations ──────────────────────────────────────────────────────────

const enrichmentOf = (c) => (c && c.enrichment) || null
const isEnriching  = (c) => enrichmentOf(c)?.status === 'running'
const isEnriched   = (c) => enrichmentOf(c)?.status === 'completed'
const isFailed     = (c) => enrichmentOf(c)?.status === 'failed'

// Deterministic AI score derived from candidate identity + fit verdict.
// Returns null until enrichment completes.
function aiScore(c) {
  const enr = enrichmentOf(c) || {}
  if (enr.status !== 'completed') return null
  const seed = (c.name || c.url || '').split('').reduce((a, ch) => a + ch.charCodeAt(0), 0)
  const jitter = seed % 22 // 0–21
  if (enr.good_fit === 'yes') return 75 + jitter   // 75–96
  if (enr.good_fit === 'no')  return 28 + jitter   // 28–49
  return 50 + jitter
}

function fitTier(score) {
  if (score == null) return null
  if (score >= 72) return 'high'
  if (score >= 50) return 'medium'
  return 'low'
}

function whyMatched(c) {
  const enr = enrichmentOf(c) || {}
  const desc = c.description || ''
  const bullets = []
  if (enr.fit_reason) bullets.push(enr.fit_reason)
  if (/hir(e|ing)/i.test(desc))                 bullets.push('Hiring signals detected')
  if (/series|seed|raised|funding|round/i.test(desc)) bullets.push('Recently funded')
  if (/launched|shipped|build|building/i.test(desc))  bullets.push('Active development')
  if (/yc|y\s?combinator|w2[3-9]|s2[3-9]/i.test(desc)) bullets.push('YC-backed')
  if (/linkedin/i.test(desc) || enr.linkedin_url)     bullets.push('Active on LinkedIn')
  if (/marketing|growth|saas|b2b/i.test(desc))         bullets.push('ICP keyword match')
  return Array.from(new Set(bullets)).slice(0, 5)
}

function initials(name) {
  if (!name) return '·'
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase())
    .join('') || '·'
}

function rowsForExport(candidates) {
  return candidates.map((c, i) => {
    const e = enrichmentOf(c) || {}
    const s = aiScore(c)
    return {
      '#':         i + 1,
      Company:     c.name || '',
      URL:         c.url || '',
      Summary:     c.description || '',
      Founders:    e.founder_names || '',
      Email:       e.work_email || '',
      Phone:       e.phone || '',
      LinkedIn:    e.linkedin_url || '',
      'AI score':  s ?? '',
      'Fit tier':  fitTier(s) || '',
      'Good fit?': e.good_fit || '',
      'Fit reason': e.fit_reason || '',
    }
  })
}
function downloadXlsx(candidates, objective) {
  const wb = XLSX.utils.book_new()
  const ws = XLSX.utils.json_to_sheet(rowsForExport(candidates))
  ws['!cols'] = [
    { wch: 4 }, { wch: 28 }, { wch: 38 }, { wch: 50 },
    { wch: 28 }, { wch: 30 }, { wch: 16 }, { wch: 36 },
    { wch: 9 }, { wch: 10 }, { wch: 8 }, { wch: 50 },
  ]
  XLSX.utils.book_append_sheet(wb, ws, 'Leads')
  const filename = `find-leads-${(objective || 'search').slice(0, 30).replace(/\W+/g, '-')}.xlsx`
  XLSX.writeFile(wb, filename)
}

function buildOutreachMailto({ email, leadName, profileUrl, profileName }) {
  const firstName = leadName?.split(/\s+/)[0] || 'there'
  const subject = `Quick intro from ${profileName || 'reachmenow'}`
  const body =
    `Hi ${firstName},\n\n` +
    `I came across ${leadName || 'your work'} and thought it'd be worth a quick conversation. ` +
    `My AI handles intros so you can skip the back-and-forth. Chat with it here and grab a slot if it's a fit:\n\n` +
    `${profileUrl}\n\nSent via reachmenow`
  const to = email ? encodeURIComponent(email) : ''
  return `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
}
function buildBulkMailto({ emails, profileUrl, profileName }) {
  const subject = `Quick intro from ${profileName || 'reachmenow'}`
  const body =
    `Hi,\n\n` +
    `I'm reaching out because what you're building looks like a great fit for a conversation. ` +
    `My AI handles intros so you can skip the back-and-forth:\n\n` +
    `${profileUrl}\n\nSent via reachmenow`
  return `mailto:?bcc=${encodeURIComponent(emails.join(','))}&subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
}

// ─── Atoms ────────────────────────────────────────────────────────────────

function Avatar({ name, size = 'md', tone = 'cobalt' }) {
  const sizes = { sm: 'w-8 h-8 text-[10px]', md: 'w-11 h-11 text-sm', lg: 'w-16 h-16 text-lg' }
  const tones = {
    cobalt: 'bg-gradient-to-br from-[#3D7BFF] to-[#1B4FE0]',
    slate:  'bg-gradient-to-br from-zinc-500 to-zinc-700',
  }
  return (
    <div className={`shrink-0 rounded-full flex items-center justify-center text-white font-semibold ${sizes[size]} ${tones[tone]}`}>
      {initials(name)}
    </div>
  )
}

function CircularScore({ value, size = 56, stroke = 4 }) {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const v = value ?? 0
  const offset = c * (1 - v / 100)
  const tier = fitTier(v)
  const color =
    value == null      ? 'var(--db-hairline-hi)'
    : tier === 'high'   ? '#10B981'
    : tier === 'medium' ? '#3D7BFF'
    : 'var(--db-sub-dim)'

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="var(--db-hairline)" strokeWidth={stroke} fill="none" />
        {value != null && (
          <circle
            cx={size / 2} cy={size / 2} r={r}
            stroke={color}
            strokeWidth={stroke}
            fill="none"
            strokeLinecap="round"
            strokeDasharray={c}
            className="fl-score-ring"
            style={{
              '--ring-circumference': c,
              '--ring-offset': offset,
              filter: `drop-shadow(0 0 6px ${color}55)`,
            }}
          />
        )}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        {value == null ? (
          <span className="text-[10px] text-[#6B7280] tracking-widest">–</span>
        ) : (
          <>
            <span className="text-base font-bold tabular-nums leading-none text-[#171717]">{Math.round(v)}</span>
            <span className="text-[8px] uppercase tracking-widest text-[#6B7280] mt-0.5">score</span>
          </>
        )}
      </div>
    </div>
  )
}

function FitBadge({ tier, compact = false }) {
  if (!tier) return null
  const config = {
    high:   { label: 'High fit',   bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200', dot: 'bg-emerald-600' },
    medium: { label: 'Medium fit', bg: 'bg-[#EFF6FF]',    text: 'text-[#1B4FE0]',   border: 'border-[#3D7BFF]/20',  dot: 'bg-[#3D7BFF]'    },
    low:    { label: 'Low fit',    bg: 'bg-[#F5F5F4]',   text: 'text-[#6B7280]',   border: 'border-[#D6D3D1]',     dot: 'bg-[#9CA3AF]'   },
  }[tier]
  return (
    <span className={`inline-flex items-center gap-1.5 ${compact ? 'px-1.5 py-0.5 text-[9px]' : 'px-2 py-1 text-[10px]'} rounded-full uppercase tracking-widest font-bold ${config.bg} ${config.text} border ${config.border}`}>
      <span className={`w-1 h-1 rounded-full ${config.dot}`} />
      {config.label}
    </span>
  )
}

// ─── Scanning panel (left sidebar) ───────────────────────────────────────

function ScanningPanel({ elapsedMs }) {
  const phaseIndex = Math.min(SCAN_PHASES.length - 1, Math.floor(elapsedMs / 3500))
  const phase = SCAN_PHASES[phaseIndex]
  return (
    <div className="relative overflow-hidden rounded-xl fl-glass p-4">
      <div className="fl-scan-line" />
      <div className="flex items-start gap-3">
        <div className="relative shrink-0 w-9 h-9 flex items-center justify-center">
          <span className="absolute inset-0 rounded-full bg-[#5BD4FF]/30 fl-radar-ring" />
          <span className="absolute inset-0 rounded-full bg-[#5BD4FF]/30 fl-radar-ring" style={{ animationDelay: '0.7s' }} />
          <span className="absolute inset-0 rounded-full bg-[#5BD4FF]/30 fl-radar-ring" style={{ animationDelay: '1.4s' }} />
          <span className="relative w-2 h-2 rounded-full bg-[#5BD4FF] shadow-[0_0_10px_rgba(91,212,255,0.8)]" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 mb-1">
            <span className="w-1 h-1 rounded-full bg-[#5BD4FF] fl-blink-dot" />
            <p className="text-[9px] uppercase tracking-[0.2em] text-[#3D7BFF] font-bold">Live · {(elapsedMs / 1000).toFixed(1)}s</p>
          </div>
          <p key={phase.label} className="text-[#171717] text-xs font-medium fl-card-reveal">{phase.label}…</p>
          <p key={`${phase.label}-d`} className="text-[#6B7280] text-[11px] mt-0.5 fl-card-reveal" style={{ animationDelay: '60ms' }}>
            {phase.detail}
          </p>
        </div>
      </div>
    </div>
  )
}

// ─── Lead card (center feed row) ──────────────────────────────────────────

// Compact lead row: Apollo / Clay-inspired one-line scannable layout.
function LeadCard({ candidate, index, selected, onSelect, onEnrich, onSendLink, profileUrl, busy, sent }) {
  const e = enrichmentOf(candidate) || {}
  const enriching = isEnriching(candidate) || busy
  const enriched  = isEnriched(candidate)
  const failed    = isFailed(candidate)
  const score = aiScore(candidate)
  const tier = fitTier(score)

  const name = e.founder_names || candidate.name || 'Untitled'
  const company = e.founder_names ? candidate.name : null
  const domain = candidate.url ? candidate.url.replace(/^https?:\/\//, '').replace(/\/$/, '') : null

  // Score chip color
  const scoreChip = score == null
    ? { bg: 'var(--db-surface-up)', fg: 'var(--db-sub-dim)', label: '–' }
    : tier === 'high'   ? { bg: '#DCFCE7', fg: '#0E7C40', label: Math.round(score) }
    : tier === 'medium' ? { bg: '#EFF6FF', fg: '#1B4FE0', label: Math.round(score) }
    : { bg: 'var(--db-surface-up)', fg: 'var(--db-sub)', label: Math.round(score) }

  return (
    <button
      onClick={() => onSelect(index)}
      className={`group w-full flex items-center gap-3 px-4 py-3 text-left transition-colors ${selected ? '' : 'hover:bg-[#FAFAF9]'}`}
      style={{
        background: selected ? 'var(--db-accent-soft)' : 'transparent',
        borderBottom: '1px solid var(--db-hairline)',
        borderLeft: `3px solid ${selected ? '#3D7BFF' : 'transparent'}`,
      }}
    >
      {/* Avatar */}
      <Avatar size="sm" name={name} />

      {/* Name + role */}
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-2 min-w-0">
          <p className="text-[14px] font-semibold text-[#171717] truncate">{name}</p>
          {e.founder_names && (
            <span className="text-[11px] text-[#6B7280] whitespace-nowrap shrink-0">Founder</span>
          )}
        </div>
        <p className="text-[12px] text-[#6B7280] truncate">
          {company || domain || candidate.description?.slice(0, 70) || '–'}
        </p>
      </div>

      {/* Domain / inline links: hidden on small screens */}
      <div className="hidden md:flex items-center gap-2 text-[#9CA3AF] shrink-0" onClick={(ev) => ev.stopPropagation()}>
        {candidate.url && (
          <a href={candidate.url} target="_blank" rel="noreferrer"
             className="hover:text-[#1B4FE0] transition-colors" title={candidate.url}>
            <Globe className="w-3.5 h-3.5" />
          </a>
        )}
        {e.linkedin_url && (
          <a href={e.linkedin_url} target="_blank" rel="noreferrer"
             className="hover:text-[#1B4FE0] transition-colors" title="LinkedIn">
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        )}
        {e.work_email && (
          <a href={`mailto:${e.work_email}`}
             className="hover:text-[#1B4FE0] transition-colors" title={e.work_email}>
            <Mail className="w-3.5 h-3.5" />
          </a>
        )}
      </div>

      {/* Score chip */}
      <span
        className="inline-flex items-center justify-center rounded-full px-2 py-0.5 shrink-0 tabular-nums"
        style={{
          background: scoreChip.bg, color: scoreChip.fg,
          fontSize: 12, fontWeight: 700, minWidth: 36,
        }}
        title={tier ? `${tier} fit` : 'Not scored'}
      >
        {scoreChip.label}
      </span>

      {/* Status dot */}
      <span className="hidden lg:flex items-center gap-1.5 shrink-0 w-[88px]">
        {sent ? (
          <>
            <span className="w-1.5 h-1.5 rounded-full" style={{ background: '#3D7BFF' }} />
            <span className="text-[11.5px] text-[#1B4FE0] font-medium">Contacted</span>
          </>
        ) : enriched ? (
          <>
            <span className="w-1.5 h-1.5 rounded-full" style={{ background: '#16A34A' }} />
            <span className="text-[11.5px] text-emerald-700 font-medium">Enriched</span>
          </>
        ) : enriching ? (
          <>
            <Loader2 className="w-3 h-3 animate-spin text-[#6B7280]" />
            <span className="text-[11.5px] text-[#6B7280]">Enriching</span>
          </>
        ) : failed ? (
          <>
            <span className="w-1.5 h-1.5 rounded-full" style={{ background: '#DC2626' }} />
            <span className="text-[11.5px] text-red-600 font-medium">Failed</span>
          </>
        ) : (
          <>
            <span className="w-1.5 h-1.5 rounded-full" style={{ background: 'var(--db-hairline-hi)' }} />
            <span className="text-[11.5px] text-[#6B7280]">New</span>
          </>
        )}
      </span>

      {/* Quick actions: visible on hover or focus */}
      <div className="flex items-center gap-1 shrink-0" onClick={(ev) => ev.stopPropagation()}>
        <RowAction
          onClick={() => onEnrich(index)}
          disabled={enriching || enriched}
          title={enriched ? 'Already enriched' : failed ? 'Retry enrichment' : 'Enrich lead'}
          icon={enriching ? Loader2 : failed ? AlertCircle : Zap}
          spinning={enriching}
        />
        <RowAction
          onClick={() => onSendLink(index)}
          disabled={!profileUrl || sent}
          title={sent ? 'Already contacted' : profileUrl ? 'Send RMN link' : 'Set username to enable outreach'}
          icon={Send}
          primary
        />
        <RowAction
          onClick={() => {}}
          title="More"
          icon={MoreHorizontal}
        />
      </div>
    </button>
  )
}

function RowAction({ onClick, disabled, title, icon: Icon, spinning, primary }) {
  const base = 'inline-flex items-center justify-center w-8 h-8 rounded-md transition-all'
  if (primary) {
    return (
      <button
        onClick={onClick}
        disabled={disabled}
        title={title}
        className={`${base}`}
        style={{
          background: disabled ? 'var(--db-surface-up)' : '#3D7BFF',
          color: disabled ? 'var(--db-sub-dim)' : '#FFFFFF',
          cursor: disabled ? 'not-allowed' : 'pointer',
        }}
        onMouseOver={(e) => { if (!disabled) e.currentTarget.style.background = '#1B4FE0' }}
        onMouseOut={(e) => { if (!disabled) e.currentTarget.style.background = '#3D7BFF' }}
      >
        <Icon className={`w-3.5 h-3.5 ${spinning ? 'animate-spin' : ''}`} strokeWidth={2} />
      </button>
    )
  }
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      title={title}
      className={base}
      style={{
        color: disabled ? 'var(--db-hairline-hi)' : 'var(--db-sub)',
        background: 'transparent',
        cursor: disabled ? 'not-allowed' : 'pointer',
      }}
      onMouseOver={(e) => { if (!disabled) { e.currentTarget.style.background = 'var(--db-surface-up)'; e.currentTarget.style.color = 'var(--db-ink)' } }}
      onMouseOut={(e) => { if (!disabled) { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'var(--db-sub)' } }}
    >
      <Icon className={`w-3.5 h-3.5 ${spinning ? 'animate-spin' : ''}`} strokeWidth={2} />
    </button>
  )
}

// ─── Top action bar ───────────────────────────────────────────────────────

function TopActionBar({
  candidates, filter, setFilter, sort, setSort,
  onEnrichAll, onSendAll, onExport, bulkEnriching,
  hasEmails, profileUrl, quota,
}) {
  const counts = useMemo(() => ({
    total: candidates.length,
    enriched: candidates.filter(isEnriched).length,
    high: candidates.filter((c) => fitTier(aiScore(c)) === 'high').length,
  }), [candidates])

  // Each tab has its own colour identity so the row reads at a glance:
  // slate=neutral, emerald=hot leads, cobalt=enriched/brand, violet=outreach state.
  const tabs = [
    {
      id: 'all',      label: 'All',       count: counts.total,
      dot: '#94A3B8', activeBg: '#F1F5F9', activeText: '#0F172A', activeCountBg: '#E2E8F0', activeCountText: '#475569',
    },
    {
      id: 'high',     label: 'High fit',  count: counts.high,
      dot: '#10B981', activeBg: '#ECFDF5', activeText: '#065F46', activeCountBg: '#D1FAE5', activeCountText: '#047857',
    },
    {
      id: 'enriched', label: 'Enriched',  count: counts.enriched,
      dot: '#3D7BFF', activeBg: '#EFF6FF', activeText: '#1B4FE0', activeCountBg: '#DBEAFE', activeCountText: '#1D4ED8',
    },
    {
      id: 'sent',     label: 'Contacted',
      dot: '#A78BFA', activeBg: '#F5F3FF', activeText: '#6D28D9', activeCountBg: '#EDE9FE', activeCountText: '#7C3AED',
    },
  ]

  return (
    <div className="flex items-center justify-between gap-3 mb-3 flex-wrap">
      {/* Left: segmented tabs (colour-coded) */}
      <div
        className="inline-flex items-center p-1 rounded-lg"
        style={{ background: 'var(--db-surface-up)', border: '1px solid var(--db-hairline)' }}
      >
        {tabs.map((t) => {
          const isActive = filter === t.id
          return (
            <button
              key={t.id}
              onClick={() => setFilter(t.id)}
              className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 transition-all"
              style={{
                background: isActive ? t.activeBg : 'transparent',
                color:      isActive ? t.activeText : 'var(--db-sub)',
                fontSize: 12, fontWeight: isActive ? 600 : 500,
                boxShadow: isActive ? `0 1px 2px ${t.dot}33` : 'none',
              }}
              onMouseOver={(e) => { if (!isActive) e.currentTarget.style.color = t.activeText }}
              onMouseOut={(e)  => { if (!isActive) e.currentTarget.style.color = 'var(--db-sub)' }}
            >
              <span
                aria-hidden
                style={{
                  width: 6, height: 6, borderRadius: 999,
                  background: t.dot,
                  boxShadow: isActive ? `0 0 6px ${t.dot}88` : 'none',
                  transition: 'box-shadow 200ms ease',
                }}
              />
              {t.label}
              {typeof t.count === 'number' && (
                <span
                  className="tabular-nums px-1.5 rounded"
                  style={{
                    background: isActive ? t.activeCountBg : 'transparent',
                    color:      isActive ? t.activeCountText : 'var(--db-sub-dim)',
                    fontSize: 11, fontWeight: 600,
                  }}
                >
                  {t.count}
                </span>
              )}
            </button>
          )
        })}
      </div>

      {/* Right: sort + quota + actions */}
      <div className="flex items-center gap-1.5">
        <button
          onClick={() => setSort(sort === 'score' ? 'order' : 'score')}
          title={sort === 'score' ? 'Sorting by AI score' : 'Sort by AI score'}
          className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 transition-colors"
          style={{
            background: sort === 'score' ? 'rgba(61,123,255,0.12)' : 'var(--db-surface)',
            color:      sort === 'score' ? 'var(--db-accent)' : 'var(--db-sub)',
            border:     `1px solid ${sort === 'score' ? 'rgba(61,123,255,0.35)' : 'var(--db-hairline)'}`,
            fontSize: 12, fontWeight: 500,
          }}
        >
          <ArrowUpDown className="w-3.5 h-3.5" strokeWidth={2} />
          Score
        </button>

        {quota && (
          <span
            title={`Free plan: ${quota.used}/${quota.limit} enrichments used`}
            className="inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 tabular-nums"
            style={{
              background:
                quota.remaining === 0     ? '#FEF2F2'
                : quota.remaining <= 2    ? '#EFF6FF'
                : 'var(--db-surface-up)',
              color:
                quota.remaining === 0     ? '#DC2626'
                : quota.remaining <= 2    ? '#3D7BFF'
                : 'var(--db-sub)',
              border: `1px solid ${
                quota.remaining === 0     ? '#FCA5A5'
                : quota.remaining <= 2    ? '#3D7BFF33'
                : 'var(--db-hairline)'
              }`,
              fontSize: 12, fontWeight: 500,
            }}
          >
            <Zap className="w-3 h-3" strokeWidth={2} />
            {quota.remaining}/{quota.limit}
          </span>
        )}

        <div className="w-px h-5" style={{ background: 'var(--db-hairline)', margin: '0 4px' }} />

        <ToolButton
          onClick={onEnrichAll}
          disabled={candidates.length === 0 || bulkEnriching || (quota && quota.remaining === 0)}
          icon={bulkEnriching ? Loader2 : Zap}
          spinning={bulkEnriching}
          title="Enrich all"
          label="Enrich"
        />
        <ToolButton
          onClick={onExport}
          disabled={candidates.length === 0}
          icon={FileSpreadsheet}
          title="Export to xlsx"
          label="Export"
        />
        <ToolButton
          onClick={onSendAll}
          disabled={!hasEmails || !profileUrl}
          icon={Megaphone}
          title="Send campaign to enriched leads"
          label="Send campaign"
          primary
        />
      </div>
    </div>
  )
}

function ToolButton({ onClick, disabled, icon: Icon, spinning, title, label, primary }) {
  const base = 'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 transition-all'
  if (primary) {
    return (
      <button
        onClick={onClick}
        disabled={disabled}
        title={title}
        className={base}
        style={{
          background: disabled ? 'var(--db-surface-up)' : '#3D7BFF',
          color: disabled ? 'var(--db-sub-dim)' : '#FFFFFF',
          fontSize: 12, fontWeight: 600,
          border: `1px solid ${disabled ? 'var(--db-hairline)' : '#1B4FE0'}`,
          cursor: disabled ? 'not-allowed' : 'pointer',
        }}
        onMouseOver={(e) => { if (!disabled) e.currentTarget.style.background = '#1B4FE0' }}
        onMouseOut={(e) => { if (!disabled) e.currentTarget.style.background = '#3D7BFF' }}
      >
        <Icon className={`w-3.5 h-3.5 ${spinning ? 'animate-spin' : ''}`} strokeWidth={2} />
        {label}
      </button>
    )
  }
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      title={title}
      className={base}
      style={{
        background: 'var(--db-surface)',
        color: disabled ? 'var(--db-sub-dim)' : 'var(--db-ink)',
        fontSize: 12, fontWeight: 500,
        border: `1px solid var(--db-hairline)`,
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.6 : 1,
      }}
      onMouseOver={(e) => { if (!disabled) { e.currentTarget.style.borderColor = '#3D7BFF80'; e.currentTarget.style.color = '#3D7BFF' } }}
      onMouseOut={(e) => { if (!disabled) { e.currentTarget.style.borderColor = 'var(--db-hairline)'; e.currentTarget.style.color = 'var(--db-ink)' } }}
    >
      <Icon className={`w-3.5 h-3.5 ${spinning ? 'animate-spin' : ''}`} strokeWidth={2} />
      {label}
    </button>
  )
}

// ─── Insight drawer ───────────────────────────────────────────────────────

function InsightDrawer({ candidate, onClose, profileUrl, onSendLink, candidateIndex }) {
  if (!candidate) return null
  const e = enrichmentOf(candidate) || {}
  const score = aiScore(candidate)
  const tier = fitTier(score)
  const reasons = whyMatched(candidate)
  const desc = candidate.description || ''
  const hiring  = /hir(e|ing)/i.test(desc)
  const funding = /series|seed|raised|funding|round/i.test(desc)
  const launching = /launched|shipped|build|building/i.test(desc)

  const aiSuggestion = `Hi ${(e.founder_names || candidate.name || 'there').split(/\s+/)[0]}, saw what you're building at ${candidate.name || 'your company'}${
    funding ? ' off the back of your recent raise' : ''
  }${hiring ? ", and noticed you're hiring" : ''}. ${reasons[0] ? `I think there's a real overlap here, ${reasons[0].toLowerCase()}. ` : ''}Mind if I send over a 60-second AI intro you can ping back?`

  return (
    <aside className="fl-drawer fl-glass-strong h-full flex flex-col rounded-2xl overflow-hidden">
      {/* Top */}
      <div className="px-5 py-4 border-b border-[#E7E5E4]">
        <div className="flex items-start justify-between gap-3 mb-4">
          <p className="text-[10px] uppercase tracking-[0.2em] text-[#3D7BFF] font-bold">Lead intelligence</p>
          <button onClick={onClose} className="text-[#6B7280] hover:text-[#0B0B0B] p-1 -m-1" title="Close">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="flex items-start gap-3">
          <Avatar size="lg" name={e.founder_names || candidate.name} />
          <div className="min-w-0 flex-1">
            <p className="text-[#171717] text-lg font-semibold leading-tight truncate">
              {e.founder_names || candidate.name || '(no name)'}
            </p>
            <p className="text-[#6B7280] text-sm truncate">
              <Briefcase className="w-3 h-3 inline mr-1 -mt-0.5" />
              Founder · {candidate.name}
            </p>
            <div className="mt-2 flex items-center gap-2 text-[#6B7280]">
              {candidate.url && (
                <a href={candidate.url} target="_blank" rel="noreferrer" className="hover:text-[#1B4FE0]">
                  <Globe className="w-4 h-4" />
                </a>
              )}
              {e.linkedin_url && (
                <a href={e.linkedin_url} target="_blank" rel="noreferrer" className="hover:text-[#1B4FE0]">
                  <ExternalLink className="w-4 h-4" />
                </a>
              )}
              {e.work_email && (
                <a href={`mailto:${e.work_email}`} className="hover:text-[#1B4FE0]">
                  <Mail className="w-4 h-4" />
                </a>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Scroll content */}
      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
        {/* Score */}
        <section>
          <p className="text-[10px] uppercase tracking-widest font-bold text-[#6B7280] mb-3">AI match score</p>
          <div className="flex items-center gap-4">
            <CircularScore value={score} size={80} stroke={5} />
            <div>
              {tier ? <FitBadge tier={tier} /> : <span className="text-[#6B7280] text-sm">Not scored yet</span>}
              <p className="text-[#6B7280] text-xs mt-2 max-w-[230px]">
                {tier === 'high'   ? 'Strong signals match your prompt. Prioritize outreach.'
                  : tier === 'medium' ? 'Some overlap. Worth a check before reaching out.'
                  : tier === 'low'    ? 'Weak signal. Likely skippable.'
                  : 'Enrich this lead to generate an AI verdict.'}
              </p>
            </div>
          </div>
        </section>

        {/* Why */}
        {reasons.length > 0 && (
          <section>
            <p className="text-[10px] uppercase tracking-widest font-bold text-[#6B7280] mb-2">Why this is a good match</p>
            <ul className="space-y-1.5">
              {reasons.map((r) => (
                <li key={r} className="flex items-start gap-2 text-sm text-[#171717]">
                  <Check className="w-3.5 h-3.5 text-emerald-600 mt-0.5 shrink-0" />
                  <span>{r}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Company summary */}
        {candidate.description && (
          <section>
            <p className="text-[10px] uppercase tracking-widest font-bold text-[#6B7280] mb-2">Company summary</p>
            <p className="text-sm text-[#171717]/90 leading-relaxed">{candidate.description}</p>
          </section>
        )}

        {/* Signals */}
        <section className="grid grid-cols-3 gap-2">
          {[
            { label: 'Activity',   on: launching, copy: launching ? 'Shipping new product' : 'Quiet recently' },
            { label: 'Hiring',     on: hiring,    copy: hiring    ? 'Open roles posted'    : 'No hiring signal' },
            { label: 'Funding',    on: funding,   copy: funding   ? 'Recently funded'      : 'No funding signal' },
          ].map((s) => (
            <div key={s.label} className={`rounded-xl p-3 border ${s.on ? 'bg-[#3D7BFF]/10 border-[#3D7BFF]/25' : 'bg-[#FAFAF9] border-[#E7E5E4]'}`}>
              <p className="text-[9px] uppercase tracking-widest font-bold text-[#6B7280] mb-1">{s.label}</p>
              <p className={`text-[11px] leading-snug ${s.on ? 'text-[#171717]' : 'text-[#6B7280]/70'}`}>{s.copy}</p>
            </div>
          ))}
        </section>

        {/* AI outreach suggestion */}
        <section>
          <p className="text-[10px] uppercase tracking-widest font-bold text-[#6B7280] mb-2 flex items-center gap-1.5">
            <Wand2 className="w-3 h-3 text-[#3D7BFF]" /> AI outreach suggestion
          </p>
          <div className="rounded-xl bg-[#FAFAF9] border border-[#E7E5E4] p-3 text-sm text-[#171717]/90 leading-relaxed">
            {aiSuggestion}
          </div>
        </section>
      </div>

      {/* CTA */}
      <div className="px-5 py-4 border-t border-[#E7E5E4] bg-[#FAFAF9]">
        <button
          onClick={() => onSendLink(candidateIndex)}
          disabled={!profileUrl}
          className="fl-glow-cta w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#3D7BFF] hover:bg-[#1B4FE0] disabled:bg-[#F5F5F4] disabled:text-[#6B7280] text-white font-semibold text-sm px-4 py-3 transition-colors"
        >
          <Wand2 className="w-4 h-4" />
          Generate personalized email
        </button>
        <p className="text-[10px] text-[#6B7280] text-center mt-2">
          Opens your mail client pre-filled with the suggestion above + your RMN link.
        </p>
      </div>
    </aside>
  )
}

// ─── Left sidebar ─────────────────────────────────────────────────────────

function LeftSidebar({
  objective, setObjective, profileUrl, submitting,
  activeSearch, elapsedMs, error, onSubmit, onNewSearch,
  history, onLoadHistory,
}) {
  return (
    <aside className="flex flex-col gap-3 min-w-0 h-full overflow-y-auto pr-1">
      {/* Session card */}
      <div
        className="rounded-2xl p-4"
        style={{ background: 'var(--db-surface)', border: '1px solid var(--db-hairline)' }}
      >
        <form onSubmit={onSubmit}>
          <div className="flex items-center justify-between gap-2 mb-2">
            <p style={{
              color: 'var(--db-sub-dim)', fontSize: 11, fontWeight: 700,
              letterSpacing: '0.10em', textTransform: 'uppercase',
            }}>
              Search session
            </p>
            {activeSearch && (
              <button
                type="button"
                onClick={onNewSearch}
                className="inline-flex items-center gap-1 transition-colors"
                style={{ color: 'var(--db-sub)', fontSize: 11 }}
                onMouseOver={(e) => (e.currentTarget.style.color = '#3D7BFF')}
                onMouseOut={(e) => (e.currentTarget.style.color = 'var(--db-sub)')}
              >
                <Plus className="w-3 h-3" /> New
              </button>
            )}
          </div>
          <textarea
            value={objective}
            onChange={(e) => setObjective(e.target.value)}
            placeholder="Describe your ideal lead…"
            rows={3}
            className="w-full rounded-xl px-3 py-2.5 outline-none resize-none transition-colors"
            style={{
              background: 'var(--db-surface-up)',
              border: '1px solid var(--db-hairline)',
              color: 'var(--db-ink)', fontSize: 13,
            }}
            onFocus={(e) => (e.currentTarget.style.borderColor = '#3D7BFF')}
            onBlur={(e) => (e.currentTarget.style.borderColor = 'var(--db-hairline)')}
          />
          <button
            type="submit"
            disabled={!objective.trim() || submitting}
            className="mt-2.5 w-full inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 transition-colors"
            style={{
              background: !objective.trim() || submitting ? 'var(--db-surface-up)' : '#3D7BFF',
              color: !objective.trim() || submitting ? 'var(--db-sub-dim)' : '#FFFFFF',
              fontSize: 12, fontWeight: 600,
              border: `1px solid ${!objective.trim() || submitting ? 'var(--db-hairline)' : '#1B4FE0'}`,
            }}
            onMouseOver={(e) => { if (objective.trim() && !submitting) e.currentTarget.style.background = '#1B4FE0' }}
            onMouseOut={(e) => { if (objective.trim() && !submitting) e.currentTarget.style.background = '#3D7BFF' }}
          >
            {submitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
            Find leads
          </button>
        </form>

        {profileUrl ? (
          <p className="mt-2 truncate" style={{ color: 'var(--db-sub-dim)', fontSize: 11 }}>
            Outreach via <span style={{ color: 'var(--db-ink)' }}>{profileUrl.replace(/^https?:\/\//, '')}</span>
          </p>
        ) : (
          <p className="mt-2" style={{ color: 'var(--db-sub-dim)', fontSize: 11 }}>
            <Link to="/edit-profile" style={{ color: '#3D7BFF' }} className="hover:underline">Set your username</Link> to enable outreach.
          </p>
        )}
        {error && <p className="mt-2" style={{ color: '#DC2626', fontSize: 12 }}>{error}</p>}
      </div>

      {/* Live scanning panel: only while running */}
      {activeSearch && (activeSearch.status === 'running' || activeSearch.status === 'pending') && (
        <div
          className="rounded-2xl p-3"
          style={{ background: 'var(--db-surface)', border: '1px solid var(--db-hairline)' }}
        >
          <ScanningPanel elapsedMs={elapsedMs} />
        </div>
      )}

      {/* Nav */}
      <div
        className="rounded-2xl overflow-hidden"
        style={{ background: 'var(--db-surface)', border: '1px solid var(--db-hairline)' }}
      >
        {SIDEBAR_NAV.map((item, i) => {
          const Icon = item.icon
          const isPast = item.id === 'searches'
          return (
            <div key={item.id}>
              <button
                className={`w-full flex items-center justify-between px-4 py-2.5 text-xs font-medium text-[#171717] hover:bg-[#FAFAF9] transition-colors ${
                  i !== 0 ? 'border-t border-[#E7E5E4]' : ''
                }`}
              >
                <span className="inline-flex items-center gap-2.5">
                  <Icon className="w-3.5 h-3.5 text-[#6B7280]" />
                  {item.label}
                </span>
                {isPast ? (
                  <span className="text-[10px] text-[#6B7280] tabular-nums">{history.length}</span>
                ) : (
                  <ChevronRight className="w-3 h-3 text-[#6B7280]/60" />
                )}
              </button>
              {isPast && history.length > 0 && (
                <div className="bg-[#FAFAF9] border-t border-[#E7E5E4]">
                  {history.slice(0, 6).map((h) => {
                    const active = activeSearch?.findall_id === h.findall_id
                    return (
                      <button
                        key={h.id}
                        onClick={() => onLoadHistory(h)}
                        className={`w-full text-left px-4 py-2 hover:bg-[#FAFAF9] border-t border-[#E7E5E4] transition-colors ${active ? 'bg-[#F5F5F4]' : ''}`}
                      >
                        <p className="text-[11px] text-[#171717] line-clamp-1">{h.objective}</p>
                        <div className="flex items-center gap-1.5 mt-0.5 text-[10px] text-[#6B7280]">
                          <Clock className="w-2.5 h-2.5" />
                          {h.created_at ? new Date(h.created_at).toLocaleDateString() : '–'}
                          <span className="ml-auto">
                            {h.status === 'completed' ? `${h.candidates?.length || 0} leads` : h.status}
                          </span>
                        </div>
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </aside>
  )
}

// ─── Skeleton card while loading ──────────────────────────────────────────

function SkeletonCard({ index }) {
  return (
    <div
      className="flex items-center gap-3 px-4 py-3 fl-card-reveal"
      style={{
        animationDelay: `${index * 70}ms`,
        borderBottom: '1px solid var(--db-hairline)',
        borderLeft: '3px solid transparent',
      }}
    >
      <div className="w-8 h-8 rounded-full bg-[#F5F5F4]" />
      <div className="flex-1 space-y-1.5 min-w-0">
        <div className="h-3 w-2/3 rounded fl-shimmer" />
        <div className="h-2.5 w-1/3 rounded fl-shimmer opacity-70" />
      </div>
      <div className="hidden md:flex gap-1.5 shrink-0">
        <div className="w-3 h-3 rounded-full bg-[#F5F5F4]" />
        <div className="w-3 h-3 rounded-full bg-[#F5F5F4]" />
      </div>
      <div className="h-5 w-9 rounded-full bg-[#F5F5F4] shrink-0" />
      <div className="hidden lg:block h-3 w-16 rounded fl-shimmer opacity-70 shrink-0" />
      <div className="flex gap-1 shrink-0">
        <div className="w-8 h-8 rounded-md bg-[#F5F5F4]" />
        <div className="w-8 h-8 rounded-md bg-[#EFF6FF]" />
        <div className="w-8 h-8 rounded-md bg-[#F5F5F4]" />
      </div>
    </div>
  )
}

// ─── Main page ────────────────────────────────────────────────────────────

export default function FindLeads() {
  const { user } = useAuth()
  const [objective, setObjective] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [activeSearch, setActiveSearch] = useState(null)
  const [history, setHistory] = useState([])
  const [profile, setProfile] = useState(null)
  const [error, setError] = useState(null)
  const [elapsedMs, setElapsedMs] = useState(0)
  const [bulkEnriching, setBulkEnriching] = useState(false)
  const [sentSet, setSentSet] = useState(() => new Set())
  const [selectedIdx, setSelectedIdx] = useState(null)
  const [filter, setFilter] = useState('all')
  const [sort, setSort] = useState('order')
  const [enrichQuota, setEnrichQuota] = useState({ used: 0, limit: FREE_ENRICHMENT_LIMIT, remaining: FREE_ENRICHMENT_LIMIT })

  const pollTimer = useRef(null)
  const tickTimer = useRef(null)
  const activeSearchRef = useRef(null)
  useEffect(() => { activeSearchRef.current = activeSearch }, [activeSearch])

  const profileUrl = useMemo(
    () => (profile?.username ? `${window.location.origin}/${profile.username}` : null),
    [profile],
  )

  const refreshQuota = useMemo(() => async () => {
    if (!user) return
    try {
      const q = await getEnrichQuota(user.id)
      setEnrichQuota(q)
    } catch (err) { console.error('quota fetch failed', err) }
  }, [user])

  useEffect(() => {
    if (!user) return
    supabase.from('profiles').select('username, display_name').eq('id', user.id).single()
      .then(({ data }) => setProfile(data))
    getFindLeadsHistory(user.id).then((r) => setHistory(r.searches || [])).catch(console.error)
    // refreshQuota is async; its setState fires only after await, not synchronously.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    refreshQuota().catch(console.error)
  }, [user, refreshQuota])

  const stopTimers = () => {
    if (pollTimer.current) clearInterval(pollTimer.current)
    if (tickTimer.current) clearInterval(tickTimer.current)
    pollTimer.current = null
    tickTimer.current = null
  }
  useEffect(() => () => stopTimers(), [])

  const beginPolling = (search) => {
    stopTimers()
    // eslint-disable-next-line react-hooks/purity
    const startTs = performance.now()
    setElapsedMs(0)
    tickTimer.current = setInterval(() => setElapsedMs(performance.now() - startTs), 500)
    pollTimer.current = setInterval(async () => {
      try {
        const updated = await pollFindLeadsStatus(search.findall_id)
        setActiveSearch(updated)
        if (updated.status === 'completed' || updated.status === 'failed') {
          stopTimers()
          const fresh = await getFindLeadsHistory(user.id)
          setHistory(fresh.searches || [])
        }
      } catch (err) { console.error(err) }
    }, POLL_INTERVAL_MS)
  }

  const submit = async (e) => {
    e?.preventDefault?.()
    if (!user || !objective.trim() || submitting) return
    setError(null); setSubmitting(true); setSelectedIdx(null); setSentSet(new Set())
    try {
      const search = await startFindLeadsSearch({ userId: user.id, objective: objective.trim() })
      setActiveSearch(search)
      beginPolling(search)
    } catch (err) {
      setError(err.message || 'Failed to start search')
    } finally {
      setSubmitting(false)
    }
  }

  const loadFromHistory = (item) => {
    stopTimers()
    setActiveSearch(item)
    setObjective(item.objective)
    setSentSet(new Set())
    setSelectedIdx(null)
    if (item.status === 'running' || item.status === 'pending') beginPolling(item)
  }
  const newSearch = () => {
    stopTimers()
    setActiveSearch(null); setObjective(''); setError(null)
    setSentSet(new Set()); setSelectedIdx(null)
  }

  const markSent = (i) => setSentSet((prev) => {
    if (prev.has(i)) return prev
    const next = new Set(prev); next.add(i); return next
  })

  const handleEnrich = async (index) => {
    const search = activeSearchRef.current
    if (!search) return
    try {
      const { search: updated } = await enrichCandidate({
        findallId: search.findall_id, candidateIndex: index,
      })
      if (updated) setActiveSearch(updated)
      refreshQuota()
      const runId = updated?.candidates?.[index]?.enrichment?.task_run_id
      if (!runId) return
      const start = performance.now()
      while (performance.now() - start < 180_000) {
        await new Promise((r) => setTimeout(r, ENRICH_POLL_INTERVAL_MS))
        const poll = await pollEnrichStatus({ findallId: search.findall_id, taskRunId: runId })
        if (poll.search) setActiveSearch(poll.search)
        if (poll.status === 'completed' || poll.status === 'failed') {
          refreshQuota()
          return
        }
      }
    } catch (err) {
      // Surface 429 (quota hit) as a banner; other errors stay in console.
      const msg = err?.message || ''
      if (msg.includes('429')) {
        setError(`You've used all ${FREE_ENRICHMENT_LIMIT} free enrichments. Upgrade to continue.`)
        refreshQuota()
      } else {
        console.error('enrich error', err)
      }
    }
  }

  const handleEnrichWrapped = async (i) => {
    setBulkEnriching(true)
    try { await handleEnrich(i) } finally { setBulkEnriching(false) }
  }
  const handleEnrichAll = async () => {
    const search = activeSearchRef.current
    if (!search?.candidates) return
    setBulkEnriching(true)
    try {
      for (let i = 0; i < search.candidates.length; i++) {
        const fresh = activeSearchRef.current
        if (!isEnriched(fresh?.candidates?.[i])) await handleEnrich(i)
      }
    } finally { setBulkEnriching(false) }
  }

  const sendLink = (index) => {
    const search = activeSearchRef.current
    const c = search?.candidates?.[index]
    if (!c || !profileUrl) return
    const e = enrichmentOf(c) || {}
    window.open(buildOutreachMailto({
      email: e.work_email,
      leadName: e.founder_names || c.name,
      profileUrl,
      profileName: profile?.display_name,
    }))
    markSent(index)
  }
  const sendAll = () => {
    const search = activeSearchRef.current
    if (!search?.candidates || !profileUrl) return
    const emails = search.candidates.map((c) => enrichmentOf(c)?.work_email).filter(Boolean)
    if (emails.length === 0) return
    window.open(buildBulkMailto({ emails, profileUrl, profileName: profile?.display_name }))
    search.candidates.forEach((c, i) => { if (enrichmentOf(c)?.work_email) markSent(i) })
  }
  const exportXlsx = () => downloadXlsx(activeSearch?.candidates || [], activeSearch?.objective)

  // Apply filter + sort while preserving original indices (for callbacks).
  const visible = useMemo(() => {
    const all = (activeSearch?.candidates || []).map((c, i) => ({ c, i }))
    let filtered = all
    if (filter === 'high')     filtered = all.filter(({ c }) => fitTier(aiScore(c)) === 'high')
    if (filter === 'enriched') filtered = all.filter(({ c }) => isEnriched(c))
    if (filter === 'sent')     filtered = all.filter(({ i }) => sentSet.has(i))
    if (sort === 'score') {
      filtered = [...filtered].sort((a, b) => (aiScore(b.c) ?? -1) - (aiScore(a.c) ?? -1))
    }
    return filtered
  }, [activeSearch, filter, sort, sentSet])

  const selectedCandidate = selectedIdx != null ? activeSearch?.candidates?.[selectedIdx] : null
  const hasEmails = (activeSearch?.candidates || []).some((c) => enrichmentOf(c)?.work_email)

  return (
    <div
      data-page="find-leads"
      className="relative h-full flex flex-col overflow-hidden"
      style={{ background: 'var(--db-canvas)', color: 'var(--db-ink)' }}
    >
      <main
        className="flex-1 min-h-0 w-full overflow-hidden mx-auto"
        style={{
          maxWidth: activeSearch ? 1440 : 1024,
          // Workspace mode is height-constrained (3 panels with their
          // own scroll), so don't boost vertical padding; match the
          // horizontal gutter the rest of the dashboard uses.
          paddingLeft:  'clamp(1.5rem, 3vw, 3rem)',
          paddingRight: 'clamp(1.5rem, 3vw, 3rem)',
          paddingTop:    activeSearch ? '1.25rem' : '2.5rem',
          paddingBottom: activeSearch ? '1.25rem' : '3rem',
        }}
      >
          {!activeSearch ? (
            // Idle: centered prompt hero
            <div className="max-w-2xl mx-auto">
              <div className="text-center mb-8">
                <p className="text-[10px] uppercase tracking-[0.2em] text-[#3D7BFF] font-bold mb-3">
                  Lead intelligence · Powered by Reachmenow.app
                </p>
                <h1 className="text-4xl md:text-5xl font-medium leading-tight mb-3 tracking-tight" style={{ fontFamily: SERIF }}>
                  Your AI <span className="italic text-[#3D7BFF]">operator</span> for lead discovery.
                </h1>
                <p className="text-[#6B7280] text-sm">
                  Describe your target in plain English. We'll find, enrich, score, and queue them for outreach.
                </p>
              </div>

              <form onSubmit={submit} className="fl-glass-strong rounded-2xl overflow-hidden focus-within:border-[#3D7BFF]/40">
                <textarea
                  value={objective}
                  onChange={(e) => setObjective(e.target.value)}
                  placeholder="e.g. YC W24 founders building B2B SaaS for marketing teams"
                  rows={3}
                  className="w-full bg-transparent px-5 py-4 text-base text-[#171717] placeholder:text-[#9CA3AF] outline-none resize-none"
                />
                <div className="flex items-center justify-end px-5 py-3 border-t border-[#E7E5E4] bg-[#FAFAF9]">
                  <button
                    type="submit"
                    disabled={!objective.trim() || submitting}
                    className="fl-glow-cta inline-flex items-center gap-2 bg-[#3D7BFF] hover:bg-[#1B4FE0] disabled:bg-[#F5F5F4] disabled:text-[#6B7280] disabled:shadow-none text-white font-semibold text-sm rounded-full px-5 py-2.5 transition-colors"
                  >
                    {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                    {submitting ? 'Starting…' : 'Find leads'}
                  </button>
                </div>
              </form>

              <div className="mt-4 flex flex-wrap gap-2 justify-center">
                {SUGGESTED_PROMPTS.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setObjective(p)}
                    className="text-xs text-[#6B7280] hover:text-[#0B0B0B] bg-[#FAFAF9] hover:bg-[#EBEBEA] border border-[#E7E5E4] rounded-full px-3 py-1.5 transition-colors"
                  >
                    {p}
                  </button>
                ))}
              </div>

              {error && (
                <div className="mt-4 text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-4 py-3">
                  {error}
                </div>
              )}

              {history.length > 0 && (
                <div className="mt-10 w-full">
                  <p className="text-[10px] uppercase tracking-widest font-bold text-[#6B7280] mb-3">Recent searches</p>
                  <div className="grid gap-2">
                    {history.slice(0, 5).map((item) => (
                      <button
                        key={item.id}
                        onClick={() => loadFromHistory(item)}
                        className="fl-card p-4 text-left block w-full min-w-0 overflow-hidden"
                      >
                        <p className="text-sm text-[#171717] truncate min-w-0">{item.objective}</p>
                        <p className="text-[11px] text-[#6B7280] mt-1 truncate">
                          {item.status === 'completed' ? `${item.candidates?.length || 0} leads` : item.status}
                          {item.created_at && ` · ${new Date(item.created_at).toLocaleDateString()}`}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            // Active: 3-panel workspace
            <div className={`grid gap-5 ${selectedCandidate ? 'lg:grid-cols-[280px_1fr_400px]' : 'lg:grid-cols-[280px_1fr]'} h-full min-h-0 transition-all duration-300`}>
              <LeftSidebar
                objective={objective} setObjective={setObjective}
                profileUrl={profileUrl} submitting={submitting}
                activeSearch={activeSearch} elapsedMs={elapsedMs}
                error={error} onSubmit={submit} onNewSearch={newSearch}
                history={history} onLoadHistory={loadFromHistory}
              />

              <div className="min-w-0 flex flex-col h-full min-h-0">
                <TopActionBar
                  candidates={activeSearch.candidates || []}
                  filter={filter} setFilter={setFilter}
                  sort={sort} setSort={setSort}
                  onEnrichAll={handleEnrichAll}
                  onSendAll={sendAll}
                  onExport={exportXlsx}
                  bulkEnriching={bulkEnriching}
                  hasEmails={hasEmails}
                  profileUrl={profileUrl}
                  quota={enrichQuota}
                />

                <div
                  className="flex-1 min-h-0 overflow-y-auto rounded-2xl"
                  style={{ background: 'var(--db-surface)', border: '1px solid var(--db-hairline)' }}
                >
                  {/* Header row */}
                  <div
                    className="sticky top-0 z-10 hidden md:flex items-center gap-3 px-4 py-2.5"
                    style={{
                      background: 'var(--db-surface-up)',
                      borderBottom: '1px solid var(--db-hairline)',
                      paddingLeft: 'calc(1rem + 3px)',
                    }}
                  >
                    <div className="w-8" />{/* avatar spacer */}
                    <div className="flex-1 min-w-0">
                      <span style={{ color: 'var(--db-sub-dim)', fontSize: 11, fontWeight: 700, letterSpacing: '0.10em', textTransform: 'uppercase' }}>
                        Lead
                      </span>
                    </div>
                    <div className="hidden md:block w-[60px] shrink-0" />{/* links spacer */}
                    <div className="text-center shrink-0" style={{ minWidth: 36 }}>
                      <span style={{ color: 'var(--db-sub-dim)', fontSize: 11, fontWeight: 700, letterSpacing: '0.10em', textTransform: 'uppercase' }}>
                        Score
                      </span>
                    </div>
                    <div className="hidden lg:block w-[88px] shrink-0">
                      <span style={{ color: 'var(--db-sub-dim)', fontSize: 11, fontWeight: 700, letterSpacing: '0.10em', textTransform: 'uppercase' }}>
                        Status
                      </span>
                    </div>
                    <div className="shrink-0" style={{ minWidth: 110 }}>
                      <span style={{ color: 'var(--db-sub-dim)', fontSize: 11, fontWeight: 700, letterSpacing: '0.10em', textTransform: 'uppercase' }}>
                        Actions
                      </span>
                    </div>
                  </div>

                  {visible.map(({ c, i }) => (
                    <LeadCard
                      key={`${c.url || c.name}-${i}`}
                      candidate={c}
                      index={i}
                      selected={selectedIdx === i}
                      onSelect={setSelectedIdx}
                      onEnrich={handleEnrichWrapped}
                      onSendLink={sendLink}
                      profileUrl={profileUrl}
                      busy={bulkEnriching && !isEnriched(c)}
                      sent={sentSet.has(i)}
                    />
                  ))}

                  {(activeSearch.status === 'running' || activeSearch.status === 'pending') &&
                    Array.from({ length: Math.max(0, SKELETON_COUNT - visible.length) }).map((_, i) => (
                      <SkeletonCard key={`sk-${i}`} index={i} />
                    ))}

                  {activeSearch.status === 'completed' && visible.length === 0 && (
                    <div className="py-16 text-center">
                      <div
                        className="w-10 h-10 rounded-full mx-auto mb-3 flex items-center justify-center"
                        style={{ background: 'var(--db-surface-up)', color: 'var(--db-sub-dim)' }}
                      >
                        <Target className="w-4 h-4" strokeWidth={1.8} />
                      </div>
                      <p style={{ color: 'var(--db-ink)', fontSize: 14, fontWeight: 600 }}>
                        {filter === 'all' ? 'No leads matched' : `No leads under "${filter}"`}
                      </p>
                      <p className="mt-1" style={{ color: 'var(--db-sub)', fontSize: 13 }}>
                        {filter === 'all' ? 'Try loosening the criteria.' : 'Try a different filter.'}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {selectedCandidate && (
                <InsightDrawer
                  candidate={selectedCandidate}
                  candidateIndex={selectedIdx}
                  onClose={() => setSelectedIdx(null)}
                  profileUrl={profileUrl}
                  onSendLink={sendLink}
                />
              )}
            </div>
          )}
      </main>
    </div>
  )
}
