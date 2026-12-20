// Theme-aware tokens. Values resolve from CSS vars so the same palette
// works in light + dark without recomputing.
export const EP_C = {
  canvas:     'var(--db-canvas)',
  surface:    'var(--db-surface)',
  surfaceAlt: 'var(--db-surface-up)',
  ink:        'var(--db-ink)',
  sub:        'var(--db-sub)',
  subDim:     'var(--db-sub-dim)',
  hairline:   'var(--db-hairline)',
  hairlineHi: 'var(--db-hairline-hi)',
  accent:     'var(--db-accent)',
  accentHi:   'var(--db-accent-hi)',
  accentSoft: 'var(--db-accent-soft)',
  danger:     'var(--db-danger, #DC2626)',
}

// Soft elevation: cards lift gently off the cream canvas (Clera-flat)
export const RAISED_CARD = '0 1px 0 rgba(31,18,8,0.03), 0 4px 16px -8px rgba(31,18,8,0.08)'

// Almost-flat inputs: hairline border carries the work, shadow just hints depth
export const RAISED_INPUT = '0 1px 2px rgba(31,18,8,0.04)'
export const RAISED_INPUT_FOCUS = '0 0 0 3px rgba(0,119,182,0.15)'

export default function SectionCard({ title, description, action, children }) {
  return (
    <section style={{ marginBottom: 24 }}>
      <div className="flex items-start justify-between gap-4 mb-3">
        <div>
          <h2 style={{
            color: EP_C.ink, fontSize: 15, fontWeight: 600,
            letterSpacing: '-0.005em',
          }}>
            {title}
          </h2>
          {description && (
            <p className="mt-0.5" style={{ color: EP_C.sub, fontSize: 12, lineHeight: 1.5 }}>
              {description}
            </p>
          )}
        </div>
        {action}
      </div>
      <div
        className="rounded-2xl"
        style={{
          background: EP_C.surface,
          border: `1px solid ${EP_C.hairline}`,
          padding: 20,
          boxShadow: RAISED_CARD,
        }}
      >
        {children}
      </div>
    </section>
  )
}

export function AddRowButton({ label, onClick }) {
  return (
    <button
      onClick={onClick}
      className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 transition-all"
      style={{
        background: EP_C.surface,
        border: `1px solid ${EP_C.hairlineHi}`,
        color: EP_C.ink,
        fontSize: 12, fontWeight: 500,
      }}
      onMouseOver={(e) => { e.currentTarget.style.borderColor = EP_C.accent; e.currentTarget.style.color = EP_C.accent }}
      onMouseOut={(e) => { e.currentTarget.style.borderColor = EP_C.hairlineHi; e.currentTarget.style.color = EP_C.ink }}
    >
      {label}
    </button>
  )
}

export function FieldInput({ value, onChange, placeholder, type = 'text', className = '' }) {
  return (
    <input
      type={type}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className={`w-full rounded-lg py-2 px-3 transition-all outline-none ${className}`}
      style={{
        background: EP_C.surface,
        border: `1px solid ${EP_C.hairline}`,
        color: EP_C.ink,
        fontSize: 13,
        boxShadow: RAISED_INPUT,
      }}
      onFocus={(e) => {
        e.currentTarget.style.borderColor = EP_C.accent
        e.currentTarget.style.boxShadow = RAISED_INPUT_FOCUS
      }}
      onBlur={(e) => {
        e.currentTarget.style.borderColor = EP_C.hairline
        e.currentTarget.style.boxShadow = RAISED_INPUT
      }}
    />
  )
}

export function RemoveButton({ onClick, label = 'Remove' }) {
  return (
    <button
      onClick={onClick}
      className="self-center justify-self-center rounded-md px-2.5 py-1.5 transition-all"
      style={{
        color: EP_C.subDim,
        fontSize: 12, fontWeight: 500,
        background: 'transparent',
      }}
      onMouseOver={(e) => {
        e.currentTarget.style.color = EP_C.danger
        e.currentTarget.style.background = 'rgba(220,38,38,0.12)'
      }}
      onMouseOut={(e) => {
        e.currentTarget.style.color = EP_C.subDim
        e.currentTarget.style.background = 'transparent'
      }}
      aria-label={label}
    >
      {label}
    </button>
  )
}
