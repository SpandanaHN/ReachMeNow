/**
 * Template registry — single source of truth for the three canonical
 * ReachMeNow profile templates. Every consumer (profile renderer,
 * preview, chooser, onboarding) imports from here.
 */
import EditorialSerif from './EditorialSerif'
import OperatorDark   from './OperatorDark'
import StudioWarm     from './StudioWarm'

import {
  THEMES,
  TEMPLATE_CATALOG,
  TEMPLATE_IDS,
  DEFAULT_TEMPLATE,
  getTheme,
} from './themes'

const REGISTRY = {
  'editorial-serif': EditorialSerif,
  'operator-dark':   OperatorDark,
  'studio-warm':     StudioWarm,
}

// Aliases for legacy template ids that may still live on existing
// profiles. Keep these mapping forwards so old rows render with the
// closest match instead of breaking.
const LEGACY_ALIASES = {
  universal:        'editorial-serif',
  professional:     'editorial-serif',
  mentor:           'editorial-serif',
  developer:        'operator-dark',
  creator:          'studio-warm',
  freelancer:       'studio-warm',
  'minimal-classic':'editorial-serif',
}

export function resolveTemplateId(id) {
  if (!id) return DEFAULT_TEMPLATE
  if (REGISTRY[id]) return id
  if (LEGACY_ALIASES[id]) return LEGACY_ALIASES[id]
  return DEFAULT_TEMPLATE
}

export function getTemplate(id) {
  return REGISTRY[resolveTemplateId(id)]
}

export {
  EditorialSerif,
  OperatorDark,
  StudioWarm,
  THEMES,
  TEMPLATE_CATALOG,
  TEMPLATE_IDS,
  DEFAULT_TEMPLATE,
  getTheme,
}
