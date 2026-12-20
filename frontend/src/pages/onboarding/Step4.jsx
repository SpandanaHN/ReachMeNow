import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { ArrowLeft, ArrowRight, Loader2 } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { supabase } from '../../lib/supabase'
import OnboardingLayout, { OB_C, OB_SERIF, OB_RAISED_CARD } from './OnboardingLayout'
import DeepDiveQuestions from '../../components/onboarding/DeepDiveQuestions'
import { authedFetch } from '../../lib/chatbotApi'

/**
 * Step 4 — Deep dive. The four niche templates this step used to ask
 * for have been retired in favour of one universal portfolio, so the
 * slot is repurposed here: AI generates 4–6 role-specific questions
 * the operator answers in their own words. The answers ship to the
 * chatbot's persona prompt as OPERATOR CONTEXT, so visitor questions
 * later get answered in the operator's actual voice and judgment.
 */
export default function Step4() {
  const { user } = useAuth()
  const navigate = useNavigate()

  const [profile, setProfile] = useState(null)
  const [profileLoading, setProfileLoading] = useState(true)
  const [qa, setQA] = useState([])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  // Pull the role + bio + one-liner from Step 2 so the question
  // generator has real context to work with, not just the role name.
  useEffect(() => {
    if (!user) return
    let cancelled = false
    const load = async () => {
      try {
        const { data } = await supabase
          .from('profiles')
          .select('display_name, role, bio, one_liner, skills')
          .eq('id', user.id)
          .single()
        if (cancelled) return
        setProfile(data || {})
        // Hydrate saved Q&A if the operator already passed through this
        // step (e.g. bounced back from Step 5).
        try {
          const res = await authedFetch(`/qualification-settings/${user.id}`)
          if (res.ok) {
            const settings = await res.json()
            if (Array.isArray(settings.operator_qa) && settings.operator_qa.length) {
              setQA(settings.operator_qa)
            }
          }
        } catch { /* fallthrough — section will auto-generate fresh */ }
      } catch (e) {
        console.error('Step 4 profile fetch:', e)
      } finally {
        if (!cancelled) setProfileLoading(false)
      }
    }
    load()
    return () => { cancelled = true }
  }, [user])

  const knownContext = profile
    ? [
        profile.display_name && `Name: ${profile.display_name}`,
        profile.role && `Role: ${profile.role}`,
        profile.one_liner && `Tagline: ${profile.one_liner}`,
        profile.bio && `Bio: ${profile.bio}`,
        profile.skills?.length && `Skills: ${profile.skills.join(', ')}`,
      ].filter(Boolean).join('\n')
    : ''

  const continueToStep5 = async () => {
    if (!user) return
    setSaving(true)
    setError('')
    try {
      // Persist Q&A on the chatbot's qualification_settings row so it
      // reaches the persona prompt at /ingest-profile time.
      const filtered = qa.filter((row) => row.question && row.answer?.trim())
      try {
        await authedFetch(`/qualification-settings/${user.id}`, {
          method: 'POST',
          body: JSON.stringify({ operator_qa: filtered }),
        })
      } catch (e) {
        console.error('Step 4 qa save:', e)
      }

      // Mirror progress so Step 5 knows we've been here.
      await supabase
        .from('onboarding_progress')
        .upsert({
          user_id: user.id,
          current_step: 4,
          completed: false,
          data: { operator_qa_count: filtered.length },
          updated_at: new Date().toISOString(),
        }, { onConflict: 'user_id' })

      navigate('/onboarding/step-5')
    } catch (err) {
      console.error('Step 4 error:', err)
      setError('Could not save your answers. Try again.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <OnboardingLayout currentStep={4} totalSteps={5}>
      {({ isRightSide }) => {
        if (isRightSide) {
          return (
            <div className="flex-1 flex flex-col px-6 sm:px-10 lg:px-14 xl:px-16 py-8 max-w-3xl mx-auto w-full">
              {/* Mobile heading */}
              <div className="lg:hidden mb-6">
                <h1 style={{
                  fontFamily: OB_SERIF, color: OB_C.ink, fontSize: 'clamp(26px, 5vw, 34px)',
                  fontWeight: 400, lineHeight: 1.06, letterSpacing: '-0.02em',
                }}>
                  Tell us how <span style={{ fontStyle: 'italic', color: OB_C.accent }}>you</span> work.
                </h1>
              </div>

              <div
                className="rounded-2xl"
                style={{
                  background: OB_C.surface,
                  border: `1px solid ${OB_C.hairline}`,
                  padding: 22,
                  boxShadow: OB_RAISED_CARD,
                  marginBottom: 24,
                }}
              >
                {profileLoading ? (
                  <div className="flex items-center gap-2" style={{ color: OB_C.sub, fontSize: 13 }}>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Loading your profile…
                  </div>
                ) : !profile?.role ? (
                  <div
                    className="rounded-lg px-3 py-3"
                    style={{
                      background: 'rgba(220,38,38,0.10)',
                      border: '1px solid rgba(220,38,38,0.30)',
                      color: '#B91C1C',
                      fontSize: 13, lineHeight: 1.5,
                    }}
                  >
                    Pick a role in Step 2 first, then come back. The deep-dive
                    questions are tailored to your role.
                  </div>
                ) : (
                  <DeepDiveQuestions
                    role={profile.role}
                    knownContext={knownContext}
                    value={qa}
                    onChange={setQA}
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
                )}
              </div>

              {error && (
                <div
                  className="rounded-lg px-3 py-2 mb-3"
                  style={{
                    background: 'rgba(220,38,38,0.10)',
                    border: '1px solid rgba(220,38,38,0.30)',
                    color: '#B91C1C',
                    fontSize: 12,
                  }}
                >
                  {error}
                </div>
              )}

              {/* Bottom actions */}
              <div
                className="flex items-center justify-between pt-6 mt-auto"
                style={{ borderTop: `1px solid ${OB_C.hairline}` }}
              >
                <button
                  onClick={() => navigate('/onboarding/step-3')}
                  className="inline-flex items-center gap-1 transition-colors"
                  style={{ color: OB_C.sub, fontSize: 13, fontWeight: 500 }}
                  onMouseOver={(e) => (e.currentTarget.style.color = OB_C.ink)}
                  onMouseOut={(e) => (e.currentTarget.style.color = OB_C.sub)}
                >
                  <ArrowLeft className="w-4 h-4" strokeWidth={2} />
                  Back
                </button>
                <button
                  onClick={continueToStep5}
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-full px-6 py-2.5 transition-all"
                  style={{
                    background: `linear-gradient(180deg, ${OB_C.accent} 0%, ${OB_C.accentHi} 100%)`,
                    color: '#FFFFFF',
                    border: `1px solid ${OB_C.accentHi}`,
                    fontSize: 14, fontWeight: 600,
                    boxShadow: `0 10px 22px -10px ${OB_C.accent}99`,
                    opacity: saving ? 0.8 : 1,
                    cursor: saving ? 'wait' : 'pointer',
                  }}
                >
                  {saving
                    ? <><Loader2 className="w-4 h-4 animate-spin" strokeWidth={2} /> Saving…</>
                    : <>Continue <ArrowRight className="w-4 h-4" strokeWidth={2.4} /></>}
                </button>
              </div>
            </div>
          )
        }

        return (
          <>
            <h1 style={{
              fontFamily: OB_SERIF, color: OB_C.ink,
              fontSize: 'clamp(34px, 4.2vw, 48px)',
              fontWeight: 400, lineHeight: 1.05, letterSpacing: '-0.022em',
            }}>
              Tell us how <span style={{ fontStyle: 'italic', color: OB_C.accent }}>you</span> work.
            </h1>
            <p className="mt-4" style={{ color: OB_C.sub, fontSize: 14, lineHeight: 1.55 }}>
              Your AI gets smarter the more it knows about your judgment, not just your skills. A few questions, in your own words.
            </p>
          </>
        )
      }}
    </OnboardingLayout>
  )
}
