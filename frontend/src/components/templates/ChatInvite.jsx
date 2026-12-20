import { MessageCircle, ArrowRight } from 'lucide-react'

/**
 * Shared sticky / inline chat-invite block used by every template.
 * Renders a themed pill that opens the side-drawer ChatPanel. The look
 * (radius, colors, fonts) is driven entirely by the theme token bundle.
 *
 * Variants:
 *   - "inline"   : sits in the page flow, used in hero sections
 *   - "floating" : fixed bottom-right, follows the visitor on scroll
 */
export default function ChatInvite({ T, onOpen, variant = 'inline', firstName }) {
  if (variant === 'floating') {
    return (
      <button
        onClick={onOpen}
        className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5"
        style={{
          padding: '12px 18px',
          borderRadius: 999,
          background: `linear-gradient(135deg, ${T.accent} 0%, ${T.accentHi} 100%)`,
          color: T.style === 'dark' ? '#0D1117' : '#FFFFFF',
          border: 0,
          fontFamily: T.fontBody,
          fontSize: 13,
          fontWeight: 600,
          letterSpacing: '-0.005em',
          boxShadow: `0 16px 32px -8px ${T.accent}66, 0 2px 6px -1px ${T.accent}33`,
          cursor: 'pointer',
        }}
      >
        <MessageCircle size={15} strokeWidth={2.4} />
        Chat with {firstName || 'me'}
      </button>
    )
  }

  return (
    <button
      onClick={onOpen}
      className="w-full flex items-center justify-between text-left"
      style={{
        padding: '18px 22px',
        borderRadius: T.radius,
        background: T.surface,
        border: `1px solid ${T.hairlineHi}`,
        boxShadow: T.style === 'dark'
          ? `inset 0 1px 0 ${T.hairline}, 0 12px 28px -16px rgba(0,0,0,0.6)`
          : `0 1px 2px ${T.hairline}, 0 12px 28px -16px ${T.accent}30`,
        cursor: 'pointer',
        fontFamily: T.fontBody,
      }}
    >
      <span style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <span
          style={{
            width: 36, height: 36, borderRadius: 999,
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
            background: T.accentSoft, color: T.accent,
          }}
        >
          <MessageCircle size={16} strokeWidth={2.2} />
        </span>
        <span>
          <span
            style={{
              display: 'block',
              fontSize: 14, fontWeight: 600, color: T.ink,
              letterSpacing: '-0.005em',
            }}
          >
            Chat with {firstName ? `${firstName}'s AI` : 'me'}
          </span>
          <span style={{ fontSize: 12, color: T.sub, marginTop: 2, display: 'block' }}>
            It learns what you need, then unlocks the calendar.
          </span>
        </span>
      </span>
      <span
        style={{
          width: 32, height: 32, borderRadius: 999,
          display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
          background: T.accent,
          color: T.style === 'dark' ? '#0D1117' : '#FFFFFF',
        }}
      >
        <ArrowRight size={14} strokeWidth={2.4} />
      </span>
    </button>
  )
}
