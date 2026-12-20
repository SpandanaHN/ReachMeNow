/**
 * Onboarding chooser, the first thing a new user sees after signup.
 *
 * Three equal cards in a row. Each card has a small visual preview at the top
 * that hints at what the option unlocks (live mini orb for Talk, input chips
 * for Magic, ghost form fields for Manual), then title, body, time, and CTA
 * underneath in a consistent structure.
 *
 * No voice session is started here. That only happens if the user explicitly
 * picks the voice path.
 */
import { useState } from 'react'
import { Link } from 'react-router'
import {
  ChevronRight, FileText, Link2, Pencil,
} from 'lucide-react'

import { OB_C, OB_SANS, OB_SERIF, OB_RAISED_CARD, OB_RAISED_INPUT } from './OnboardingLayout'
import BrandMark from '../../components/BrandMark'

// Single cobalt accent across all three. Hierarchy is carried by the
// `recommended` flag + filled-vs-outline CTA, not by separate hues.
// Keeps the brand thread tight from landing → login → onboarding.
const TALK = {
  to:        '/onboarding/voice',
  recommended: true,
  time:      '90 sec',
  shortcut:  '1',
  title:     'Talk to set up',
  body:      'A quick chat with our voice concierge. Resume upload optional.',
  cta:       'Start talking',
}
const MAGIC = {
  to:        '/onboarding/magic-input',
  time:      '30 sec',
  shortcut:  '2',
  title:     'Magic setup',
  body:      'Drop a resume, paste LinkedIn, or share a link.',
  cta:       'Start',
}
const MANUAL = {
  to:        '/onboarding/step-1',
  time:      '3 min',
  shortcut:  '3',
  title:     'Step by step',
  body:      'Fill out each section yourself. Best for full control.',
  cta:       'Start',
}

// Brand cobalt — same family as the V4 landing's `blue` / `blueSoft`.
const ACCENT       = '#3D7BFF'
const ACCENT_DEEP  = '#1B4FE0'
const ACCENT_GLOW  = 'rgba(91, 148, 255, 0.40)'

export default function Choose() {
  const [showHelp, setShowHelp] = useState(false)

  return (
    <div
      className="relative min-h-screen w-full overflow-hidden"
      style={{
        // Clean white canvas — low cognitive load, easy to scan.
        // A very faint vertical tint adds depth without taking focus.
        background: 'linear-gradient(180deg, #FFFFFF 0%, #FAFBFC 100%)',
        fontFamily: OB_SANS,
        color: OB_C.ink,
      }}
    >
      {/* Top brand strip */}
      <div className="relative z-10 px-8 pt-7 flex items-center justify-between">
        <BrandMark size="md" />
        <span style={{ color: OB_C.sub, fontSize: 12 }}>
          You can switch methods later. Nothing is locked in.
        </span>
      </div>

      <div className="relative z-10 max-w-5xl mx-auto px-6 pt-14 pb-20">
        {/* Headline */}
        <div className="text-center max-w-3xl mx-auto">
          <h1
            style={{
              fontFamily: OB_SERIF,
              fontWeight: 500,
              fontSize: 'clamp(34px, 5vw, 52px)',
              lineHeight: 1.1,
              letterSpacing: '-0.022em',
              color: OB_C.ink,
            }}
          >
            How would you like to set up your <span style={{ fontStyle: 'italic', color: OB_C.accent }}>ReachMeNow</span>?
          </h1>
          <p
            className="mt-4 mx-auto"
            style={{ color: OB_C.sub, fontSize: 15, lineHeight: 1.55, maxWidth: 520 }}
          >
            Pick whichever feels easiest. Same profile either way, three different ways to get there.
          </p>
        </div>

        {/* Three equal cards. The grid has a hover-desaturation CSS rule
            attached so the un-hovered cards fade slightly when one is
            focused — pulls the eye toward the active choice. */}
        <div className="chooser-grid mt-12 grid grid-cols-1 md:grid-cols-3 gap-5">
          <ChooserCard option={TALK}   preview={<TalkPreview />}   index={0} />
          <ChooserCard option={MAGIC}  preview={<MagicPreview />}  index={1} />
          <ChooserCard option={MANUAL} preview={<ManualPreview />} index={2} />
        </div>

        {/* Keyboard shortcut hint */}
        <div
          className="mt-7 flex items-center justify-center gap-3"
          style={{
            fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
            fontSize: 11, color: OB_C.subDim,
            letterSpacing: '0.12em', textTransform: 'uppercase',
          }}
        >
          <Kbd>1</Kbd>
          <Kbd>2</Kbd>
          <Kbd>3</Kbd>
          <span>to choose</span>
        </div>

        {/* Help me decide */}
        <div className="mt-10 text-center">
          <button
            onClick={() => setShowHelp((v) => !v)}
            className="inline-flex items-center gap-1.5 transition-colors"
            style={{
              color: OB_C.sub,
              fontSize: 12, fontWeight: 500,
              background: 'transparent', border: 'none', cursor: 'pointer',
            }}
            onMouseOver={(e) => { e.currentTarget.style.color = OB_C.ink }}
            onMouseOut={(e) => { e.currentTarget.style.color = OB_C.sub }}
          >
            Help me decide
            <ChevronRight
              className="w-3 h-3 transition-transform"
              strokeWidth={2.2}
              style={{ transform: showHelp ? 'rotate(90deg)' : 'rotate(0deg)' }}
            />
          </button>

          {showHelp && (
            <div
              className="mt-4 mx-auto max-w-xl rounded-xl px-5 py-4 text-left"
              style={{
                background: OB_C.surface,
                border: `1px solid ${OB_C.hairline}`,
                boxShadow: OB_RAISED_CARD,
                color: OB_C.inkSoft, fontSize: 13, lineHeight: 1.55,
              }}
            >
              <p style={{ color: OB_C.ink, fontWeight: 600, fontSize: 12, letterSpacing: '0.04em', textTransform: 'uppercase', marginBottom: 8 }}>
                Quick guide
              </p>
              <p><strong style={{ color: OB_C.accent }}>Talk</strong> if you'd rather speak than type. Best draft, fastest path to good copy.</p>
              <p className="mt-1.5"><strong style={{ color: OB_C.accent }}>Magic</strong> if you already have a resume or LinkedIn profile. Drop it in and we extract everything.</p>
              <p className="mt-1.5"><strong style={{ color: OB_C.accent }}>Step by step</strong> if you want to write every word yourself and review each section.</p>
            </div>
          )}
        </div>
      </div>

      <style>{`
        @keyframes chooseDriftA {
          0%, 100% { transform: translate(0, 0)        scale(1);    }
          50%      { transform: translate(40px, -30px) scale(1.08); }
        }
        @keyframes chooseDriftB {
          0%, 100% { transform: translate(0, 0)         scale(1);    }
          50%      { transform: translate(-30px, 40px)  scale(0.95); }
        }
        @keyframes miniOrbBreathe {
          0%, 100% { transform: scale(1);    box-shadow: 0 0 22px 0 rgba(91,148,255,0.28); }
          50%      { transform: scale(1.04); box-shadow: 0 0 30px 4px rgba(91,148,255,0.42); }
        }
        @keyframes miniSpikeA { 0%, 100% { transform: scaleY(0.35); } 50% { transform: scaleY(0.85); } }
        @keyframes miniSpikeB { 0%, 100% { transform: scaleY(0.55); } 50% { transform: scaleY(1.00); } }
        @keyframes miniSpikeC { 0%, 100% { transform: scaleY(0.25); } 50% { transform: scaleY(0.60); } }
        /* Staggered entrance — cards fade up on mount */
        @keyframes chooserCardIn {
          0%   { opacity: 0; transform: translateY(14px); }
          100% { opacity: 1; transform: translateY(0); }
        }
        /* When any card in the row is hovered, dim and slightly shrink
           the others so the focused option dominates the eye. */
        .chooser-grid:hover .chooser-card {
          opacity: 0.55;
          transform: scale(0.985);
        }
        .chooser-grid .chooser-card:hover {
          opacity: 1 !important;
          transform: translateY(-4px) !important;
        }
      `}</style>
    </div>
  )
}


// Small monospaced "keycap" used in the keyboard-shortcut hint row.
function Kbd({ children }) {
  return (
    <span
      style={{
        display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
        minWidth: 22, height: 22, padding: '0 6px', borderRadius: 6,
        background: '#FFFFFF',
        border: `1px solid ${OB_C.hairlineHi}`,
        color: OB_C.inkSoft,
        boxShadow: '0 1px 0 rgba(15, 23, 42, 0.04)',
        fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
        fontSize: 11, fontWeight: 600,
      }}
    >
      {children}
    </span>
  )
}


// Clean white card. Single cobalt accent; the recommended option
// gets a stronger ambient lift + a filled cobalt CTA so visual
// weight (not color) carries hierarchy.
function ChooserCard({ option, preview, index }) {
  const { to, recommended, time, shortcut, title, body, cta } = option

  // Resting elevation — slightly stronger on the recommended card.
  const restingShadow = recommended
    ? `0 1px 2px rgba(15, 23, 42, 0.05), 0 18px 36px -16px ${ACCENT_GLOW}`
    : '0 1px 2px rgba(15, 23, 42, 0.04), 0 8px 24px -12px rgba(15, 23, 42, 0.10)'

  return (
    <Link
      to={to}
      className="group relative flex flex-col rounded-2xl overflow-hidden chooser-card"
      style={{
        background: '#FFFFFF',
        border: `1px solid ${recommended ? `${ACCENT}55` : OB_C.hairline}`,
        boxShadow: restingShadow,
        textDecoration: 'none',
        transition: 'transform 280ms cubic-bezier(0.22, 1, 0.36, 1), border-color 220ms ease, box-shadow 280ms ease, opacity 260ms ease',
        // Staggered fade-up entrance — each card arrives 80ms after
        // the previous one. Page settles in rather than slamming on.
        animation: `chooserCardIn 520ms cubic-bezier(0.22, 1, 0.36, 1) ${index * 0.08}s both`,
      }}
      onMouseOver={(e) => {
        e.currentTarget.style.transform = 'translateY(-3px)'
        e.currentTarget.style.borderColor = `${ACCENT}88`
        e.currentTarget.style.boxShadow =
          `0 1px 2px rgba(15, 23, 42, 0.06), 0 26px 48px -18px ${ACCENT_GLOW}`
      }}
      onMouseOut={(e) => {
        e.currentTarget.style.transform = 'translateY(0)'
        e.currentTarget.style.borderColor = recommended ? `${ACCENT}55` : OB_C.hairline
        e.currentTarget.style.boxShadow = restingShadow
      }}
    >
      {/* Top accent line on the recommended card only — quiet identity stripe */}
      {recommended && (
        <span
          aria-hidden
          className="absolute"
          style={{
            top: 0, left: 0, right: 0, height: 2,
            background: `linear-gradient(90deg, transparent 0%, ${ACCENT} 50%, transparent 100%)`,
          }}
        />
      )}

      {/* Recommended ribbon */}
      {recommended && (
        <span
          className="absolute z-10 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full"
          style={{
            top: 14, right: 14,
            background: `${ACCENT}12`,
            color: ACCENT_DEEP,
            fontSize: 9.5, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase',
            border: `1px solid ${ACCENT}40`,
          }}
        >
          <span style={{
            width: 5, height: 5, borderRadius: 999, background: ACCENT,
            boxShadow: `0 0 8px ${ACCENT}88`,
          }} />
          Recommended
        </span>
      )}

      {/* Preview region — very soft slate background, no atmospheric glow */}
      <div
        className="relative flex items-center justify-center"
        style={{
          height: 160,
          background: OB_C.surfaceAlt,
          borderBottom: `1px solid ${OB_C.hairline}`,
        }}
      >
        {preview}
      </div>

      {/* Text region */}
      <div className="flex flex-col flex-1 px-5 py-5">
        <div className="flex items-center justify-between mb-2">
          <h3
            style={{
              fontFamily: OB_SERIF, fontWeight: 500,
              fontSize: 22, lineHeight: 1.15,
              letterSpacing: '-0.014em', color: OB_C.ink,
            }}
          >
            {title}
          </h3>
          {/* Keyboard shortcut hint */}
          <span
            aria-hidden
            className="inline-flex items-center justify-center"
            style={{
              width: 22, height: 22, borderRadius: 6,
              background: OB_C.surfaceAlt,
              border: `1px solid ${OB_C.hairline}`,
              color: OB_C.sub,
              fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
              fontSize: 11, fontWeight: 600,
              flexShrink: 0,
            }}
          >
            {shortcut}
          </span>
        </div>
        <p className="flex-1" style={{
          color: OB_C.inkSoft,
          fontSize: 14, lineHeight: 1.55,
        }}>
          {body}
        </p>

        <div className="mt-5 flex items-center justify-between">
          <span
            style={{
              color: OB_C.subDim,
              fontSize: 11, fontWeight: 700,
              letterSpacing: '0.16em', textTransform: 'uppercase',
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {time}
          </span>
          {/* Filled cobalt CTA on the recommended; outline cobalt on the rest. */}
          <span
            className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5"
            style={recommended
              ? {
                  color: '#FFFFFF', fontSize: 12, fontWeight: 600,
                  background: `linear-gradient(135deg, ${ACCENT} 0%, ${ACCENT_DEEP} 100%)`,
                  border: `1px solid ${ACCENT}`,
                  boxShadow: `0 8px 20px -6px ${ACCENT_GLOW}, inset 0 1px 0 rgba(255,255,255,0.20)`,
                }
              : {
                  color: ACCENT_DEEP, fontSize: 12, fontWeight: 600,
                  background: 'transparent',
                  border: `1px solid ${ACCENT}55`,
                }
            }
          >
            {cta}
            <ChevronRight
              className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5"
              strokeWidth={2.4}
            />
          </span>
        </div>
      </div>
    </Link>
  )
}


// ── Talk preview: mini breathing orb ────────────────────────────────────
const SPIKE_HEIGHTS   = [8, 12, 18, 24, 18, 28, 22, 32, 26, 30, 24, 18, 14, 10, 14]
const SPIKE_KEYFRAMES = ['miniSpikeA', 'miniSpikeB', 'miniSpikeC']

function TalkPreview() {
  return (
    <div aria-hidden className="relative" style={{ width: 96, height: 96 }}>
      <div
        className="absolute inset-0 rounded-full"
        style={{
          background: 'radial-gradient(circle at center, rgba(0,180,216,0.40) 0%, rgba(0,119,182,0.20) 45%, transparent 72%)',
          filter: 'blur(12px)',
          transform: 'scale(1.5)',
        }}
      />
      <div
        className="relative rounded-full flex items-center justify-center overflow-hidden"
        style={{
          width: 96, height: 96,
          background: 'radial-gradient(circle at 32% 28%, #FFFFFF 0%, rgba(0,180,216,0.18) 30%, rgba(0,180,216,0.40) 65%, #00B4D8 100%)',
          border: '1px solid rgba(255,255,255,0.85)',
          boxShadow:
            'inset 0 2px 1px rgba(255,255,255,0.95), ' +
            'inset 0 -6px 14px rgba(0,119,182,0.22), ' +
            '0 14px 28px -10px rgba(0,119,182,0.40)',
          animation: 'miniOrbBreathe 4s ease-in-out infinite',
        }}
      >
        <div className="flex items-center gap-[2px]">
          {SPIKE_HEIGHTS.map((h, i) => (
            <span
              key={i}
              style={{
                display: 'inline-block',
                width: 1.5, height: h, borderRadius: 2,
                background: 'linear-gradient(180deg, #00B4D8, #FFFFFF 50%, #0077B6)',
                transformOrigin: 'center',
                animation: `${SPIKE_KEYFRAMES[i % 3]} ${1.4 + (i % 5) * 0.18}s ease-in-out infinite`,
                animationDelay: `${(i * 0.05).toFixed(2)}s`,
              }}
            />
          ))}
        </div>
      </div>
    </div>
  )
}


// ── Magic preview: three input-mode chips ──────────────────────────────
function MagicPreview() {
  const items = [
    { icon: FileText, label: 'resume.pdf'         },
    { icon: Link2,    label: 'linkedin.com/in/…'  },
    { icon: Pencil,   label: 'Paste text…'        },
  ]
  return (
    <div className="flex flex-col gap-1.5 w-[180px]">
      {items.map((it, i) => (
        <div
          key={i}
          className="inline-flex items-center gap-2 rounded-lg px-2.5 py-1.5"
          style={{
            background: '#FFFFFF',
            border: `1px solid ${OB_C.hairline}`,
            boxShadow: OB_RAISED_INPUT,
            color: OB_C.inkSoft,
          }}
        >
          <it.icon className="w-3.5 h-3.5 shrink-0" strokeWidth={1.8} style={{ color: OB_C.accent }} />
          <span style={{
            fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
            fontSize: 11, color: OB_C.ink,
          }}>
            {it.label}
          </span>
        </div>
      ))}
    </div>
  )
}


// ── Manual preview: ghost form fields ──────────────────────────────────
function ManualPreview() {
  const rows = [
    { labelWidth: '32%', fieldWidth: '78%' },
    { labelWidth: '24%', fieldWidth: '60%' },
    { labelWidth: '38%', fieldWidth: '88%' },
  ]
  return (
    <div className="flex flex-col gap-2.5 w-[180px]">
      {rows.map((r, i) => (
        <div key={i} className="flex flex-col gap-1">
          <div className="rounded" style={{ height: 5, width: r.labelWidth, background: OB_C.hairlineHi }} />
          <div
            className="rounded-md"
            style={{
              height: 16, width: r.fieldWidth,
              background: '#FFFFFF',
              border: `1px solid ${OB_C.hairline}`,
              boxShadow: OB_RAISED_INPUT,
            }}
          />
        </div>
      ))}
    </div>
  )
}
