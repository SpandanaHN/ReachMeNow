/**
 * Single source of truth for ReachMeNow color tokens — derived from the
 * V4 landing page so every other route (auth, onboarding, dashboard,
 * marketing) shares the same cobalt / ice palette and atmospheric ink
 * tone.
 *
 * Import:
 *   import { COLORS as C } from '../lib/theme'
 *
 * Pair with the typography tokens in `lib/typography.js`:
 *   import { FONT_SANS as SANS, FONT_SERIF as SERIF, TYPE } from '../lib/typography'
 */

export const COLORS = {
  // Base surfaces (deep navy → near-black layered gradient)
  bg:         '#02040C',
  bg1:        '#04060F',
  bg2:        '#070B1A',
  bg3:        '#0B1228',

  // Card / panel surfaces (translucent navy with cobalt tint)
  surface:    'rgba(11, 18, 40, 0.55)',
  surfaceSolid: '#0B1228',
  surfaceUp:  'rgba(11, 18, 40, 0.75)',

  // Text ramp (light cool-white → faint cobalt-gray)
  ink:        '#E6ECFA',
  ink2:       '#B9C2DB',
  inkDim:     '#6B779B',
  inkFaint:   '#3E4868',
  inkGhost:   '#202944',

  // Cobalt brand ramp
  blue:       '#1B4FE0',
  blueSoft:   '#3D7BFF',
  blueBright: '#5B92FF',

  // Cool accents
  cyan:       '#5BD4FF',
  ice:        '#A8D2FF',
  pale:       '#C7D6FB',

  // Semantic accents
  emerald:    '#34D399',
  amber:      '#FBBF24',
  violet:     '#A78BFA',
  coral:      '#FB7185',

  // Hairlines + borders (cobalt at low opacity)
  hairline:   'rgba(91, 148, 255, 0.18)',
  hairline2:  'rgba(91, 148, 255, 0.30)',
}

// Common gradient strings reused across pages.
export const GRADIENTS = {
  // Headline / hero gradient (white → cobalt-pale)
  heroText:
    'linear-gradient(180deg, #FFFFFF 0%, #C7D6FB 60%, #8AA4D4 100%)',
  // Primary CTA button background
  ctaCobalt:
    'linear-gradient(135deg, #1B4FE0 0%, #3D7BFF 100%)',
  // Aurora ambient (used on page wrappers)
  aurora:
    'radial-gradient(ellipse 40% 30% at 15% 25%, rgba(27,79,224,0.24), transparent 60%),' +
    'radial-gradient(ellipse 35% 30% at 85% 75%, rgba(91,212,255,0.16), transparent 60%),' +
    'radial-gradient(ellipse 50% 35% at 50% 110%, rgba(61,123,255,0.20), transparent 60%)',
}

// Shadow tokens
export const SHADOWS = {
  ctaCobalt:
    '0 0 0 1px rgba(91,148,255,0.55), ' +
    '0 10px 36px -8px rgba(61,123,255,0.75), ' +
    'inset 0 1px 0 rgba(255,255,255,0.28)',
  card:
    '0 4px 12px rgba(0,0,0,0.30), ' +
    '0 30px 60px -20px rgba(0,0,0,0.40), ' +
    'inset 0 1px 0 rgba(167,210,255,0.10)',
}
