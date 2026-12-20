import { useEffect, useRef } from 'react'
import { X, Send, ArrowRight, Calendar } from 'lucide-react'

import { getTheme, FONT_SANS, FONT_SERIF, FONT_MONO } from './themes'
import { PLACEHOLDER_AVATAR, initials, firstName as firstNameOf, buildCalendarSlots } from './shared'

/**
 * Side-drawer chat panel. Slides in from the right, leaves the
 * profile visible (dimmed) behind a backdrop. Three internal visual
 * variants — one per canonical template — so the chat reads as part
 * of the operator's brand, not a bolted-on widget.
 *
 *   editorial-serif → paper bubbles, serif name, drop-cap intro
 *   operator-dark   → terminal register, mono prefixes, sharp corners
 *   studio-warm     → coral accent, soft chunky bubbles, project chrome
 */
export default function ChatPanel({
  isOpen,
  onClose,
  templateId = 'editorial-serif',
  profile,
  displayName,
  avatarUrl,
  bio,
  chatMessages,
  chatMessage,
  setChatMessage,
  isChatLoading,
  handleSend,
}) {
  const T = getTheme(templateId)
  const isOp     = templateId === 'operator-dark'
  const isSerif  = templateId === 'editorial-serif'
  const isStudio = templateId === 'studio-warm'
  const isDark   = T.style === 'dark'

  const endRef = useRef(null)
  useEffect(() => {
    if (isOpen) endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [chatMessages, isOpen])

  // Lock body scroll while the drawer is open so the dim backdrop feels real.
  useEffect(() => {
    if (!isOpen) return
    const original = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = original }
  }, [isOpen])

  const fname = firstNameOf(displayName)
  const avatar = avatarUrl || PLACEHOLDER_AVATAR

  // Per-template radii + fonts
  const bubbleRadius = isOp ? 8 : isStudio ? 18 : 14
  const inputRadius  = isOp ? 6 : isStudio ? 14 : 12
  const headFont     = isSerif ? FONT_SERIF : FONT_SANS
  const monoFont     = FONT_MONO

  const quickChips =
    isSerif  ? ['What you help with', 'Recent essays', 'Booking', 'Rates'] :
    isOp     ? ['Engagement scope', 'Operating playbook', 'Comp & retainer', 'Availability'] :
               ['Project scope', 'Naming sprint', 'Past work', 'Timeline']

  const placeholder =
    isSerif  ? 'Share what you’re working through…' :
    isOp     ? '> describe the broken thing' :
               'Tell us what’s broken.'

  const disclaimer =
    isSerif  ? 'Read first. Decide second.' :
    isOp     ? '// triage runs locally. operator only sees qualified threads.' :
               'A real partner replies after the chat closes.'

  return (
    <>
      {/* Backdrop */}
      <div
        onClick={onClose}
        aria-hidden
        style={{
          position: 'fixed', inset: 0, zIndex: 90,
          background: 'rgba(8, 12, 18, 0.55)',
          backdropFilter: 'blur(4px)',
          opacity: isOpen ? 1 : 0,
          pointerEvents: isOpen ? 'auto' : 'none',
          transition: 'opacity 240ms ease',
        }}
      />

      {/* Drawer */}
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={`Chat with ${displayName || 'host'}`}
        style={{
          position: 'fixed', top: 0, right: 0, bottom: 0,
          width: 'min(480px, 100vw)',
          zIndex: 100,
          background: T.canvas,
          color: T.ink,
          fontFamily: FONT_SANS,
          display: 'flex', flexDirection: 'column',
          transform: isOpen ? 'translateX(0)' : 'translateX(100%)',
          transition: 'transform 320ms cubic-bezier(0.32, 0.72, 0, 1)',
          boxShadow: isOpen
            ? `-32px 0 64px -24px rgba(0,0,0,0.45), -8px 0 24px -12px ${T.accent}40`
            : 'none',
          borderLeft: `1px solid ${T.hairlineHi}`,
        }}
      >
        {/* ─── Header ─── */}
        <ChatHeader
          T={T}
          templateId={templateId}
          displayName={displayName}
          fname={fname}
          avatar={avatar}
          onClose={onClose}
          headFont={headFont}
        />

        {/* ─── Persona blurb (template-specific) ─── */}
        <PersonaStrip T={T} templateId={templateId} bio={bio} role={profile?.role} headFont={headFont} />

        {/* ─── Messages ─── */}
        <div
          style={{
            flex: 1, overflowY: 'auto',
            padding: '20px 22px',
            background: isOp ? T.canvas : T.surface,
            backgroundImage: isSerif
              ? `radial-gradient(${T.accentSoft} 1px, transparent 1px)`
              : 'none',
            backgroundSize: isSerif ? '20px 20px' : 'auto',
          }}
        >
          {chatMessages.map((msg, i) => (
            <Bubble
              key={i}
              msg={msg}
              isFirst={i === 0 && msg.sender === 'bot'}
              avatar={avatar}
              T={T}
              templateId={templateId}
              bubbleRadius={bubbleRadius}
              headFont={headFont}
              monoFont={monoFont}
            />
          ))}
          {isChatLoading && <TypingDots T={T} templateId={templateId} avatar={avatar} />}
          <div ref={endRef} />
        </div>

        {/* ─── Quick chips ─── */}
        <div
          style={{
            padding: '8px 18px 4px',
            display: 'flex', gap: 8, overflowX: 'auto', flexShrink: 0,
            borderTop: `1px solid ${T.hairline}`,
            background: T.canvas,
          }}
        >
          {quickChips.map((chip, i) => (
            <button
              key={i}
              onClick={() => handleSend(chip)}
              style={{
                padding: isOp ? '6px 10px' : '7px 13px',
                borderRadius: isOp ? 6 : 999,
                background: T.surface,
                color: T.inkSoft,
                border: `1px solid ${T.hairline}`,
                fontSize: 11,
                fontFamily: isOp ? monoFont : FONT_SANS,
                fontWeight: 500,
                whiteSpace: 'nowrap',
                flexShrink: 0,
                cursor: 'pointer',
                letterSpacing: isOp ? '0.04em' : 'normal',
              }}
              onMouseOver={(e) => { e.currentTarget.style.borderColor = T.accentRing }}
              onMouseOut={(e) => { e.currentTarget.style.borderColor = T.hairline }}
            >
              {chip}
            </button>
          ))}
        </div>

        {/* ─── Composer ─── */}
        <div
          style={{
            padding: '12px 18px 18px',
            background: T.canvas,
            borderTop: `1px solid ${T.hairline}`,
            flexShrink: 0,
          }}
        >
          <div
            style={{
              display: 'flex', alignItems: 'flex-end', gap: 8,
              padding: '10px 12px',
              borderRadius: inputRadius,
              background: T.surface,
              border: `1px solid ${T.hairlineHi}`,
              boxShadow: isStudio
                ? `0 10px 24px -16px ${T.accent}30`
                : 'none',
            }}
          >
            <textarea
              value={chatMessage}
              onChange={(e) => setChatMessage(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  handleSend()
                }
              }}
              placeholder={placeholder}
              rows={1}
              style={{
                flex: 1, background: 'transparent',
                fontSize: 14, color: T.ink,
                fontFamily: isOp ? monoFont : FONT_SANS,
                outline: 'none', resize: 'none', lineHeight: 1.5,
                minHeight: 22, maxHeight: 120,
              }}
            />
            <button
              onClick={() => handleSend()}
              disabled={isChatLoading || !chatMessage.trim()}
              style={{
                width: 34, height: 34,
                borderRadius: isOp ? 6 : 999,
                border: 0, flexShrink: 0,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                background: chatMessage.trim()
                  ? `linear-gradient(135deg, ${T.accent} 0%, ${T.accentHi} 100%)`
                  : T.surfaceUp,
                color: chatMessage.trim() ? (isDark ? '#0D1117' : '#FFFFFF') : T.subDim,
                cursor: chatMessage.trim() ? 'pointer' : 'default',
                boxShadow: chatMessage.trim() ? `0 6px 14px -4px ${T.accent}66` : 'none',
                transition: 'background 180ms ease, box-shadow 180ms ease',
              }}
            >
              <Send size={14} />
            </button>
          </div>
          <p
            style={{
              marginTop: 10, fontSize: 10.5, textAlign: 'center',
              color: T.subDim,
              fontFamily: isOp ? monoFont : (isSerif ? FONT_SERIF : FONT_SANS),
              fontStyle: isSerif ? 'italic' : 'normal',
              letterSpacing: isOp ? '0.04em' : 'normal',
            }}
          >
            {disclaimer}
          </p>
        </div>
      </aside>
    </>
  )
}

// ──────────────────────────────────────────────────────────────────────
// Header — template-specific chrome
// ──────────────────────────────────────────────────────────────────────

function ChatHeader({ T, templateId, displayName, fname, avatar, onClose, headFont }) {
  const isOp     = templateId === 'operator-dark'
  const isSerif  = templateId === 'editorial-serif'
  const isStudio = templateId === 'studio-warm'

  if (isOp) {
    return (
      <header
        style={{
          padding: '14px 18px',
          background: T.surface,
          borderBottom: `1px solid ${T.hairline}`,
          flexShrink: 0,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span
            style={{
              width: 8, height: 8, borderRadius: '50%', background: T.accent,
              boxShadow: `0 0 0 3px ${T.accentSoft}`, flexShrink: 0,
            }}
          />
          <span
            style={{
              fontFamily: FONT_MONO, fontSize: 11, color: T.accent,
              letterSpacing: '0.16em', textTransform: 'uppercase', fontWeight: 700,
            }}
          >
            TRIAGE · ACTIVE
          </span>
          <span style={{ flex: 1 }} />
          <button
            onClick={onClose}
            aria-label="Close chat"
            style={{
              width: 28, height: 28, borderRadius: 6,
              background: T.surfaceUp, color: T.inkSoft,
              border: `1px solid ${T.hairline}`,
              display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
              cursor: 'pointer',
            }}
          >
            <X size={14} strokeWidth={2.2} />
          </button>
        </div>
        <div style={{ marginTop: 12, display: 'flex', alignItems: 'center', gap: 10 }}>
          <Avatar src={avatar} name={displayName} T={T} size={36} radius={6} />
          <div>
            <p style={{ fontSize: 14, fontWeight: 700, color: T.ink, letterSpacing: '-0.005em' }}>
              {displayName || 'Operator'}
            </p>
            <p style={{ fontSize: 11, color: T.sub, fontFamily: FONT_MONO, letterSpacing: '0.06em' }}>
              fit-check session · 24h sla
            </p>
          </div>
        </div>
      </header>
    )
  }

  if (isStudio) {
    return (
      <header
        style={{
          padding: '18px 20px 14px',
          background: T.surface,
          borderBottom: `1px solid ${T.hairline}`,
          flexShrink: 0,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Avatar src={avatar} name={displayName} T={T} size={44} radius="50%" />
          <div style={{ flex: 1 }}>
            <p
              style={{
                fontSize: 11, fontWeight: 700, color: T.accent,
                letterSpacing: '0.18em', textTransform: 'uppercase',
              }}
            >
              The Studio
            </p>
            <p
              style={{
                marginTop: 2, fontFamily: headFont, fontSize: 18,
                fontWeight: 600, color: T.ink, letterSpacing: '-0.012em',
              }}
            >
              {fname ? `${fname}, ready when you are.` : 'Tell us what’s broken.'}
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close chat"
            style={{
              width: 32, height: 32, borderRadius: '50%',
              background: T.accentSoft, color: T.accentDeep,
              border: 0, cursor: 'pointer',
              display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
            }}
          >
            <X size={14} strokeWidth={2.4} />
          </button>
        </div>
      </header>
    )
  }

  // Editorial serif default
  return (
    <header
      style={{
        padding: '20px 22px 14px',
        background: T.surface,
        borderBottom: `1px solid ${T.hairline}`,
        flexShrink: 0,
        position: 'relative',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
        <div style={{ flex: 1 }}>
          <p
            style={{
              fontSize: 10, fontWeight: 700, color: T.accent,
              letterSpacing: '0.24em', textTransform: 'uppercase',
            }}
          >
            № 47 · The Reading Room
          </p>
          <p
            style={{
              marginTop: 4, fontFamily: headFont, fontSize: 22,
              fontWeight: 400, color: T.ink, letterSpacing: '-0.015em',
              fontStyle: 'italic',
            }}
          >
            A short conversation with {fname || 'the practitioner'}.
          </p>
        </div>
        <button
          onClick={onClose}
          aria-label="Close chat"
          style={{
            width: 32, height: 32, borderRadius: '50%',
            background: T.accentSoft, color: T.accent,
            border: 0, cursor: 'pointer', flexShrink: 0,
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
          }}
        >
          <X size={14} strokeWidth={2.2} />
        </button>
      </div>
      <div style={{ marginTop: 14, display: 'flex', alignItems: 'center', gap: 10 }}>
        <Avatar src={avatar} name={displayName} T={T} size={32} radius="50%" />
        <span style={{ fontSize: 12, color: T.sub, fontStyle: 'italic' }}>
          By {displayName || 'a quiet practice'}
        </span>
      </div>
    </header>
  )
}

// ──────────────────────────────────────────────────────────────────────
// Persona strip — small under-header card with bio snippet
// ──────────────────────────────────────────────────────────────────────

function PersonaStrip({ T, templateId, bio, role, headFont }) {
  if (!bio && !role) return null
  const isOp = templateId === 'operator-dark'
  const isSerif = templateId === 'editorial-serif'

  return (
    <div
      style={{
        padding: '12px 22px',
        background: T.surfaceUp,
        borderBottom: `1px solid ${T.hairline}`,
        flexShrink: 0,
      }}
    >
      {role && (
        <p
          style={{
            fontSize: 10, fontWeight: 700,
            letterSpacing: isOp ? '0.14em' : '0.18em',
            textTransform: 'uppercase',
            color: T.accent,
            fontFamily: isOp ? FONT_MONO : FONT_SANS,
            marginBottom: 4,
          }}
        >
          {role}
        </p>
      )}
      {bio && (
        <p
          style={{
            fontSize: 12, color: T.inkSoft, lineHeight: 1.5,
            fontFamily: isSerif ? headFont : FONT_SANS,
            display: '-webkit-box',
            WebkitLineClamp: 2, WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
          }}
        >
          {bio}
        </p>
      )}
    </div>
  )
}

// ──────────────────────────────────────────────────────────────────────
// Bubble — template-aware message rendering
// ──────────────────────────────────────────────────────────────────────

function Bubble({ msg, isFirst, avatar, T, templateId, bubbleRadius, headFont, monoFont }) {
  const isUser = msg.sender === 'user'
  const isOp = templateId === 'operator-dark'
  const isSerif = templateId === 'editorial-serif'
  const isStudio = templateId === 'studio-warm'

  // Slot picker inline message
  if (msg.type === 'slots') {
    return <InlineSlots T={T} templateId={templateId} slots={msg.slots} onPick={msg.onPick} />
  }

  if (isUser) {
    return (
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 14 }}>
        <div
          style={{
            maxWidth: '78%',
            padding: '11px 16px',
            borderRadius: bubbleRadius,
            borderTopRightRadius: bubbleRadius / 3,
            background: `linear-gradient(135deg, ${T.accent} 0%, ${T.accentHi} 100%)`,
            color: T.style === 'dark' ? '#0D1117' : '#FFFFFF',
            fontSize: 14, lineHeight: 1.5,
            fontFamily: isOp ? monoFont : FONT_SANS,
            fontWeight: 500,
            boxShadow: `0 8px 18px -10px ${T.accent}66`,
          }}
        >
          {msg.text}
        </div>
      </div>
    )
  }

  // AI bubble — three distinct treatments
  const aiCommon = {
    flex: 1,
    fontSize: 14, lineHeight: 1.6,
    color: T.ink,
  }

  return (
    <div style={{ display: 'flex', gap: 10, marginBottom: 14, alignItems: 'flex-start' }}>
      <Avatar src={avatar} name="" T={T} size={28} radius={isOp ? 4 : '50%'} />
      {isOp && (
        <div
          style={{
            ...aiCommon,
            padding: '10px 14px',
            borderRadius: 6,
            background: T.surface,
            border: `1px solid ${T.hairline}`,
            fontFamily: monoFont,
            color: T.inkSoft,
          }}
        >
          <span style={{ color: T.accent, fontWeight: 700, marginRight: 6 }}>&gt;</span>
          {msg.text}
        </div>
      )}
      {isSerif && (
        <div
          style={{
            ...aiCommon,
            padding: '14px 18px',
            borderRadius: bubbleRadius,
            borderTopLeftRadius: bubbleRadius / 3,
            background: T.surface,
            border: `1px solid ${T.hairline}`,
            fontFamily: headFont,
            lineHeight: 1.65,
          }}
        >
          {isFirst ? (
            <>
              <span
                style={{
                  float: 'left', fontFamily: headFont,
                  fontSize: 38, lineHeight: 0.9,
                  color: T.accent, paddingRight: 8, paddingTop: 4, fontWeight: 400,
                }}
              >
                {(msg.text || 'H').trim().charAt(0).toUpperCase()}
              </span>
              {(msg.text || '').trim().slice(1)}
            </>
          ) : msg.text}
        </div>
      )}
      {isStudio && (
        <div
          style={{
            ...aiCommon,
            padding: '14px 18px',
            borderRadius: bubbleRadius,
            borderTopLeftRadius: bubbleRadius / 3,
            background: T.surface,
            borderLeft: `3px solid ${T.accent}`,
            boxShadow: `0 6px 14px -10px ${T.accent}40`,
          }}
        >
          {msg.text}
        </div>
      )}
    </div>
  )
}

// ──────────────────────────────────────────────────────────────────────
// Typing dots
// ──────────────────────────────────────────────────────────────────────

function TypingDots({ T, templateId, avatar }) {
  const isOp = templateId === 'operator-dark'
  return (
    <div style={{ display: 'flex', gap: 10, marginBottom: 14, alignItems: 'flex-start' }}>
      <Avatar src={avatar} name="" T={T} size={28} radius={isOp ? 4 : '50%'} />
      <div
        style={{
          padding: '10px 14px',
          borderRadius: isOp ? 6 : 14,
          background: T.surface,
          border: `1px solid ${T.hairline}`,
          display: 'inline-flex', gap: 5,
        }}
      >
        {[0, 0.15, 0.3].map((d, i) => (
          <span
            key={i}
            style={{
              width: 6, height: 6, borderRadius: 999, background: T.accent,
              animation: `rmnFadeIn 1s ease-in-out ${d}s infinite alternate`,
            }}
          />
        ))}
      </div>
      <style>{`@keyframes rmnFadeIn { from { opacity: 0.25 } to { opacity: 1 } }`}</style>
    </div>
  )
}

// ──────────────────────────────────────────────────────────────────────
// Inline slot picker (rendered when AI replies with type: 'slots')
// ──────────────────────────────────────────────────────────────────────

function InlineSlots({ T, templateId, slots, onPick }) {
  const list = (slots && slots.length) ? slots : buildCalendarSlots().filter((s) => s.status === 'Open').slice(0, 3)
  const isOp = templateId === 'operator-dark'
  const isSerif = templateId === 'editorial-serif'
  return (
    <div
      style={{
        marginBottom: 14,
        padding: '14px 16px',
        borderRadius: isOp ? 8 : 14,
        background: T.surface,
        border: `1px solid ${isSerif ? T.accentRing : T.hairlineHi}`,
        boxShadow: `0 10px 24px -16px ${T.accent}40`,
      }}
    >
      <p
        style={{
          fontSize: 10, fontWeight: 700, color: T.accent,
          letterSpacing: '0.16em', textTransform: 'uppercase',
          fontFamily: isOp ? FONT_MONO : FONT_SANS,
          marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6,
        }}
      >
        <Calendar size={11} strokeWidth={2.4} /> Three openings
      </p>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {list.map((s, i) => (
          <button
            key={i}
            onClick={() => onPick?.(s)}
            style={{
              padding: '10px 14px',
              borderRadius: isOp ? 6 : 10,
              background: T.surface,
              border: `1px solid ${T.hairlineHi}`,
              color: T.ink, cursor: 'pointer',
              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
              fontSize: 13, fontFamily: isOp ? FONT_MONO : FONT_SANS,
            }}
            onMouseOver={(e) => { e.currentTarget.style.borderColor = T.accent }}
            onMouseOut={(e) => { e.currentTarget.style.borderColor = T.hairlineHi }}
          >
            <span>
              {s.day} {s.date} · {s.time || '2:00 PM'}
            </span>
            <span style={{ color: T.accent, display: 'inline-flex', alignItems: 'center', gap: 4, fontWeight: 600 }}>
              Book <ArrowRight size={12} strokeWidth={2.4} />
            </span>
          </button>
        ))}
      </div>
    </div>
  )
}

// ──────────────────────────────────────────────────────────────────────
// Avatar with fallback monogram
// ──────────────────────────────────────────────────────────────────────

function Avatar({ src, name, T, size = 32, radius = '50%' }) {
  return (
    <div
      style={{
        width: size, height: size, borderRadius: radius,
        overflow: 'hidden', flexShrink: 0,
        background: T.surfaceUp,
        border: `1px solid ${T.hairlineHi}`,
        display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
      }}
    >
      {src
        ? <img src={src} alt={name || ''} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        : (
          <span
            style={{
              fontFamily: FONT_MONO, fontSize: size * 0.36, color: T.accent, fontWeight: 700,
            }}
          >
            {initials(name)}
          </span>
        )}
    </div>
  )
}
