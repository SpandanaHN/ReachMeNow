import { useEffect, useState } from 'react'
import { Loader2, RefreshCw, Sparkles } from 'lucide-react'
import { authedFetch } from '../../lib/chatbotApi'

/**
 * AI-driven onboarding deep-dive. Given the operator's role and any
 * known profile context, asks Groq for 4–6 role-specific questions and
 * collects free-form answers into a `[{question, answer}]` list.
 *
 * Stateless wrt persistence: the parent owns `value` (the QA list) and
 * `onChange`, so it can save to wherever it wants (qualification
 * settings, Supabase, transient memory during MagicConfirm, etc.).
 *
 * Styling is plugged in via the `theme` prop so this works inside both
 * the cream onboarding chrome AND the dark MagicConfirm chrome without
 * hardcoding either palette.
 */
export default function DeepDiveQuestions({
  role,
  knownContext = '',
  value = [],
  onChange,
  theme,
  title = 'Tell us how you work',
  subtitle = 'A few role-specific questions so your AI can talk like you, not like every other chatbot.',
  autoGenerate = true,
}) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [hasGenerated, setHasGenerated] = useState(false)

  const t = {
    ink:        '#1A1814',
    sub:        '#6B665E',
    subDim:     '#9A9389',
    surface:    '#FFFFFF',
    surfaceUp:  '#F5F0E6',
    hairline:   '#E8DFD0',
    accent:     '#3D7BFF',
    accentHi:   '#1B4FE0',
    accentSoft: 'rgba(61, 123, 255, 0.10)',
    danger:     '#DC2626',
    ...(theme || {}),
  }

  const fetchQuestions = async () => {
    setLoading(true)
    setError('')
    try {
      const res = await authedFetch('/generate-onboarding-questions', {
        method: 'POST',
        body: JSON.stringify({
          role: role || 'operator',
          known_context: knownContext || '',
        }),
      })
      if (!res.ok) throw new Error('generate failed')
      const data = await res.json()
      const fresh = Array.isArray(data.questions) ? data.questions : []
      if (!fresh.length) {
        setError("AI didn't come back with questions. Try regenerating.")
        return
      }
      // Preserve any existing answers when regenerating: match by
      // question text so the operator doesn't lose what they typed.
      const prevByQ = Object.fromEntries(
        (value || []).map((row) => [row.question, row.answer])
      )
      onChange(fresh.map((q) => ({ question: q, answer: prevByQ[q] || '' })))
      setHasGenerated(true)
    } catch {
      setError("Couldn't reach the AI. Make sure the chatbot service is running.")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    // Auto-generate once when the section mounts with no existing Q&A.
    // Skip if the parent passed `autoGenerate={false}` or already has
    // questions hydrated from saved state.
    if (!autoGenerate) return
    if (value && value.length > 0) {
      setHasGenerated(true)
      return
    }
    if (!role) return
    fetchQuestions()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [role, autoGenerate])

  const updateAnswer = (i, answer) => {
    onChange((value || []).map((row, j) => (j === i ? { ...row, answer } : row)))
  }

  return (
    <div>
      {/* Section header */}
      <div className="flex items-start justify-between gap-3 mb-3">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span
              className="inline-flex items-center justify-center rounded-md"
              style={{
                width: 22, height: 22,
                background: t.accentSoft,
                color: t.accent,
              }}
            >
              <Sparkles size={12} strokeWidth={2.2} />
            </span>
            <h3 style={{ color: t.ink, fontSize: 15, fontWeight: 600, letterSpacing: '-0.005em' }}>
              {title}
            </h3>
          </div>
          <p style={{ color: t.sub, fontSize: 12, lineHeight: 1.5, maxWidth: 540 }}>
            {subtitle}
          </p>
        </div>
        {hasGenerated && (
          <button
            type="button"
            onClick={fetchQuestions}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 shrink-0 transition-all"
            style={{
              background: t.accentSoft,
              color: t.accent,
              border: `1px solid ${t.accent}40`,
              fontSize: 11, fontWeight: 600,
              cursor: loading ? 'wait' : 'pointer',
            }}
            title="Regenerate a fresh set tailored to your role"
          >
            {loading
              ? <Loader2 className="w-3 h-3 animate-spin" />
              : <RefreshCw size={11} strokeWidth={2.4} />}
            {loading ? 'Thinking…' : 'Regenerate'}
          </button>
        )}
      </div>

      {/* Error banner */}
      {error && (
        <div
          className="rounded-md px-3 py-2 mb-3"
          style={{
            background: 'rgba(220,38,38,0.10)',
            border: '1px solid rgba(220,38,38,0.30)',
            color: t.danger,
            fontSize: 12,
          }}
        >
          {error}
        </div>
      )}

      {/* First-time loading */}
      {loading && (!value || value.length === 0) && (
        <div
          className="flex items-center gap-2 rounded-lg px-4 py-6 justify-center"
          style={{
            background: t.surfaceUp,
            border: `1px dashed ${t.hairline}`,
            color: t.sub,
            fontSize: 13,
          }}
        >
          <Loader2 className="w-4 h-4 animate-spin" />
          Composing questions tailored to {role || 'your role'}…
        </div>
      )}

      {/* Q&A list */}
      {value && value.length > 0 && (
        <div className="flex flex-col gap-3">
          {value.map((row, i) => (
            <div
              key={i}
              className="rounded-lg"
              style={{
                background: t.surface,
                border: `1px solid ${t.hairline}`,
                padding: 14,
              }}
            >
              <label
                style={{
                  display: 'block',
                  color: t.ink, fontSize: 13, fontWeight: 600, lineHeight: 1.45,
                  marginBottom: 8,
                }}
              >
                {row.question}
              </label>
              <textarea
                value={row.answer}
                onChange={(e) => updateAnswer(i, e.target.value)}
                placeholder="Your answer (in your own words)"
                rows={2}
                className="w-full rounded-md outline-none resize-none"
                style={{
                  background: t.surfaceUp,
                  border: `1px solid ${t.hairline}`,
                  color: t.ink,
                  fontSize: 13, lineHeight: 1.55,
                  padding: '8px 10px',
                }}
              />
            </div>
          ))}
        </div>
      )}

      {/* Empty state CTA when auto-generate was disabled */}
      {!autoGenerate && (!value || value.length === 0) && !loading && (
        <button
          type="button"
          onClick={fetchQuestions}
          className="inline-flex items-center gap-1.5 rounded-md px-3 py-2 transition-all"
          style={{
            background: t.accent,
            color: '#FFFFFF',
            border: `1px solid ${t.accentHi}`,
            fontSize: 12, fontWeight: 600,
          }}
        >
          <Sparkles size={12} strokeWidth={2.4} />
          Generate role-specific questions
        </button>
      )}
    </div>
  )
}
