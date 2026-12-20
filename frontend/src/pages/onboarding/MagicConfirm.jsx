import { useState, useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { ArrowLeft, ArrowRight, Check, Sparkles, X, AlertCircle } from 'lucide-react'

import { useAuth } from '../../contexts/AuthContext'
import { supabase } from '../../lib/supabase'
import { ingestProfileToChatbot } from '../../lib/profileApi'
import OnboardingLayout, {
  OB_C, OB_SERIF, OB_RAISED_INPUT, OB_RAISED_INPUT_FOCUS,
} from './OnboardingLayout'
import DeepDiveQuestions from '../../components/onboarding/DeepDiveQuestions'
import { authedFetch } from '../../lib/chatbotApi'

// Compose the voice agent's structured qualification capture into a
// single free-form prose seed for the ideal-lead textarea. The voice
// flow collects `target_audience`, `use_case`, and a `qualification`
// object with budget/timeline/deal-breaker — fold them all together
// so the operator sees one paragraph they can edit.
function buildIdealLeadSeed(extracted) {
  if (!extracted) return ''
  if (extracted.ideal_lead_description?.trim()) return extracted.ideal_lead_description.trim()
  const lines = []
  if (extracted.target_audience) lines.push(`Target audience: ${extracted.target_audience}`)
  if (extracted.use_case)        lines.push(`Use case: ${extracted.use_case}`)
  const q = extracted.qualification || {}
  const numBits = []
  if (q.min_budget)             numBits.push(`min budget $${q.min_budget}`)
  if (q.max_timeline_weeks)     numBits.push(`max timeline ${q.max_timeline_weeks} weeks`)
  if (q.session_length_minutes) numBits.push(`${q.session_length_minutes}-min sessions`)
  if (numBits.length)           lines.push(numBits.join(' · '))
  if (q.expertise_areas)        lines.push(`Expertise areas: ${q.expertise_areas}`)
  if (q.deal_breaker)           lines.push(`Deal-breakers: ${q.deal_breaker}`)
  return lines.join('\n')
}

const ROLES = ['Consultant', 'Creator', 'Coach', 'Freelancer', 'Founder', 'Designer', 'Developer', 'Other']

// New operators land on the EditorialSerif template by default — it's
// the most broadly flattering of the three. They can swap to
// OperatorDark or StudioWarm any time from /templates.
const DEFAULT_TEMPLATE_ID = 'editorial-serif'

const REVEAL_DELAY_BASE = 200

export default function MagicConfirm() {
  const navigate = useNavigate()
  const location = useLocation()
  const { user } = useAuth()

  const extracted = location.state?.profile

  // ── Editable form state (seeded from extracted) ─────────────────────────
  const [displayName, setDisplayName] = useState(extracted?.display_name || '')
  const [pronouns, setPronouns] = useState(extracted?.pronouns || '')
  const [oneLiner, setOneLiner] = useState(extracted?.one_liner || '')
  const [role, setRole] = useState(extracted?.role || 'Other')
  const [bio, setBio] = useState(extracted?.bio || '')
  const [skills, setSkills] = useState(extracted?.skills || [])
  const [skillInput, setSkillInput] = useState('')
  const [workItems] = useState(extracted?.work_items || [])
  const [portfolioItems, setPortfolioItems] = useState(extracted?.portfolio_items || [])
  const [customLinks, setCustomLinks] = useState(extracted?.custom_links || [])
  const [socialLinks, setSocialLinks] = useState(extracted?.social_links || {})

  // Free-form ideal-lead description. Seeded from whatever the voice
  // agent (or magic extractor) inferred about the operator's target
  // audience + qualification rules. This is what brings the manual
  // path's chatbot training up to voice-flow parity.
  const [idealLeadDescription, setIdealLeadDescription] = useState(
    () => buildIdealLeadSeed(extracted)
  )

  // Deep-dive Q&A: AI-generated role-specific questions answered in the
  // operator's own voice. Persisted alongside qualification settings so
  // the persona prompt picks them up as OPERATOR CONTEXT. Seeded from
  // the voice flow's Phase 3.5 capture if the operator arrived here
  // from /onboarding/voice; otherwise DeepDiveQuestions auto-generates
  // a fresh set tailored to the extracted role.
  const [operatorQA, setOperatorQA] = useState(
    Array.isArray(extracted?.operator_qa) ? extracted.operator_qa : []
  )

  // Username with availability check
  const [username, setUsername] = useState(extracted?.suggested_username || '')
  const [usernameAvailable, setUsernameAvailable] = useState(true)
  const [checkingUsername, setCheckingUsername] = useState(false)

  // Progressive reveal animation tick
  const [revealStep, setRevealStep] = useState(0)
  useEffect(() => {
    if (!extracted) return
    const ticks = [400, 700, 1000, 1300, 1600]
    const timers = ticks.map((delay, idx) =>
      setTimeout(() => setRevealStep(idx + 1), delay + REVEAL_DELAY_BASE)
    )
    return () => timers.forEach(clearTimeout)
  }, [extracted])

  // Username availability (debounced)
  useEffect(() => {
    if (!username || username.length < 3) {
      setUsernameAvailable(false)
      return
    }
    const t = setTimeout(async () => {
      setCheckingUsername(true)
      const { error } = await supabase
        .from('profiles')
        .select('username')
        .eq('username', username)
        .neq('id', user?.id || '')
        .single()
      setUsernameAvailable(!!(error && error.code === 'PGRST116'))
      setCheckingUsername(false)
    }, 400)
    return () => clearTimeout(t)
  }, [username, user?.id])

  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  // Redirect to manual onboarding if user landed here without state.
  useEffect(() => {
    if (!extracted) navigate('/onboarding/magic-input', { replace: true })
  }, [extracted, navigate])

  if (!extracted) return null

  const cleanUsername = (input) =>
    input.toLowerCase().replace(/[^a-z0-9-]/g, '').substring(0, 24)

  const canSave =
    displayName.trim() &&
    oneLiner.trim() &&
    username.length >= 3 &&
    usernameAvailable &&
    !saving

  const addSkill = () => {
    const trimmed = skillInput.trim()
    if (!trimmed || skills.includes(trimmed)) return
    setSkills([...skills, trimmed])
    setSkillInput('')
  }
  const removeSkill = (i) => setSkills(skills.filter((_, j) => j !== i))

  const handleSave = async () => {
    if (!user || !canSave) return
    setSaving(true)
    setError('')
    try {
      const template = DEFAULT_TEMPLATE_ID

      // Filter empty socials
      const social_links = Object.fromEntries(
        Object.entries(socialLinks).filter(([, v]) => v && v.trim() !== '')
      )

      const payload = {
        username,
        display_name: displayName,
        pronouns,
        one_liner: oneLiner,
        role,
        bio,
        skills,
        work_items: workItems,
        portfolio_items: portfolioItems.filter((p) => p.title || p.url),
        custom_links: customLinks.filter((l) => l.name && l.url),
        social_links,
        template,
        onboarding_completed: true,
        updated_at: new Date().toISOString(),
      }

      const { error: upsertError } = await supabase
        .from('profiles')
        .upsert({ id: user.id, ...payload }, { onConflict: 'id' })
      if (upsertError) throw upsertError

      // Mark onboarding progress as complete
      await supabase
        .from('onboarding_progress')
        .upsert({
          user_id: user.id,
          current_step: 5,
          completed: true,
          data: { magic: true, ...payload },
          updated_at: new Date().toISOString(),
        }, { onConflict: 'user_id' })

      // Save qualification settings (incl. the ideal-lead description)
      // to the chatbot DB BEFORE ingesting, so the ingest endpoint
      // picks the description up and folds it into the persona prompt
      // + RAG chunks. Non-fatal if it fails — profile data alone still
      // trains a usable bot.
      try {
        const qual = extracted?.qualification || {}
        await authedFetch(`/qualification-settings/${user.id}`, {
          method: 'POST',
          body: JSON.stringify({
            ideal_lead_description: idealLeadDescription.trim(),
            min_budget: qual.min_budget || 0,
            max_timeline_weeks: qual.max_timeline_weeks || 0,
            operator_qa: operatorQA.filter((r) => r.question && r.answer?.trim()),
          }),
        })
      } catch (qualErr) {
        console.warn('Could not save qualification settings:', qualErr)
      }

      // Re-fetch full row + push to chatbot. The /ingest-profile
      // endpoint internally merges the qualification settings we just
      // saved, so `ideal_lead_description` reaches both the persona
      // prompt and the RAG store.
      const { data: full } = await supabase
        .from('profiles').select('*').eq('id', user.id).single()
      if (full) await ingestProfileToChatbot(user.id, full)

      navigate('/dashboard')
    } catch (err) {
      console.error('Magic confirm save error:', err)
      setError(err.message || 'Could not save profile. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <OnboardingLayout currentStep={2} totalSteps={2}>
      {({ isRightSide }) => {
        if (isRightSide) {
          return (
            <div className="flex-1 flex flex-col px-6 sm:px-10 lg:px-14 xl:px-16 py-8 max-w-2xl mx-auto w-full">
              {/* Mobile heading */}
              <div className="lg:hidden mb-6">
                <h1 style={{
                  fontFamily: OB_SERIF, color: OB_C.ink, fontSize: 'clamp(26px, 5vw, 34px)',
                  fontWeight: 400, lineHeight: 1.06, letterSpacing: '-0.02em',
                }}>
                  Here's what we <span style={{ fontStyle: 'italic', color: OB_C.accent }}>found</span>.
                </h1>
              </div>

              {/* Username */}
              <Reveal show={revealStep >= 1}>
                <Label>Your link</Label>
                <div
                  className="flex items-center rounded-xl mb-1"
                  style={{
                    background: OB_C.surface,
                    border: `1px solid ${usernameAvailable && username.length >= 3 ? OB_C.accent : OB_C.hairline}`,
                    boxShadow: OB_RAISED_INPUT,
                    padding: '12px 16px',
                  }}
                >
                  <span style={{ color: OB_C.sub, fontSize: 14 }}>reachmenow.app/</span>
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(cleanUsername(e.target.value))}
                    className="bg-transparent flex-1 outline-none ml-0.5"
                    style={{ color: OB_C.ink, fontSize: 14, fontWeight: 600 }}
                  />
                  <UsernameStatus
                    checking={checkingUsername}
                    valid={usernameAvailable}
                    length={username.length}
                  />
                </div>
                <p style={{ color: OB_C.subDim, fontSize: 12, marginBottom: 18 }}>
                  3–24 characters · letters, numbers, hyphens
                </p>
              </Reveal>

              {/* Identity */}
              <Reveal show={revealStep >= 2}>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-4">
                  <Labeled label="Display name">
                    <Input value={displayName} onChange={setDisplayName} placeholder="Your name" />
                  </Labeled>
                  <Labeled label="Pronouns (optional)">
                    <Input value={pronouns} onChange={setPronouns} placeholder="e.g. they/them" />
                  </Labeled>
                </div>
                <Labeled label="What you do (one line)" className="mb-4">
                  <Input value={oneLiner} onChange={setOneLiner} placeholder="In one sentence…" />
                </Labeled>
              </Reveal>

              {/* Role */}
              <Reveal show={revealStep >= 3}>
                <div className="mb-4">
                  <Label>Best-fit role</Label>
                  <div className="flex flex-wrap gap-2">
                    {ROLES.map((r) => {
                      const isActive = role === r
                      return (
                        <button
                          key={r}
                          type="button"
                          onClick={() => setRole(r)}
                          className="rounded-full px-4 py-1.5 transition-all"
                          style={{
                            background: isActive
                              ? `linear-gradient(180deg, ${OB_C.accent} 0%, ${OB_C.accentHi} 100%)`
                              : OB_C.surface,
                            color: isActive ? '#FFFFFF' : OB_C.ink,
                            border: `1px solid ${isActive ? OB_C.accentHi : OB_C.hairlineHi}`,
                            fontSize: 12, fontWeight: 500,
                            boxShadow: isActive ? `0 6px 14px -6px ${OB_C.accent}80` : 'none',
                          }}
                        >
                          {r}
                        </button>
                      )
                    })}
                  </div>
                </div>
              </Reveal>

              {/* Bio */}
              <Reveal show={revealStep >= 4}>
                <Labeled label="Bio (in your voice)" className="mb-4">
                  <TextArea value={bio} onChange={setBio} rows={4} placeholder="" />
                </Labeled>
              </Reveal>

              {/* Ideal-lead description (free-form). Seeded from voice's
                  target_audience + qualification capture; user can edit
                  before publish. This is what the chatbot will read to
                  decide if a visitor is worth booking. */}
              <Reveal show={revealStep >= 4}>
                <Labeled label="Who's your ideal lead?" className="mb-4">
                  <TextArea
                    value={idealLeadDescription}
                    onChange={setIdealLeadDescription}
                    rows={4}
                    placeholder={
                      'e.g. Series A B2B SaaS founders, US/EU, $5k+/mo budget, ' +
                      'looking for help with outbound. I don\'t take agencies, ' +
                      'marketplaces, or anything pre-revenue.'
                    }
                  />
                  <p className="mt-1" style={{ color: OB_C.subDim, fontSize: 11, lineHeight: 1.5 }}>
                    Your AI uses these exact words to screen visitors before
                    unlocking your calendar.
                  </p>
                </Labeled>
              </Reveal>

              {/* Skills */}
              <Reveal show={revealStep >= 5}>
                <div className="mb-6">
                  <Label>Skills</Label>
                  {skills.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mb-2">
                      {skills.map((s, i) => (
                        <span
                          key={i}
                          className="inline-flex items-center gap-1.5 rounded-full pl-3 pr-1.5 py-1"
                          style={{
                            background: OB_C.accentSoft, color: OB_C.accentHi,
                            border: `1px solid ${OB_C.accent}26`,
                            fontSize: 12, fontWeight: 500,
                          }}
                        >
                          {s}
                          <button
                            onClick={() => removeSkill(i)}
                            className="inline-flex items-center justify-center w-4 h-4 rounded-full"
                            style={{ color: OB_C.accentHi }}
                            aria-label={`Remove ${s}`}
                          >
                            <X className="w-3 h-3" strokeWidth={2.4} />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                  <Input
                    value={skillInput}
                    onChange={setSkillInput}
                    placeholder="Add a skill (press Enter)"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && skillInput.trim()) {
                        e.preventDefault()
                        addSkill()
                      }
                    }}
                  />
                </div>
              </Reveal>

              {/* Portfolio items extracted (from project URLs / repo links / case studies) */}
              {portfolioItems.length > 0 && (
                <Reveal show={revealStep >= 5}>
                  <div className="mb-6">
                    <Label>Portfolio we found</Label>
                    <div className="space-y-2">
                      {portfolioItems.map((p, i) => (
                        <div
                          key={i}
                          className="flex items-center gap-3 rounded-xl px-3.5 py-2.5"
                          style={{
                            background: OB_C.surface,
                            border: `1px solid ${OB_C.hairline}`,
                            boxShadow: OB_RAISED_INPUT,
                          }}
                        >
                          <input
                            value={p.title || ''}
                            onChange={(e) => {
                              const next = [...portfolioItems]
                              next[i] = { ...next[i], title: e.target.value }
                              setPortfolioItems(next)
                            }}
                            placeholder="Project title"
                            className="flex-1 bg-transparent outline-none min-w-0"
                            style={{ color: OB_C.ink, fontSize: 13, fontWeight: 600 }}
                          />
                          <input
                            value={p.url || ''}
                            onChange={(e) => {
                              const next = [...portfolioItems]
                              next[i] = { ...next[i], url: e.target.value }
                              setPortfolioItems(next)
                            }}
                            placeholder="https://…"
                            className="flex-1 bg-transparent outline-none min-w-0"
                            style={{ color: OB_C.sub, fontSize: 12 }}
                          />
                          <button
                            onClick={() => setPortfolioItems(portfolioItems.filter((_, j) => j !== i))}
                            className="inline-flex items-center justify-center w-5 h-5 rounded-full"
                            style={{ color: OB_C.subDim }}
                            aria-label="Remove"
                          >
                            <X className="w-3 h-3" strokeWidth={2.4} />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </Reveal>
              )}

              {/* Custom links extracted (newsletter, podcast, Calendly, etc.) */}
              {customLinks.length > 0 && (
                <Reveal show={revealStep >= 5}>
                  <div className="mb-6">
                    <Label>Other links</Label>
                    <div className="space-y-2">
                      {customLinks.map((l, i) => (
                        <div
                          key={i}
                          className="flex items-center gap-3 rounded-xl px-3.5 py-2.5"
                          style={{
                            background: OB_C.surface,
                            border: `1px solid ${OB_C.hairline}`,
                            boxShadow: OB_RAISED_INPUT,
                          }}
                        >
                          <input
                            value={l.name || ''}
                            onChange={(e) => {
                              const next = [...customLinks]
                              next[i] = { ...next[i], name: e.target.value }
                              setCustomLinks(next)
                            }}
                            placeholder="Label"
                            className="w-28 shrink-0 bg-transparent outline-none"
                            style={{ color: OB_C.ink, fontSize: 13, fontWeight: 600 }}
                          />
                          <input
                            value={l.url || ''}
                            onChange={(e) => {
                              const next = [...customLinks]
                              next[i] = { ...next[i], url: e.target.value }
                              setCustomLinks(next)
                            }}
                            placeholder="https://…"
                            className="flex-1 bg-transparent outline-none min-w-0"
                            style={{ color: OB_C.sub, fontSize: 12 }}
                          />
                          <button
                            onClick={() => setCustomLinks(customLinks.filter((_, j) => j !== i))}
                            className="inline-flex items-center justify-center w-5 h-5 rounded-full"
                            style={{ color: OB_C.subDim }}
                            aria-label="Remove"
                          >
                            <X className="w-3 h-3" strokeWidth={2.4} />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </Reveal>
              )}

              {/* Optional social links found */}
              {Object.values(socialLinks).some((v) => v && v.trim()) && (
                <Reveal show={revealStep >= 5}>
                  <div className="mb-6">
                    <Label>Found these links</Label>
                    <div className="space-y-2">
                      {Object.entries(socialLinks).map(([k, v]) =>
                        v && v.trim() ? (
                          <div
                            key={k}
                            className="flex items-center gap-3 rounded-xl px-3.5 py-2.5"
                            style={{
                              background: OB_C.surface,
                              border: `1px solid ${OB_C.accent}40`,
                              boxShadow: OB_RAISED_INPUT,
                            }}
                          >
                            <span style={{
                              color: OB_C.subDim, fontSize: 11, fontWeight: 700,
                              letterSpacing: '0.05em', textTransform: 'uppercase',
                              width: 80, flexShrink: 0,
                            }}>{k}</span>
                            <input
                              value={v}
                              onChange={(e) => setSocialLinks({ ...socialLinks, [k]: e.target.value })}
                              className="flex-1 bg-transparent outline-none"
                              style={{ color: OB_C.ink, fontSize: 13 }}
                            />
                            <Check className="w-3.5 h-3.5" strokeWidth={2.4} style={{ color: OB_C.good }} />
                          </div>
                        ) : null
                      )}
                    </div>
                  </div>
                </Reveal>
              )}

              {/* Deep-dive: AI-generated, role-specific follow-ups so the
                  chatbot picks up texture the magic-input extractor
                  couldn't infer (philosophy, deal-breakers, edge cases). */}
              {role && (
                <Reveal show={revealStep >= 5}>
                  <div className="mb-6">
                    <DeepDiveQuestions
                      role={role}
                      knownContext={[
                        displayName && `Name: ${displayName}`,
                        role && `Role: ${role}`,
                        oneLiner && `Tagline: ${oneLiner}`,
                        bio && `Bio: ${bio}`,
                        skills?.length && `Skills: ${skills.join(', ')}`,
                      ].filter(Boolean).join('\n')}
                      value={operatorQA}
                      onChange={setOperatorQA}
                      theme={{
                        ink: OB_C.ink,
                        sub: OB_C.sub,
                        subDim: OB_C.subDim,
                        surface: OB_C.surface,
                        surfaceUp: OB_C.surfaceAlt || '#F5F0E6',
                        hairline: OB_C.hairline,
                        accent: OB_C.accent,
                        accentHi: OB_C.accentHi,
                        accentSoft: OB_C.accentSoft,
                      }}
                    />
                  </div>
                </Reveal>
              )}

              {/* Error */}
              {error && (
                <div className="rounded-xl px-4 py-3 mb-4 inline-flex items-start gap-2"
                  style={{
                    background: OB_C.dangerSoft, color: OB_C.danger,
                    border: `1px solid ${OB_C.danger}33`, fontSize: 13,
                  }}
                >
                  <AlertCircle size={14} strokeWidth={2.2} className="shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {/* Footer */}
              <div className="flex items-center justify-between gap-3 pt-6 mt-2 flex-wrap"
                style={{ borderTop: `1px solid ${OB_C.hairline}` }}
              >
                <button
                  onClick={() => navigate('/onboarding/magic-input')}
                  className="inline-flex items-center gap-1.5 transition-colors"
                  style={{ color: OB_C.sub, fontSize: 13, fontWeight: 500 }}
                  onMouseOver={(e) => (e.currentTarget.style.color = OB_C.ink)}
                  onMouseOut={(e) => (e.currentTarget.style.color = OB_C.sub)}
                >
                  <ArrowLeft className="w-4 h-4" strokeWidth={2} />
                  Try again with different text
                </button>
                <button
                  onClick={handleSave}
                  disabled={!canSave}
                  className="inline-flex items-center gap-2 rounded-full px-6 py-2.5 transition-all"
                  style={{
                    background: canSave
                      ? `linear-gradient(180deg, ${OB_C.accent} 0%, ${OB_C.accentHi} 100%)`
                      : '#F0EBE0',
                    color: canSave ? '#FFFFFF' : OB_C.subDim,
                    border: `1px solid ${canSave ? OB_C.accentHi : OB_C.hairlineHi}`,
                    fontSize: 14, fontWeight: 600,
                    boxShadow: canSave ? `0 10px 22px -10px ${OB_C.accent}99` : 'none',
                    cursor: canSave ? 'pointer' : 'not-allowed',
                  }}
                >
                  {saving ? (
                    <>
                      <span
                        className="inline-block w-3.5 h-3.5 rounded-full animate-spin"
                        style={{ border: `2px solid rgba(255,255,255,0.4)`, borderTopColor: '#FFFFFF' }}
                      />
                      Going live…
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" strokeWidth={2} />
                      Looks right, go live
                      <ArrowRight className="w-4 h-4" strokeWidth={2} />
                    </>
                  )}
                </button>
              </div>
            </div>
          )
        }

        // Left rail headline
        return (
          <>
            <h1 style={{
              fontFamily: OB_SERIF, color: OB_C.ink,
              fontSize: 'clamp(34px, 4.2vw, 48px)',
              fontWeight: 400, lineHeight: 1.05, letterSpacing: '-0.022em',
            }}>
              Here's what we <span style={{ fontStyle: 'italic', color: OB_C.accent }}>found</span>.
            </h1>
            <p className="mt-4" style={{ color: OB_C.sub, fontSize: 14, lineHeight: 1.55 }}>
              We pre-filled what we could. Edit anything that's off, then hit go live. Your AI is
              ready the moment your profile saves.
            </p>
            <ul className="mt-6 space-y-2.5" style={{ color: OB_C.sub, fontSize: 14, lineHeight: 1.55 }}>
              <RevealItem text="Your name and link" />
              <RevealItem text="Your one-liner + role" />
              <RevealItem text="Your bio, in your voice" />
              <RevealItem text="Your top skills" />
              <RevealItem text="Any social links we spotted" />
            </ul>
          </>
        )
      }}
    </OnboardingLayout>
  )
}

// ─── Building blocks ─────────────────────────────────────────────────────

function Reveal({ show, children }) {
  return (
    <div
      style={{
        opacity: show ? 1 : 0,
        transform: show ? 'translateY(0)' : 'translateY(8px)',
        transition: 'opacity 360ms ease, transform 360ms cubic-bezier(0.22,1,0.36,1)',
      }}
    >
      {children}
    </div>
  )
}

function RevealItem({ text }) {
  return (
    <li className="inline-flex items-start gap-2">
      <Check className="w-3.5 h-3.5 mt-1 shrink-0" strokeWidth={2.4} style={{ color: OB_C.good }} />
      <span>{text}</span>
    </li>
  )
}

function Label({ children }) {
  return (
    <label
      className="block"
      style={{
        color: OB_C.sub, fontSize: 12, fontWeight: 600,
        letterSpacing: '0.06em', textTransform: 'uppercase',
        marginBottom: 8,
      }}
    >
      {children}
    </label>
  )
}

function Labeled({ label, className = '', children }) {
  return (
    <div className={className}>
      <Label>{label}</Label>
      {children}
    </div>
  )
}

function Input({ value, onChange, placeholder, onKeyDown }) {
  return (
    <input
      type="text"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      onKeyDown={onKeyDown}
      className="w-full rounded-xl py-2.5 px-4 outline-none transition-all"
      style={{
        background: OB_C.surface,
        border: `1px solid ${OB_C.hairline}`,
        color: OB_C.ink, fontSize: 13,
        boxShadow: OB_RAISED_INPUT,
      }}
      onFocus={(e) => {
        e.currentTarget.style.borderColor = OB_C.accent
        e.currentTarget.style.boxShadow = OB_RAISED_INPUT_FOCUS
      }}
      onBlur={(e) => {
        e.currentTarget.style.borderColor = OB_C.hairline
        e.currentTarget.style.boxShadow = OB_RAISED_INPUT
      }}
    />
  )
}

function TextArea({ value, onChange, placeholder, rows = 4 }) {
  return (
    <textarea
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      rows={rows}
      className="w-full rounded-xl py-2.5 px-4 outline-none resize-none transition-all"
      style={{
        background: OB_C.surface,
        border: `1px solid ${OB_C.hairline}`,
        color: OB_C.ink, fontSize: 13, lineHeight: 1.55,
        boxShadow: OB_RAISED_INPUT,
      }}
      onFocus={(e) => {
        e.currentTarget.style.borderColor = OB_C.accent
        e.currentTarget.style.boxShadow = OB_RAISED_INPUT_FOCUS
      }}
      onBlur={(e) => {
        e.currentTarget.style.borderColor = OB_C.hairline
        e.currentTarget.style.boxShadow = OB_RAISED_INPUT
      }}
    />
  )
}

function UsernameStatus({ checking, valid, length }) {
  if (checking) {
    return (
      <span
        className="inline-block w-3.5 h-3.5 rounded-full animate-spin shrink-0"
        style={{ border: `2px solid ${OB_C.accent}33`, borderTopColor: OB_C.accent }}
      />
    )
  }
  if (length < 3) return null
  return valid ? (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full shrink-0"
      style={{ background: OB_C.goodSoft, color: OB_C.good, fontSize: 11, fontWeight: 600 }}
    >
      <Check className="w-3 h-3" strokeWidth={2.4} />
      Available
    </span>
  ) : (
    <span className="inline-flex items-center px-2 py-0.5 rounded-full shrink-0"
      style={{ background: OB_C.dangerSoft, color: OB_C.danger, fontSize: 11, fontWeight: 600 }}
    >
      Taken
    </span>
  )
}
