import { useEffect, useMemo, useState } from 'react'
import { Brain, Eye, EyeOff, Loader2, Plus, Save, Sparkles, Wand2, X } from 'lucide-react'
import { EP_C, RAISED_CARD, RAISED_INPUT, RAISED_INPUT_FOCUS } from './SectionCard'
import { getNichePreset, isQualificationEmpty } from '../../lib/qualificationPresets'
import { authedFetch } from '../../lib/chatbotApi'

const DEFAULT_SETTINGS = {
  ideal_lead_description: '',
  min_budget: 1000,
  max_timeline_weeks: 12,
  qualification_score_threshold: 70,
  welcome_message: '',
  qualification_questions: [],
  booking_link: '',
}

function parseQuestions(raw) {
  if (Array.isArray(raw)) return raw
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function buildPromptPreview(settings, displayName, fields) {
  const lines = []
  lines.push(`You are the AI assistant for ${displayName || 'this operator'}.`)
  lines.push('You qualify visitors before they can book a session.')
  lines.push('')

  if (settings.ideal_lead_description?.trim()) {
    lines.push('IDEAL LEAD PROFILE')
    lines.push(settings.ideal_lead_description.trim())
    lines.push('')
  }

  const criteria = []
  if (fields.min_budget.visible) {
    const budgetLabel = fields.min_budget.promptLabel || 'Minimum budget'
    criteria.push(`- ${budgetLabel}: $${Number(settings.min_budget || 0).toLocaleString()}`)
  }
  if (fields.max_timeline_weeks.visible) {
    const phrasing = fields.max_timeline_weeks.promptPhrasing || 'Maximum timeline: {value} weeks'
    criteria.push('- ' + phrasing.replace('{value}', settings.max_timeline_weeks || 0))
  }
  if (fields.qualification_score_threshold.visible) {
    criteria.push(`- Minimum fit score before booking: ${settings.qualification_score_threshold || 0}/100`)
  }
  if (criteria.length) {
    lines.push('QUALIFICATION CRITERIA')
    lines.push(...criteria)
  }

  if (settings.qualification_questions?.length) {
    lines.push('')
    lines.push('SCREENING QUESTIONS')
    settings.qualification_questions.forEach((q, i) => lines.push(`${i + 1}. ${q}`))
  }

  if (settings.welcome_message?.trim()) {
    lines.push('')
    lines.push('WELCOME MESSAGE')
    lines.push(settings.welcome_message.trim())
  }

  return lines.join('\n')
}

function FieldLabel({ children, hint }) {
  return (
    <div className="mb-1.5">
      <label style={{
        color: EP_C.sub, fontSize: 11, fontWeight: 700,
        letterSpacing: '0.12em', textTransform: 'uppercase',
      }}>
        {children}
      </label>
      {hint && <p style={{ color: EP_C.subDim, fontSize: 12, marginTop: 4, lineHeight: 1.5 }}>{hint}</p>}
    </div>
  )
}

function TextField({ value, onChange, placeholder, type = 'text', min, max }) {
  const [focused, setFocused] = useState(false)
  return (
    <div
      className="rounded-lg transition-all"
      style={{
        background: EP_C.surface,
        border: `1px solid ${focused ? EP_C.accent : EP_C.hairline}`,
        boxShadow: focused ? RAISED_INPUT_FOCUS : RAISED_INPUT,
      }}
    >
      <input
        type={type}
        value={value ?? ''}
        onChange={(e) => onChange(type === 'number' ? Number(e.target.value) : e.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        placeholder={placeholder}
        min={min}
        max={max}
        className="w-full bg-transparent rounded-lg py-2.5 px-3 outline-none"
        style={{ color: EP_C.ink, fontSize: 14 }}
      />
    </div>
  )
}

function TextArea({ value, onChange, placeholder, rows = 5 }) {
  const [focused, setFocused] = useState(false)
  return (
    <div
      className="rounded-lg transition-all"
      style={{
        background: EP_C.surface,
        border: `1px solid ${focused ? EP_C.accent : EP_C.hairline}`,
        boxShadow: focused ? RAISED_INPUT_FOCUS : RAISED_INPUT,
      }}
    >
      <textarea
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        placeholder={placeholder}
        rows={rows}
        className="w-full bg-transparent rounded-lg py-2.5 px-3 outline-none resize-none"
        style={{ color: EP_C.ink, fontSize: 14, lineHeight: 1.55 }}
      />
    </div>
  )
}

export default function QualificationSection({ userId, displayName, role, getProfileData }) {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [savedAt, setSavedAt] = useState(null)
  const [error, setError] = useState('')
  const [showPrompt, setShowPrompt] = useState(false)
  const [newQuestion, setNewQuestion] = useState('')
  const [seededFromNiche, setSeededFromNiche] = useState(false)
  const [generatingQuestions, setGeneratingQuestions] = useState(false)
  const [generateError, setGenerateError] = useState('')
  const [generateMode, setGenerateMode] = useState('replace') // 'replace' | 'append'

  const preset = useMemo(() => getNichePreset(role), [role])
  const fields = preset.fields

  const applyPreset = () => {
    setSettings((prev) => ({
      ...prev,
      ...preset.seed,
      qualification_questions: [...preset.seed.qualification_questions],
    }))
  }

  useEffect(() => {
    if (!userId) return
    let cancelled = false
    const seedFromNiche = (baseline) => {
      const niche = getNichePreset(role)
      return {
        ...baseline,
        ...niche.seed,
        qualification_questions: [...niche.seed.qualification_questions],
      }
    }
    const load = async () => {
      try {
        const res = await authedFetch(`/qualification-settings/${userId}`)
        if (!res.ok) throw new Error('fetch failed')
        const data = await res.json()
        if (cancelled) return
        const loaded = {
          ...DEFAULT_SETTINGS,
          ...data,
          qualification_questions: parseQuestions(data.qualification_questions),
        }
        if (isQualificationEmpty(loaded) && role && role !== 'Other') {
          setSettings(seedFromNiche(loaded))
          setSeededFromNiche(true)
        } else {
          setSettings(loaded)
        }
      } catch {
        if (cancelled) return
        if (role && role !== 'Other') {
          setSettings(seedFromNiche(DEFAULT_SETTINGS))
          setSeededFromNiche(true)
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => { cancelled = true }
  }, [userId, role])

  const update = (field, value) => setSettings((prev) => ({ ...prev, [field]: value }))

  const addQuestion = () => {
    const q = newQuestion.trim()
    if (!q) return
    update('qualification_questions', [...(settings.qualification_questions || []), q])
    setNewQuestion('')
  }

  const removeQuestion = (i) => {
    update('qualification_questions', settings.qualification_questions.filter((_, j) => j !== i))
  }

  const generateWithAI = async () => {
    setGeneratingQuestions(true)
    setGenerateError('')
    try {
      const res = await authedFetch('/generate-screening-questions', {
        method: 'POST',
        body: JSON.stringify({
          role: role || 'operator',
          ideal_lead_description: settings.ideal_lead_description || '',
        }),
      })
      if (!res.ok) throw new Error('generate failed')
      const data = await res.json()
      const fresh = Array.isArray(data.questions) ? data.questions : []
      if (!fresh.length) {
        setGenerateError('No questions came back. Try again or refine your description.')
        return
      }
      if (generateMode === 'append') {
        const existing = settings.qualification_questions || []
        const merged = [...existing]
        for (const q of fresh) if (!merged.includes(q)) merged.push(q)
        update('qualification_questions', merged.slice(0, 8))
      } else {
        update('qualification_questions', fresh)
      }
    } catch (e) {
      setGenerateError('Could not reach the AI. Check the chatbot service and try again.')
    } finally {
      setGeneratingQuestions(false)
    }
  }

  const handleSave = async () => {
    if (!userId) return
    setSaving(true)
    setError('')
    try {
      const payload = {
        ...settings,
        qualification_questions: JSON.stringify(settings.qualification_questions || []),
      }
      const res = await authedFetch(`/qualification-settings/${userId}`, {
        method: 'POST',
        body: JSON.stringify(payload),
      })
      if (!res.ok) throw new Error('save failed')
      try {
        // Re-ingest with the full profile so the persona prompt picks
        // up the new niche-aware qualification phrasing. Fallback to
        // display_name only if the parent didn't pass a getter (e.g.
        // when this component is used outside EditProfile).
        const profileData = typeof getProfileData === 'function'
          ? getProfileData()
          : { id: userId, display_name: displayName, role }
        await authedFetch('/ingest-profile', {
          method: 'POST',
          body: JSON.stringify({ user_id: userId, profile_data: profileData }),
        })
      } catch { /* ingest is best-effort */ }
      setSavedAt(Date.now())
    } catch (e) {
      setError('Could not save. Check the chatbot service and try again.')
    } finally {
      setSaving(false)
    }
  }

  const promptPreview = buildPromptPreview(settings, displayName, fields)

  // Build the numeric criteria grid dynamically. Only show fields the
  // current niche wants visible. Width adapts so 1 or 2 visible fields
  // still feel intentional.
  const numericFields = [
    { key: 'min_budget', cfg: fields.min_budget, props: { type: 'number', min: 0 } },
    { key: 'max_timeline_weeks', cfg: fields.max_timeline_weeks, props: { type: 'number', min: 0 } },
    { key: 'qualification_score_threshold', cfg: fields.qualification_score_threshold, props: { type: 'number', min: 0, max: 100 } },
  ].filter((f) => f.cfg.visible)

  const numericGridCols = numericFields.length === 1
    ? 'grid-cols-1'
    : numericFields.length === 2
      ? 'grid-cols-1 md:grid-cols-2'
      : 'grid-cols-1 md:grid-cols-3'

  return (
    <section style={{ marginBottom: 24 }}>
      <div className="flex items-start justify-between gap-4 mb-3">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span
              className="inline-flex items-center justify-center rounded-lg"
              style={{
                width: 26, height: 26,
                background: EP_C.accentSoft,
                color: EP_C.accent,
              }}
            >
              <Brain size={14} strokeWidth={2.2} />
            </span>
            <h2 style={{ color: EP_C.ink, fontSize: 15, fontWeight: 600, letterSpacing: '-0.005em' }}>
              How my AI qualifies leads
            </h2>
            {role && role !== 'Other' && (
              <span
                className="inline-flex items-center rounded-full px-2 py-0.5"
                style={{
                  background: EP_C.accentSoft,
                  color: EP_C.accent,
                  border: `1px solid ${EP_C.accent}33`,
                  fontSize: 10, fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase',
                }}
              >
                {preset.label} mode
              </span>
            )}
          </div>
          <p style={{ color: EP_C.sub, fontSize: 12, lineHeight: 1.5, maxWidth: 560 }}>
            This is the knowledge base your chatbot reads before it talks to a visitor. The fields
            here adapt to your role, so you only see what matters for how <strong>{preset.labelPlural || preset.label}</strong> qualify leads.
          </p>
        </div>
        {role && role !== 'Other' && !loading && (
          <button
            onClick={applyPreset}
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 shrink-0 transition-all"
            style={{
              background: EP_C.surface,
              color: EP_C.accent,
              border: `1px solid ${EP_C.accent}40`,
              fontSize: 12, fontWeight: 600,
            }}
            onMouseOver={(e) => { e.currentTarget.style.background = EP_C.accentSoft }}
            onMouseOut={(e) => { e.currentTarget.style.background = EP_C.surface }}
            title={`Reset to the starting point for ${preset.labelPlural || preset.label}`}
          >
            <Wand2 size={12} strokeWidth={2.2} />
            Use defaults for {preset.label}
          </button>
        )}
      </div>

      {seededFromNiche && (
        <div
          className="rounded-lg flex items-start gap-2 mb-3 px-3 py-2"
          style={{
            background: EP_C.accentSoft,
            border: `1px solid ${EP_C.accent}33`,
            color: EP_C.ink,
            fontSize: 12,
            lineHeight: 1.5,
          }}
        >
          <Sparkles size={13} strokeWidth={2.2} style={{ color: EP_C.accent, marginTop: 2 }} />
          <div style={{ flex: 1 }}>
            We pre-filled this with a starting point for <strong>{preset.labelPlural || preset.label}</strong>. Edit anything
            to match how you actually qualify leads, then hit save.
          </div>
          <button
            onClick={() => setSeededFromNiche(false)}
            aria-label="Dismiss"
            style={{ color: EP_C.sub, fontSize: 14, lineHeight: 1, padding: '0 4px' }}
          >
            ×
          </button>
        </div>
      )}

      <div
        className="rounded-2xl"
        style={{
          background: EP_C.surface,
          border: `1px solid ${EP_C.hairline}`,
          padding: 20,
          boxShadow: RAISED_CARD,
        }}
      >
        {loading ? (
          <div className="flex items-center gap-2" style={{ color: EP_C.sub, fontSize: 13 }}>
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            Loading your qualification settings…
          </div>
        ) : (
          <>
            {/* Ideal lead description */}
            {fields.ideal_lead_description.visible && (
              <div className="mb-5">
                <FieldLabel hint={fields.ideal_lead_description.hint}>
                  {fields.ideal_lead_description.label}
                </FieldLabel>
                <TextArea
                  value={settings.ideal_lead_description}
                  onChange={(v) => update('ideal_lead_description', v)}
                  placeholder={fields.ideal_lead_description.placeholder}
                  rows={fields.ideal_lead_description.rows || 5}
                />
              </div>
            )}

            {/* Numeric criteria (filtered by visibility) */}
            {numericFields.length > 0 && (
              <div className={`grid ${numericGridCols} gap-3 mb-5`}>
                {numericFields.map(({ key, cfg, props }) => (
                  <div key={key}>
                    <FieldLabel hint={cfg.hint}>{cfg.label}</FieldLabel>
                    <TextField
                      {...props}
                      value={settings[key]}
                      onChange={(v) => update(key, v)}
                      placeholder={cfg.placeholder}
                    />
                  </div>
                ))}
              </div>
            )}

            {/* Welcome message */}
            {fields.welcome_message.visible && (
              <div className="mb-5">
                <FieldLabel hint={fields.welcome_message.hint}>
                  {fields.welcome_message.label}
                </FieldLabel>
                <TextArea
                  value={settings.welcome_message}
                  onChange={(v) => update('welcome_message', v)}
                  placeholder="Hey! I'm here to learn about your project before we book. What are you building?"
                  rows={2}
                />
              </div>
            )}

            {/* Screening questions */}
            {fields.qualification_questions.visible && (
              <div className="mb-5">
                <div className="flex items-start justify-between gap-3 mb-1.5">
                  <FieldLabel hint={fields.qualification_questions.hint}>
                    {fields.qualification_questions.label}
                  </FieldLabel>
                  <div className="flex items-center gap-2 shrink-0">
                    <select
                      value={generateMode}
                      onChange={(e) => setGenerateMode(e.target.value)}
                      className="rounded-md outline-none"
                      style={{
                        background: EP_C.surface,
                        border: `1px solid ${EP_C.hairline}`,
                        color: EP_C.sub,
                        fontSize: 11,
                        padding: '4px 6px',
                      }}
                      aria-label="How AI-generated questions are applied"
                    >
                      <option value="replace">Replace</option>
                      <option value="append">Add to list</option>
                    </select>
                    <button
                      onClick={generateWithAI}
                      disabled={generatingQuestions}
                      className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 transition-all"
                      style={{
                        background: EP_C.accentSoft,
                        color: EP_C.accent,
                        border: `1px solid ${EP_C.accent}40`,
                        fontSize: 11, fontWeight: 600,
                        cursor: generatingQuestions ? 'wait' : 'pointer',
                      }}
                      onMouseOver={(e) => {
                        if (generatingQuestions) return
                        e.currentTarget.style.background = `${EP_C.accent}22`
                      }}
                      onMouseOut={(e) => { e.currentTarget.style.background = EP_C.accentSoft }}
                      title={`Generate questions tailored to ${preset.label} + your audience description`}
                    >
                      {generatingQuestions
                        ? <Loader2 className="w-3 h-3 animate-spin" />
                        : <Sparkles size={11} strokeWidth={2.4} />}
                      {generatingQuestions ? 'Thinking…' : 'Generate with AI'}
                    </button>
                  </div>
                </div>
                {generateError && (
                  <div
                    className="rounded-md px-3 py-2 mb-2"
                    style={{
                      background: 'rgba(220,38,38,0.10)',
                      border: '1px solid rgba(220,38,38,0.30)',
                      color: EP_C.danger,
                      fontSize: 12,
                    }}
                  >
                    {generateError}
                  </div>
                )}
                {settings.qualification_questions?.length > 0 && (
                  <div className="flex flex-col gap-1.5 mb-2">
                    {settings.qualification_questions.map((q, i) => (
                      <div
                        key={i}
                        className="flex items-center justify-between gap-2 rounded-lg px-3 py-2"
                        style={{
                          background: EP_C.accentSoft,
                          border: `1px solid ${EP_C.accent}26`,
                        }}
                      >
                        <span style={{ color: EP_C.ink, fontSize: 13, flex: 1 }}>{q}</span>
                        <button
                          onClick={() => removeQuestion(i)}
                          className="inline-flex items-center justify-center w-5 h-5 rounded-md transition-colors"
                          style={{ color: EP_C.sub }}
                          onMouseOver={(e) => { e.currentTarget.style.color = EP_C.danger; e.currentTarget.style.background = 'rgba(220,38,38,0.10)' }}
                          onMouseOut={(e) => { e.currentTarget.style.color = EP_C.sub; e.currentTarget.style.background = 'transparent' }}
                          aria-label={`Remove question ${i + 1}`}
                        >
                          <X className="w-3.5 h-3.5" strokeWidth={2.2} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
                <div className="flex gap-2">
                  <div style={{ flex: 1 }}>
                    <TextField
                      value={newQuestion}
                      onChange={setNewQuestion}
                      placeholder="e.g. What's your monthly budget?"
                    />
                  </div>
                  <button
                    onClick={addQuestion}
                    disabled={!newQuestion.trim()}
                    className="inline-flex items-center gap-1.5 rounded-lg px-4 py-2 transition-all"
                    style={{
                      background: newQuestion.trim()
                        ? `linear-gradient(180deg, ${EP_C.accent} 0%, ${EP_C.accentHi} 100%)`
                        : 'var(--db-surface-up)',
                      color: newQuestion.trim() ? '#FFFFFF' : EP_C.subDim,
                      border: `1px solid ${newQuestion.trim() ? EP_C.accentHi : EP_C.hairline}`,
                      fontSize: 13, fontWeight: 600,
                      cursor: newQuestion.trim() ? 'pointer' : 'default',
                    }}
                  >
                    <Plus size={13} strokeWidth={2.4} />
                    Add
                  </button>
                </div>
              </div>
            )}

            {/* Prompt preview toggle */}
            <div
              className="rounded-lg"
              style={{
                background: 'var(--db-surface-up)',
                border: `1px solid ${EP_C.hairline}`,
              }}
            >
              <button
                onClick={() => setShowPrompt((s) => !s)}
                className="w-full flex items-center justify-between gap-2 px-3 py-2.5 transition-colors"
                style={{ color: EP_C.ink, fontSize: 12, fontWeight: 600 }}
              >
                <span className="inline-flex items-center gap-2">
                  <Sparkles size={13} strokeWidth={2.2} style={{ color: EP_C.accent }} />
                  See the prompt your AI receives
                </span>
                {showPrompt
                  ? <EyeOff size={13} strokeWidth={2.2} style={{ color: EP_C.sub }} />
                  : <Eye   size={13} strokeWidth={2.2} style={{ color: EP_C.sub }} />}
              </button>
              {showPrompt && (
                <pre
                  className="px-3 pb-3 whitespace-pre-wrap"
                  style={{
                    color: EP_C.ink,
                    fontSize: 12,
                    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                    lineHeight: 1.6,
                    margin: 0,
                    borderTop: `1px dashed ${EP_C.hairline}`,
                    paddingTop: 12,
                  }}
                >
                  {promptPreview}
                </pre>
              )}
            </div>

            {/* Save row */}
            <div className="flex items-center justify-between mt-5">
              <div style={{ fontSize: 12, color: error ? EP_C.danger : EP_C.sub }}>
                {error
                  ? error
                  : savedAt
                    ? 'Saved. Your AI is using the new criteria.'
                    : 'Changes apply to the chatbot the next time it talks to a visitor.'}
              </div>
              <button
                onClick={handleSave}
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-lg px-4 py-2 transition-all"
                style={{
                  background: `linear-gradient(180deg, ${EP_C.accent} 0%, ${EP_C.accentHi} 100%)`,
                  color: '#FFFFFF',
                  border: `1px solid ${EP_C.accentHi}`,
                  fontSize: 13, fontWeight: 600,
                  boxShadow: `0 6px 14px -6px ${EP_C.accent}88`,
                  opacity: saving ? 0.7 : 1,
                  cursor: saving ? 'wait' : 'pointer',
                }}
              >
                {saving
                  ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  : <Save size={13} strokeWidth={2.2} />}
                {saving ? 'Saving' : 'Save knowledge base'}
              </button>
            </div>
          </>
        )}
      </div>
    </section>
  )
}
