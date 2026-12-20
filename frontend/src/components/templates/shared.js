/**
 * Helpers shared by every template. Keeps the per-template files focused
 * on layout — formatting, derived values, and field fallbacks live here.
 */

export const PLACEHOLDER_AVATAR =
  'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=480&h=560&fit=crop&crop=face'

export function initials(name) {
  if (!name) return 'RM'
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return 'RM'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

export function firstName(name) {
  return (name || '').split(' ')[0] || ''
}

// Generate 7 visible weekday slots for the upcoming-calendar widget.
// Real availability would come from the chatbot's booking_slots API;
// this fallback gives every fresh profile a sensible-looking calendar
// without requiring slots to be wired up first.
export function buildCalendarSlots(rawSlots) {
  if (Array.isArray(rawSlots) && rawSlots.length) {
    return rawSlots.slice(0, 7).map((s, i) => ({
      day: s.day || ['Tue', 'Wed', 'Thu', 'Fri', 'Mon', 'Tue', 'Wed'][i],
      date: s.date || String(3 + i),
      status: s.status || 'Open',
    }))
  }
  const days = ['Tue', 'Wed', 'Thu', 'Fri', 'Mon', 'Tue', 'Wed']
  return days.map((day, i) => ({
    day,
    date: String(3 + i),
    status: i === 1 || i === 6 ? '—' : 'Open',
  }))
}

export function defaultOffers(profile) {
  const offers = Array.isArray(profile?.offers) && profile.offers.length
    ? profile.offers
    : null
  if (offers) return offers
  // Sensible defaults so a fresh profile reads as complete. The
  // operator can override these via the offers editor when they
  // configure pricing.
  return [
    {
      type: 'dm',
      title: 'Priority DM',
      subtitle: 'Personal reply within 48h.',
      price: '$120',
      cta: 'Send DM',
    },
    {
      type: 'call',
      title: 'Strategy Call',
      subtitle: '90 minutes. One focused decision.',
      price: 'Chat to unlock',
      cta: 'Chat to unlock',
    },
    {
      type: 'retainer',
      title: 'Retainer',
      subtitle: 'Six month engagement. Application required.',
      price: 'Chat to unlock',
      cta: 'Chat to unlock',
    },
  ]
}

export function formatNumber(n) {
  if (typeof n !== 'number') return n
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`.replace('.0k', 'k')
  return String(n)
}
