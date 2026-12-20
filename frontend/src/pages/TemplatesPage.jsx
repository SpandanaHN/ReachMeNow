import { Link, useSearchParams } from 'react-router'
import { ExternalLink } from 'lucide-react'
import {
  getTemplate,
  resolveTemplateId,
  getTheme,
  TEMPLATE_CATALOG,
} from '../components/templates'
import { DUMMY_PROFILE } from '../lib/dummyProfile'
import { useSmoothScroll } from '../hooks/useSmoothScroll'

/**
 * Read-only preview of a single template (no chat toggle, no toolbar
 * switcher beyond the template chips). Used as the "open this design
 * full-bleed" surface that the dashboard chooser links into.
 */
export default function TemplatesPage() {
  useSmoothScroll()
  const [params, setParams] = useSearchParams()
  const templateId = resolveTemplateId(params.get('template') || DUMMY_PROFILE.template)
  const Template = getTemplate(templateId)
  const theme = getTheme(templateId)

  const setTemplate = (id) => {
    const next = new URLSearchParams(params)
    next.set('template', id)
    setParams(next, { replace: true })
  }

  return (
    <div className="min-h-screen" style={{ background: theme.canvas }}>
      <div
        className="fixed top-0 left-0 right-0 z-50 h-14 flex items-center justify-between px-6"
        style={{
          background: theme.style === 'dark'
            ? 'rgba(13, 17, 23, 0.92)'
            : 'rgba(255, 255, 255, 0.92)',
          backdropFilter: 'blur(14px)',
          borderBottom: `1px solid ${theme.hairline}`,
        }}
      >
        <Link
          to="/templates"
          className="text-sm font-medium"
          style={{ color: theme.sub, textDecoration: 'none' }}
        >
          ← Back to dashboard
        </Link>
        <div className="flex items-center gap-2">
          {TEMPLATE_CATALOG.map((t) => (
            <button
              key={t.id}
              onClick={() => setTemplate(t.id)}
              className="px-3 py-1.5 rounded-full text-xs font-medium transition-all"
              style={{
                color: t.id === templateId ? '#fff' : theme.sub,
                background: t.id === templateId ? theme.accent : 'transparent',
                border: `1px solid ${t.id === templateId ? theme.accent : theme.hairline}`,
              }}
            >
              {t.name}
            </button>
          ))}
        </div>
        <a
          href={`/${DUMMY_PROFILE.username || 'demo'}`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-2"
          style={{ fontSize: 13, fontWeight: 600, color: theme.accent, textDecoration: 'none' }}
        >
          Open live profile <ExternalLink size={14} strokeWidth={2.2} />
        </a>
      </div>
      <div className="h-14" />
      <Template
        profile={{ ...DUMMY_PROFILE, template: templateId }}
        displayName={DUMMY_PROFILE.display_name}
        avatarUrl={DUMMY_PROFILE.avatar_url}
        bio={DUMMY_PROFILE.bio}
        skills={DUMMY_PROFILE.skills}
        onOpenChat={() => { /* preview-only — no live chat */ }}
      />
    </div>
  )
}
