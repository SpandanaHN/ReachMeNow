/**
 * Single source of truth for the ReachMeNow wordmark.
 *
 * Renders as: a small radial cobalt-cyan dot, followed by the lowercase
 * "reachmenow" wordmark with ".app" tinted in the cobalt accent.
 *
 * Usage:
 *   <BrandMark />                                  // tone="auto" — theme-aware (default)
 *   <BrandMark tone="dark"  />                     // force dark ink (use on light backgrounds)
 *   <BrandMark tone="light" />                     // force white ink (use on dark backgrounds)
 *   <BrandMark size="sm" />                        // smaller
 *   <BrandMark showDomain={false} />               // hides the ".app" tail
 *   <BrandMark href={null} />                      // no link (static)
 *   <BrandMark size="lg" href="/dashboard" />      // custom destination
 *
 * In `auto` mode the wordmark reads `var(--db-ink)` for the text and
 * `var(--db-accent)` for the `.app` tail, so it flips automatically
 * when the dashboard theme toggles between cream and matte navy.
 */
import { Link } from 'react-router'
import { FONT_SANS } from '../lib/typography'

const SIZES = {
  xs: { dot: 7,  text: 12   },
  sm: { dot: 8,  text: 13.5 },
  md: { dot: 10, text: 15   },
  lg: { dot: 12, text: 18   },
  xl: { dot: 14, text: 22   },
}

// Brand cobalt — same ladder as the dashboard / login accent so the
// wordmark stays on-brand whether it's on a dark or cream surface.
const ACCENT      = '#3B82F6'  // primary blue
const ACCENT_HI   = '#60A5FA'  // light blue (dot highlight)
const ACCENT_DEEP = '#1B4FE0'  // deep blue (dot core)

export default function BrandMark({
  size       = 'md',
  tone       = 'auto',
  showDomain = true,
  href       = '/',
  className  = '',
}) {
  const s = SIZES[size] || SIZES.md

  // In `auto` mode pull color from theme variables so the wordmark
  // flips with the dashboard toggle. Explicit `dark`/`light` callers
  // (landing nav, auth pages, footer) still get their fixed contrast.
  let ink, dotAccent
  if (tone === 'auto') {
    ink = 'var(--db-ink, #0F172A)'
    dotAccent = 'var(--db-accent, #3B82F6)'
  } else if (tone === 'light') {
    ink = '#FFFFFF'
    dotAccent = ACCENT
  } else {
    ink = '#0F172A'
    dotAccent = ACCENT
  }

  const dotStyle = {
    width: s.dot, height: s.dot, borderRadius: 999,
    background: `radial-gradient(circle at 30% 30%, ${ACCENT_HI} 0%, ${ACCENT} 60%, ${ACCENT_DEEP} 100%)`,
    boxShadow: `0 0 ${Math.round(s.dot * 1.4)}px rgba(59, 130, 246, 0.45)`,
    display: 'inline-block', flexShrink: 0,
  }
  const textStyle = {
    color: ink,
    fontFamily: FONT_SANS,
    fontWeight: 600, fontSize: s.text,
    letterSpacing: '-0.012em',
    lineHeight: 1,
  }
  const domainStyle = { color: dotAccent }

  const content = (
    <>
      <span aria-hidden style={dotStyle} />
      <span style={textStyle}>
        reachmenow{showDomain && <span style={domainStyle}>.app</span>}
      </span>
    </>
  )

  if (href === null) {
    return (
      <span className={`inline-flex items-center gap-2 select-none ${className}`}>
        {content}
      </span>
    )
  }
  return (
    <Link
      to={href}
      className={`inline-flex items-center gap-2 select-none ${className}`}
      style={{ textDecoration: 'none' }}
    >
      {content}
    </Link>
  )
}
