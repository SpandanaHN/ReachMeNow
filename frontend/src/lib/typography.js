/**
 * Single source of truth for ReachMeNow typography.
 *
 * Three families, one canonical size ladder. Every fontSize in the app
 * should come from `SIZES.*` or one of the composed `TYPE.*` tokens
 * below — no mid-step sizes (12.5, 13.5, 14.5) anywhere.
 *
 * Usage:
 *   import { FONT_SANS, TYPE, SIZES } from '../lib/typography'
 *
 *   <h1 style={{ ...TYPE.h1, color: C.ink }}>Hello</h1>
 *   <span style={{ fontSize: SIZES.sm, color: C.sub }}>Caption</span>
 */

// ─── Families ─────────────────────────────────────────────────────────
export const FONT_SANS  = "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
export const FONT_SERIF = "'Playfair Display', Georgia, 'Times New Roman', serif"
export const FONT_MONO  = "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"

// ─── Canonical size ladder (in pixels) ────────────────────────────────
// Snap to these. Never invent intermediates.
export const SIZES = {
  '2xs':  10,
  xs:     11,
  sm:     12,
  base:   14,
  md:     15,
  lg:     16,
  xl:     18,
  '2xl':  20,
  '3xl':  24,
  '4xl':  32,
  '5xl':  40,
  '6xl':  56,
  '7xl':  72,
}

// ─── Weights ──────────────────────────────────────────────────────────
export const WEIGHTS = {
  regular: 400,
  medium:  500,
  semibold:600,
  bold:    700,
}

// ─── Composed tokens ──────────────────────────────────────────────────
// Common heading/body patterns. Spread these into a `style` prop.
export const TYPE = {
  // Editorial hero (landing page only)
  hero: {
    fontFamily: FONT_SERIF,
    fontWeight: WEIGHTS.medium,
    fontSize: 'clamp(40px, 6vw, 64px)',
    lineHeight: 1.05,
    letterSpacing: '-0.026em',
  },

  // Page-level display (onboarding hero, closing CTAs)
  display: {
    fontFamily: FONT_SERIF,
    fontWeight: WEIGHTS.medium,
    fontSize: 'clamp(34px, 5vw, 52px)',
    lineHeight: 1.10,
    letterSpacing: '-0.022em',
  },

  // Step-page H1 (onboarding wizard)
  stepTitle: {
    fontFamily: FONT_SERIF,
    fontWeight: WEIGHTS.regular,
    fontSize: 'clamp(32px, 4vw, 48px)',
    lineHeight: 1.05,
    letterSpacing: '-0.022em',
  },

  // Dashboard page header H1
  pageTitle: {
    fontFamily: FONT_SERIF,
    fontWeight: WEIGHTS.regular,
    fontSize: 'clamp(28px, 3.4vw, 40px)',
    lineHeight: 1.05,
    letterSpacing: '-0.020em',
  },

  // Section H2
  h2: {
    fontFamily: FONT_SANS,
    fontWeight: WEIGHTS.semibold,
    fontSize: SIZES['3xl'],     // 24
    lineHeight: 1.15,
    letterSpacing: '-0.015em',
  },

  // Card / panel title H3
  h3: {
    fontFamily: FONT_SANS,
    fontWeight: WEIGHTS.semibold,
    fontSize: SIZES['2xl'],     // 20
    lineHeight: 1.20,
    letterSpacing: '-0.012em',
  },

  // Bold sans section header
  h4: {
    fontFamily: FONT_SANS,
    fontWeight: WEIGHTS.semibold,
    fontSize: SIZES.lg,         // 16
    lineHeight: 1.30,
    letterSpacing: '-0.005em',
  },

  // Body copy
  body: {
    fontFamily: FONT_SANS,
    fontWeight: WEIGHTS.regular,
    fontSize: SIZES.base,       // 14
    lineHeight: 1.55,
  },

  // Body emphasised (slightly bigger, for hero subhead / intro paragraphs)
  bodyLarge: {
    fontFamily: FONT_SANS,
    fontWeight: WEIGHTS.regular,
    fontSize: SIZES.md,         // 15
    lineHeight: 1.55,
  },

  // Smaller body (helper text, sidebar copy)
  bodySmall: {
    fontFamily: FONT_SANS,
    fontWeight: WEIGHTS.regular,
    fontSize: SIZES.sm,         // 12
    lineHeight: 1.50,
  },

  // Caption (timestamps, low-emphasis meta)
  caption: {
    fontFamily: FONT_SANS,
    fontWeight: WEIGHTS.medium,
    fontSize: SIZES.xs,         // 11
    lineHeight: 1.40,
  },

  // Eyebrow / overline (small ALL-CAPS tag above page titles)
  overline: {
    fontFamily: FONT_SANS,
    fontWeight: WEIGHTS.bold,
    fontSize: SIZES.xs,         // 11
    letterSpacing: '0.18em',
    textTransform: 'uppercase',
  },

  // CTA / button label
  cta: {
    fontFamily: FONT_SANS,
    fontWeight: WEIGHTS.semibold,
    fontSize: SIZES.base,       // 14
    letterSpacing: '-0.005em',
  },

  // Mono label (badge prefixes, timestamps, terminal text)
  mono: {
    fontFamily: FONT_MONO,
    fontWeight: WEIGHTS.medium,
    fontSize: SIZES.xs,         // 11
    letterSpacing: '0.04em',
  },
}
