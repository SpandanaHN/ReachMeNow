import { useState } from 'react'
import { Plus, X } from 'lucide-react'
import { EP_C, RAISED_CARD, RAISED_INPUT, RAISED_INPUT_FOCUS } from './SectionCard'

export default function SkillsSection({ skills, setSkills }) {
  const [input, setInput] = useState('')
  const [focused, setFocused] = useState(false)

  const addSkill = () => {
    const trimmed = input.trim()
    if (trimmed && !skills.includes(trimmed)) {
      setSkills([...skills, trimmed])
      setInput('')
    }
  }

  const removeSkill = (index) => setSkills(skills.filter((_, i) => i !== index))

  return (
    <section style={{ marginBottom: 24 }}>
      <div className="mb-3">
        <h2 style={{ color: EP_C.ink, fontSize: 15, fontWeight: 600, letterSpacing: '-0.005em' }}>
          Skills
        </h2>
        <p className="mt-0.5" style={{ color: EP_C.sub, fontSize: 12, lineHeight: 1.5 }}>
          Add the tags your AI uses to gauge fit.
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
        {skills.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-3">
            {skills.map((skill, index) => (
              <span
                key={index}
                className="inline-flex items-center gap-1.5 rounded-full pl-3 pr-1.5 py-1"
                style={{
                  background: EP_C.accentSoft,
                  color: EP_C.accentHi,
                  border: `1px solid ${EP_C.accent}26`,
                  fontSize: 12, fontWeight: 500,
                }}
              >
                {skill}
                <button
                  onClick={() => removeSkill(index)}
                  className="inline-flex items-center justify-center w-4 h-4 rounded-full transition-all"
                  style={{ color: EP_C.accentHi }}
                  onMouseOver={(e) => {
                    e.currentTarget.style.background = EP_C.accent
                    e.currentTarget.style.color = '#FFFFFF'
                  }}
                  onMouseOut={(e) => {
                    e.currentTarget.style.background = 'transparent'
                    e.currentTarget.style.color = EP_C.accentHi
                  }}
                  aria-label={`Remove ${skill}`}
                >
                  <X className="w-3 h-3" strokeWidth={2.4} />
                </button>
              </span>
            ))}
          </div>
        )}

        <div className="flex gap-2">
          <div
            className="flex-1 rounded-lg transition-all"
            style={{
              background: EP_C.surface,
              border: `1px solid ${focused ? EP_C.accent : EP_C.hairline}`,
              boxShadow: focused ? RAISED_INPUT_FOCUS : RAISED_INPUT,
            }}
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addSkill())}
              placeholder="Add a skill, press Enter or click Add"
              className="w-full bg-transparent rounded-lg py-2.5 px-3 outline-none"
              style={{ color: EP_C.ink, fontSize: 13 }}
            />
          </div>
          <button
            onClick={addSkill}
            disabled={!input.trim()}
            className="inline-flex items-center gap-1.5 rounded-lg px-4 py-2 transition-all"
            style={{
              background: input.trim()
                ? `linear-gradient(180deg, ${EP_C.accent} 0%, ${EP_C.accentHi} 100%)`
                : 'var(--db-surface-up)',
              color: input.trim() ? '#FFFFFF' : EP_C.subDim,
              border: `1px solid ${input.trim() ? EP_C.accentHi : EP_C.hairline}`,
              fontSize: 13, fontWeight: 600,
              boxShadow: input.trim() ? `0 4px 10px -3px ${EP_C.accent}66` : 'none',
              cursor: input.trim() ? 'pointer' : 'default',
            }}
          >
            <Plus size={13} strokeWidth={2.4} />
            Add
          </button>
        </div>
      </div>
    </section>
  )
}
