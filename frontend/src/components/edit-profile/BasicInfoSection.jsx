import { EP_C, RAISED_CARD, RAISED_INPUT, RAISED_INPUT_FOCUS } from './SectionCard'

const ROLES = [
  'Consultant', 'Creator', 'Coach', 'Freelancer',
  'Founder', 'Designer', 'Developer', 'Other',
]

export default function BasicInfoSection({
  displayName, setDisplayName,
  pronouns, setPronouns,
  oneLiner, setOneLiner,
  selectedRole, setSelectedRole,
  bio, setBio,
  avatarUrl, setAvatarUrl,
}) {
  return (
    <section style={{ marginBottom: 24 }}>
      <div className="mb-3">
        <h2 style={{ color: EP_C.ink, fontSize: 15, fontWeight: 600, letterSpacing: '-0.005em' }}>
          Basic information
        </h2>
        <p className="mt-0.5" style={{ color: EP_C.sub, fontSize: 12, lineHeight: 1.5 }}>
          Your name, role, and one-liner shape how your AI introduces you.
        </p>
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
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <Labeled label="Display name">
            <TextInput value={displayName} onChange={setDisplayName} placeholder="Your name" />
          </Labeled>
          <Labeled label="Pronouns">
            <TextInput value={pronouns} onChange={setPronouns} placeholder="e.g. He/him" />
          </Labeled>
        </div>

        <Labeled label="One-liner" className="mb-4">
          <TextInput value={oneLiner} onChange={setOneLiner} placeholder="What you do, in one line" />
        </Labeled>

        <div className="mb-4">
          <label
            className="block"
            style={{
              color: EP_C.sub, fontSize: 12,
              fontWeight: 600, letterSpacing: '0.04em',
              textTransform: 'uppercase', marginBottom: 8,
            }}
          >
            Role
          </label>
          <div className="flex flex-wrap gap-2">
            {ROLES.map((role) => {
              const isActive = selectedRole === role
              return (
                <button
                  key={role}
                  onClick={() => setSelectedRole(role)}
                  className="rounded-full px-4 py-1.5 transition-all"
                  style={{
                    background: isActive
                      ? `linear-gradient(180deg, ${EP_C.accent} 0%, ${EP_C.accentHi} 100%)`
                      : EP_C.surface,
                    color: isActive ? '#FFFFFF' : EP_C.ink,
                    border: `1px solid ${isActive ? EP_C.accentHi : EP_C.hairlineHi}`,
                    fontSize: 12, fontWeight: 500,
                    boxShadow: isActive ? `0 4px 10px -4px ${EP_C.accent}66` : 'none',
                  }}
                  onMouseOver={(e) => {
                    if (!isActive) e.currentTarget.style.borderColor = EP_C.accent
                  }}
                  onMouseOut={(e) => {
                    if (!isActive) e.currentTarget.style.borderColor = EP_C.hairlineHi
                  }}
                >
                  {role}
                </button>
              )
            })}
          </div>
        </div>

        <Labeled label="Bio" className="mb-4">
          <textarea
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            rows={4}
            placeholder="Tell visitors about your work and what you're open to."
            className="w-full rounded-lg py-2.5 px-3 outline-none resize-none transition-all"
            style={{
              background: EP_C.surface,
              border: `1px solid ${EP_C.hairline}`,
              color: EP_C.ink,
              fontSize: 13, lineHeight: 1.55,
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
        </Labeled>

        <Labeled label="Avatar URL">
          <TextInput value={avatarUrl} onChange={setAvatarUrl} placeholder="https://…" />
        </Labeled>
      </div>
    </section>
  )
}

function Labeled({ label, className = '', children }) {
  return (
    <div className={className}>
      <label
        className="block"
        style={{
          color: EP_C.sub, fontSize: 12,
          fontWeight: 600, letterSpacing: '0.04em',
          textTransform: 'uppercase', marginBottom: 8,
        }}
      >
        {label}
      </label>
      {children}
    </div>
  )
}

function TextInput({ value, onChange, placeholder }) {
  return (
    <input
      type="text"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="w-full rounded-lg py-2.5 px-3 outline-none transition-all"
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
