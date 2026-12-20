/**
 * Template themes — color tokens, fonts, and metadata for the three
 * canonical ReachMeNow profile templates. Each template renders the
 * same profile data but in a distinct visual register. The chat panel
 * and onboarding pages read these tokens to stay visually consistent
 * with whichever template the operator picked.
 */

export const FONT_SANS  = "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
export const FONT_SERIF = "'Playfair Display', Georgia, 'Times New Roman', serif"
export const FONT_MONO  = "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"

export const TEMPLATE_IDS = ['editorial-serif', 'operator-dark', 'studio-warm']
export const DEFAULT_TEMPLATE = 'editorial-serif'

export const THEMES = {
  'editorial-serif': {
    id: 'editorial-serif',
    name: 'Editorial Serif',
    tagline: 'Read first. Decide second.',
    description: 'For coaches, advisors, and consultants. Cream paper, serif headlines, warm terracotta accent.',
    fontHead: FONT_SERIF,
    fontBody: FONT_SANS,
    fontMono: FONT_MONO,
    canvas:    '#FBF6EE',
    surface:   '#FFFFFF',
    surfaceUp: '#F4ECE0',
    surfaceAlt:'#F1E5D2',
    ink:       '#2B1D14',
    inkSoft:   '#6B5847',
    sub:       '#8C7861',
    subDim:    '#A89479',
    hairline:  '#EBE1D2',
    hairlineHi:'#E8DBC7',
    accent:    '#C75B39',
    accentHi:  '#9C3F1F',
    accentDeep:'#A04026',
    accentSoft:'rgba(199, 91, 57, 0.14)',
    accentRing:'rgba(199, 91, 57, 0.30)',
    good:      '#3F8C5F',
    radius:    14,
    style:     'light',
  },
  'operator-dark': {
    id: 'operator-dark',
    name: 'Operator Dark',
    tagline: 'Triage fit in 60 seconds.',
    description: 'For fractional operators, technical founders. Deep slate canvas, lime accent, dashboard register.',
    fontHead: FONT_SANS,
    fontBody: FONT_SANS,
    fontMono: FONT_MONO,
    canvas:    '#0D1117',
    surface:   '#06080C',
    surfaceUp: 'rgba(255, 255, 255, 0.02)',
    surfaceAlt:'rgba(192, 255, 61, 0.04)',
    ink:       '#E8EEF4',
    inkSoft:   '#A8B5C5',
    sub:       '#8B95A3',
    subDim:    '#5E6773',
    hairline:  'rgba(232, 238, 244, 0.08)',
    hairlineHi:'rgba(232, 238, 244, 0.16)',
    accent:    '#C0FF3D',
    accentHi:  '#A6E029',
    accentDeep:'#A6E029',
    accentSoft:'rgba(192, 255, 61, 0.12)',
    accentRing:'rgba(192, 255, 61, 0.24)',
    good:      '#34D399',
    radius:    8,
    style:     'dark',
  },
  'studio-warm': {
    id: 'studio-warm',
    name: 'Studio Warm',
    tagline: 'Tell us what’s broken.',
    description: 'For studios, creative shops, agencies. Warm cream bands, coral accent, equal-weight cards.',
    fontHead: FONT_SANS,
    fontBody: FONT_SANS,
    fontMono: FONT_MONO,
    canvas:    '#FFF7EF',
    surface:   '#FFFFFF',
    surfaceUp: '#FCEFE3',
    surfaceAlt:'#F7E2CE',
    ink:       '#241612',
    inkSoft:   '#6B5147',
    sub:       '#8E7568',
    subDim:    '#A89488',
    hairline:  'rgba(80, 40, 20, 0.10)',
    hairlineHi:'rgba(80, 40, 20, 0.14)',
    accent:    '#FF4D6E',
    accentHi:  '#D9304F',
    accentDeep:'#C9264A',
    accentSoft:'rgba(255, 77, 110, 0.14)',
    accentRing:'rgba(255, 77, 110, 0.30)',
    good:      '#2B9E5F',
    radius:    18,
    style:     'light',
  },
}

export function getTheme(id) {
  return THEMES[id] || THEMES[DEFAULT_TEMPLATE]
}

// Public catalog the chooser surfaces. Order matters: the first entry
// is what new operators get by default if they never picked one.
export const TEMPLATE_CATALOG = TEMPLATE_IDS.map((id) => {
  const t = THEMES[id]
  return {
    id: t.id,
    name: t.name,
    tagline: t.tagline,
    description: t.description,
    swatches: [t.canvas, t.surface, t.accent, t.ink],
    style: t.style,
  }
})
