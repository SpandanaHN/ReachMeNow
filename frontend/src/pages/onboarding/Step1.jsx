import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router'
import { ArrowLeft, ArrowRight, Check, QrCode } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { supabase } from '../../lib/supabase'
import OnboardingLayout, {
  OB_C, OB_SERIF, OB_RAISED_CARD, OB_RAISED_INPUT, OB_RAISED_INPUT_FOCUS,
} from './OnboardingLayout'

export default function Step1() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [username, setUsername] = useState('')
  const [isAvailable, setIsAvailable] = useState(true)
  const [checking, setChecking] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [suggestions, setSuggestions] = useState([])
  const [focused, setFocused] = useState(false)

  useEffect(() => {
    const checkOnboardingStatus = async () => {
      if (!user) return
      const { data: profile } = await supabase
        .from('profiles')
        .select('onboarding_completed')
        .eq('id', user.id)
        .single()
      if (profile?.onboarding_completed) navigate('/dashboard')
    }
    checkOnboardingStatus()
  }, [user, navigate])

  useEffect(() => {
    if (!user) return
    const email = user.email || ''
    const name = email.split('@')[0] || ''
    setSuggestions([
      name,
      `${name}.studio`,
      `${name}-design`,
      `designs-by-${name}`,
      `a-${name}`,
    ])
    setUsername(name)
  }, [user])

  useEffect(() => {
    if (!username || username.length < 3) {
      setIsAvailable(false)
      return
    }
    const timer = setTimeout(async () => {
      setChecking(true)
      const { error } = await supabase
        .from('profiles')
        .select('username')
        .eq('username', username)
        .single()
      setIsAvailable(error && error.code === 'PGRST116')
      setChecking(false)
    }, 500)
    return () => clearTimeout(timer)
  }, [username])

  const handleContinue = async () => {
    if (!isAvailable || !username) return
    setLoading(true)
    setError('')
    try {
      const { error: profileError } = await supabase
        .from('profiles')
        .upsert({ id: user.id, username, updated_at: new Date().toISOString() }, { onConflict: 'id' })
      if (profileError) throw profileError

      const { error: progressError } = await supabase
        .from('onboarding_progress')
        .upsert({
          user_id: user.id,
          current_step: 2,
          data: { username },
          updated_at: new Date().toISOString(),
        }, { onConflict: 'user_id' })
      if (progressError) throw progressError

      navigate('/onboarding/step-2')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleSkip = async () => {
    await supabase
      .from('onboarding_progress')
      .upsert({
        user_id: user.id,
        current_step: 2,
        data: { username: null },
        updated_at: new Date().toISOString(),
      }, { onConflict: 'user_id' })
    navigate('/onboarding/step-2')
  }

  const cleanUsername = (input) =>
    input.toLowerCase().replace(/[^a-z0-9-]/g, '').substring(0, 24)

  const isValid = username.length >= 3 && username.length <= 24 && isAvailable

  return (
    <OnboardingLayout currentStep={1}>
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
                  Claim your <span style={{ fontStyle: 'italic', color: OB_C.accent }}>reachable</span> link.
                </h1>
                <p className="mt-2" style={{ color: OB_C.sub, fontSize: 14, lineHeight: 1.55 }}>
                  Pick something you can say out loud.
                </p>
              </div>

              {/* YOUR LINK */}
              <div className="mb-6">
                <Label>Your link</Label>
                <div
                  className="flex items-center rounded-xl transition-all"
                  style={{
                    background: OB_C.surface,
                    border: `1px solid ${focused ? OB_C.accent : isAvailable && username.length >= 3 ? OB_C.accent : OB_C.hairline}`,
                    boxShadow: focused ? OB_RAISED_INPUT_FOCUS : OB_RAISED_INPUT,
                    padding: '12px 16px',
                  }}
                >
                  <span style={{ color: OB_C.sub, fontSize: 14 }}>reachmenow.app/</span>
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(cleanUsername(e.target.value))}
                    onFocus={() => setFocused(true)}
                    onBlur={() => setFocused(false)}
                    className="bg-transparent flex-1 outline-none ml-0.5"
                    placeholder="yourname"
                    style={{ color: OB_C.ink, fontSize: 14, fontWeight: 600 }}
                  />
                  <Status checking={checking} valid={isAvailable} length={username.length} />
                </div>
                <p className="mt-2" style={{ color: OB_C.subDim, fontSize: 12 }}>
                  3–24 characters · letters, numbers, hyphens
                </p>
              </div>

              {/* Suggestions */}
              <div className="mb-6">
                <Label>Suggestions</Label>
                <div className="flex flex-wrap gap-2">
                  {suggestions.map((s) => (
                    <button
                      key={s}
                      onClick={() => setUsername(s)}
                      className="rounded-full px-3 py-1.5 transition-all"
                      style={{
                        background: OB_C.surface,
                        border: `1px solid ${OB_C.hairlineHi}`,
                        color: OB_C.ink, fontSize: 12, fontWeight: 500,
                      }}
                      onMouseOver={(e) => { e.currentTarget.style.borderColor = OB_C.accent; e.currentTarget.style.color = OB_C.accent }}
                      onMouseOut={(e) => { e.currentTarget.style.borderColor = OB_C.hairlineHi; e.currentTarget.style.color = OB_C.ink }}
                    >
                      reachmenow.app/{s}
                    </button>
                  ))}
                </div>
              </div>

              {/* Preview */}
              <div className="mb-auto">
                <Label>Preview</Label>
                <div
                  className="rounded-xl p-4 flex items-center gap-3"
                  style={{
                    background: OB_C.surface,
                    border: `1px solid ${OB_C.hairline}`,
                    boxShadow: OB_RAISED_CARD,
                  }}
                >
                  <div
                    className="w-12 h-12 rounded-lg flex items-center justify-center shrink-0"
                    style={{ background: OB_C.accentSoft, color: OB_C.accent }}
                  >
                    <QrCode className="w-5 h-5" strokeWidth={1.8} />
                  </div>
                  <div className="min-w-0">
                    <p
                      className="truncate"
                      style={{ color: OB_C.accent, fontSize: 13, fontWeight: 600 }}
                    >
                      reachmenow.app/{username || 'username'}
                    </p>
                    <p style={{ color: OB_C.sub, fontSize: 12 }}>
                      Scan or share. Leads land on your page in milliseconds.
                    </p>
                  </div>
                </div>
              </div>

              {/* Error */}
              {error && (
                <div
                  className="rounded-xl px-4 py-3 mb-4 mt-4"
                  style={{
                    background: OB_C.dangerSoft, color: OB_C.danger,
                    border: `1px solid ${OB_C.danger}33`,
                    fontSize: 13,
                  }}
                >
                  {error}
                </div>
              )}

              {/* Bottom Actions */}
              <Footer
                showBack={false}
                onSkip={handleSkip}
                onContinue={handleContinue}
                disabled={!isValid || loading}
                loading={loading}
              />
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
              Claim your <span style={{ fontStyle: 'italic', color: OB_C.accent }}>reachable</span> link.
            </h1>
            <p className="mt-4" style={{ color: OB_C.sub, fontSize: 14, lineHeight: 1.55 }}>
              This is the URL you'll share on bios, in DMs, on your business card. Pick something you can say out loud.
            </p>
          </>
        )
      }}
    </OnboardingLayout>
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

function Status({ checking, valid, length }) {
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
    <span
      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full shrink-0"
      style={{ background: OB_C.goodSoft, color: OB_C.good, fontSize: 11, fontWeight: 600 }}
    >
      <Check className="w-3 h-3" strokeWidth={2.4} />
      Available
    </span>
  ) : (
    <span
      className="inline-flex items-center px-2 py-0.5 rounded-full shrink-0"
      style={{ background: OB_C.dangerSoft, color: OB_C.danger, fontSize: 11, fontWeight: 600 }}
    >
      Taken
    </span>
  )
}

export function Footer({ showBack = true, onBack, onSkip, onContinue, disabled, loading }) {
  return (
    <div
      className="flex items-center justify-between pt-6 mt-8"
      style={{ borderTop: `1px solid ${OB_C.hairline}` }}
    >
      {showBack ? (
        <button
          onClick={onBack}
          className="inline-flex items-center gap-1 rounded-md transition-colors"
          style={{ color: OB_C.sub, fontSize: 13, fontWeight: 500 }}
          onMouseOver={(e) => (e.currentTarget.style.color = OB_C.ink)}
          onMouseOut={(e) => (e.currentTarget.style.color = OB_C.sub)}
        >
          <ArrowLeft className="w-4 h-4" strokeWidth={2} />
          Back
        </button>
      ) : (
        <span />
      )}
      <div className="flex items-center gap-4">
        {onSkip && (
          <button
            onClick={onSkip}
            className="transition-colors"
            style={{ color: OB_C.sub, fontSize: 13, fontWeight: 500 }}
            onMouseOver={(e) => (e.currentTarget.style.color = OB_C.ink)}
            onMouseOut={(e) => (e.currentTarget.style.color = OB_C.sub)}
          >
            Skip for now
          </button>
        )}
        <button
          onClick={onContinue}
          disabled={disabled}
          className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 transition-all"
          style={{
            background: disabled
              ? '#F0EBE0'
              : `linear-gradient(180deg, ${OB_C.accent} 0%, ${OB_C.accentHi} 100%)`,
            color: disabled ? OB_C.subDim : '#FFFFFF',
            border: `1px solid ${disabled ? OB_C.hairlineHi : OB_C.accentHi}`,
            fontSize: 13, fontWeight: 600,
            boxShadow: disabled ? 'none' : `0 8px 18px -8px ${OB_C.accent}80`,
            cursor: disabled ? 'not-allowed' : 'pointer',
            opacity: loading ? 0.7 : 1,
          }}
        >
          {loading ? 'Saving…' : 'Continue'}
          {!loading && <ArrowRight className="w-4 h-4" strokeWidth={2} />}
        </button>
      </div>
    </div>
  )
}
