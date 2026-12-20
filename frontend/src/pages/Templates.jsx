import { useState } from 'react'
import { Link, useOutletContext } from 'react-router'
import { ExternalLink, Check, Loader2 } from 'lucide-react'

import { FONT_SANS as SANS, FONT_SERIF as SERIF } from '../lib/typography'
import { TEMPLATE_CATALOG, resolveTemplateId, getTheme } from '../components/templates'
import { supabase } from '../lib/supabase'

const C = {
  canvas:     'var(--db-canvas)',
  surface:    'var(--db-surface)',
  surfaceUp:  'var(--db-surface-up)',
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
}

/**
 * Dashboard Templates chooser. Three cards, click to set the active
 * template on the operator's profile. The "Preview" link opens the
 * fullscreen template preview at /templates/preview?template=<id>.
 */
export default function Templates() {
  const ctx = useOutletContext() || {}
  const { profile, setProfile } = ctx
  const username = profile?.username
  const activeId = resolveTemplateId(profile?.template)

  const [savingId, setSavingId] = useState(null)

  async function setTemplate(id) {
    if (!profile?.id || id === activeId) return
    setSavingId(id)
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ template: id, updated_at: new Date().toISOString() })
        .eq('id', profile.id)
      if (error) throw error
      if (typeof setProfile === 'function') {
        setProfile({ ...profile, template: id })
      }
    } catch (err) {
      console.error('Failed to update template:', err)
    } finally {
      setSavingId(null)
    }
  }

  return (
    <div className="dashboard-page" style={{ fontFamily: SANS, color: C.ink }}>
      <p
        style={{
          fontSize: 11, fontWeight: 700, color: C.subDim,
          letterSpacing: '0.18em', textTransform: 'uppercase',
          marginBottom: 14,
        }}
      >
        Pick your visual register
      </p>

      <h1
        style={{
          fontFamily: SERIF, fontWeight: 500,
          fontSize: 'clamp(32px, 4vw, 44px)',
          lineHeight: 1.1, letterSpacing: '-0.02em',
          marginBottom: 16,
        }}
      >
        Three templates. <span style={{ fontStyle: 'italic', color: C.accent }}>One link.</span>
      </h1>
      <p style={{ fontSize: 16, color: C.inkSoft, lineHeight: 1.6, maxWidth: 600, marginBottom: 32 }}>
        Same profile data, three distinct visual registers. Pick the one
        that fits your practice and your visitors will see your chosen
        look the moment they land on reachmenow.app/{username || 'you'}.
      </p>

      {username && (
        <div
          style={{
            padding: 16, borderRadius: 12,
            background: C.surfaceUp,
            border: `1px solid ${C.hairline}`,
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            gap: 16, marginBottom: 24,
          }}
        >
          <div>
            <p
              style={{
                fontSize: 10.5, fontWeight: 700, color: C.subDim,
                letterSpacing: '0.18em', textTransform: 'uppercase',
                marginBottom: 4,
              }}
            >
              Your live profile
            </p>
            <a
              href={`/${username}`}
              target="_blank"
              rel="noreferrer"
              style={{
                fontSize: 14, fontWeight: 600, color: C.accent,
                fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                textDecoration: 'none',
              }}
            >
              reachmenow.app/{username}
            </a>
          </div>
          <a
            href={`/${username}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5"
            style={{ fontSize: 12, fontWeight: 600, color: C.sub, textDecoration: 'none' }}
          >
            Open <ExternalLink size={12} strokeWidth={2.2} />
          </a>
        </div>
      )}

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
          gap: 16,
        }}
      >
        {TEMPLATE_CATALOG.map((t) => {
          const theme = getTheme(t.id)
          const isActive = t.id === activeId
          const isSaving = savingId === t.id
          return (
            <div
              key={t.id}
              style={{
                borderRadius: 16,
                background: C.surface,
                border: `1px solid ${isActive ? C.accent : C.hairline}`,
                boxShadow: isActive
                  ? `0 0 0 1px ${C.accent}, 0 8px 24px -12px ${C.accent}55`
                  : '0 1px 2px rgba(15, 23, 42, 0.04), 0 8px 24px -12px rgba(15, 23, 42, 0.10)',
                overflow: 'hidden',
                display: 'flex', flexDirection: 'column',
              }}
            >
              {/* Visual swatch */}
              <div
                style={{
                  height: 168,
                  background: theme.canvas,
                  borderBottom: `1px solid ${C.hairline}`,
                  position: 'relative', overflow: 'hidden',
                  padding: 16,
                  display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
                }}
              >
                <span
                  style={{
                    fontFamily: theme.fontHead,
                    fontSize: 20, fontWeight: theme.style === 'dark' ? 600 : 500,
                    color: theme.ink,
                    letterSpacing: '-0.015em',
                  }}
                >
                  {t.name}
                </span>
                <div style={{ display: 'flex', gap: 6 }}>
                  {t.swatches.map((c, i) => (
                    <span
                      key={i}
                      style={{
                        width: 26, height: 26, borderRadius: 6,
                        background: c,
                        border: `1px solid ${theme.hairlineHi}`,
                      }}
                    />
                  ))}
                </div>
                {isActive && (
                  <span
                    style={{
                      position: 'absolute', top: 12, right: 12,
                      width: 26, height: 26, borderRadius: '50%',
                      background: C.accent, color: '#FFFFFF',
                      display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                    }}
                  >
                    <Check size={14} strokeWidth={2.6} />
                  </span>
                )}
              </div>

              <div style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12, flex: 1 }}>
                <p style={{ fontSize: 13, color: C.inkSoft, lineHeight: 1.55, flex: 1 }}>
                  {t.description}
                </p>
                <p
                  style={{
                    fontSize: 11, fontWeight: 700, color: C.subDim,
                    letterSpacing: '0.14em', textTransform: 'uppercase',
                  }}
                >
                  Tagline · {theme.tagline}
                </p>

                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    onClick={() => setTemplate(t.id)}
                    disabled={isActive || isSaving}
                    style={{
                      flex: 1, padding: '10px 14px', borderRadius: 999,
                      background: isActive ? C.surfaceUp : `linear-gradient(135deg, ${C.accent} 0%, ${C.accentHi} 100%)`,
                      color: isActive ? C.sub : '#FFFFFF',
                      border: isActive ? `1px solid ${C.hairlineHi}` : 'none',
                      fontSize: 13, fontWeight: 600,
                      cursor: isActive || isSaving ? 'default' : 'pointer',
                      display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                    }}
                  >
                    {isSaving
                      ? <><Loader2 size={13} className="animate-spin" /> Saving…</>
                      : isActive
                        ? 'Current'
                        : 'Use this template'}
                  </button>
                  <a
                    href={`/templates/preview?template=${t.id}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5"
                    style={{
                      padding: '10px 14px', borderRadius: 999,
                      background: C.surface, color: C.ink,
                      border: `1px solid ${C.hairlineHi}`,
                      fontSize: 13, fontWeight: 600,
                      textDecoration: 'none',
                    }}
                  >
                    Preview <ExternalLink size={12} strokeWidth={2.2} />
                  </a>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      <div style={{ marginTop: 32 }}>
        <Link
          to="/edit-profile"
          style={{
            fontSize: 13, fontWeight: 600, color: C.accent, textDecoration: 'none',
          }}
        >
          Edit the profile that fills these templates →
        </Link>
      </div>
    </div>
  )
}
