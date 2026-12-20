import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { ArrowRight, Eye, EyeOff, Mail, Lock, Check, Sparkles, X } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../lib/supabase'
import BrandMark from '../components/BrandMark'
import { FONT_SANS as SANS, FONT_SERIF as SERIF } from '../lib/typography'

// Clean dark canvas + cobalt accent. Inspired by tradesea.ai's auth —
// solid near-black bg, no atmospheric clouds, no boxed card, just a
// centered form with thin-bordered inputs and a single cobalt CTA.
const C = {
  canvas:     '#0E0F13',                       // solid near-black with cool tint
  canvasHi:   '#15171D',
  surface:    '#15171D',                       // input / OAuth button surface
  cardBg:     'transparent',                   // no card — form sits on the bg
  ink:        '#F5F7FA',                       // near-white text
  inkSoft:    '#C8CDD6',
  sub:        '#8B919C',
  subDim:     '#5E6470',
  hairline:   'rgba(255, 255, 255, 0.08)',
  hairlineHi: 'rgba(255, 255, 255, 0.16)',
  // Match the V4 landing exactly: blueSoft (#3D7BFF) as the primary fill,
  // blue (#1B4FE0) as the gradient end / hover-deep, blueBright (#5B92FF)
  // as the glow/sky tone.
  accent:     '#3D7BFF',                       // V4 blueSoft — primary CTA fill
  accentHi:   '#1B4FE0',                       // V4 blue — gradient end
  accentDeep: '#1B4FE0',                       // V4 blue — shadow stack
  accentSoft: 'rgba(61, 123, 255, 0.12)',      // soft cobalt tint
  skyLight:   '#5B92FF',                       // V4 blueBright — sky/glow
  good:       '#34D399',
  danger:     '#FB7185',
}


function AnnouncementBar({ onClose, hidden }) {
  if (hidden) return null
  return (
    <div
      className="relative w-full"
      style={{
        background: `linear-gradient(90deg, ${C.accentHi} 0%, ${C.accent} 50%, ${C.accentHi} 100%)`,
      }}
    >
      <div className="max-w-7xl mx-auto px-6 py-2.5 flex items-center justify-center gap-2.5 text-center">
        <Sparkles className="w-3.5 h-3.5" style={{ color: C.skyLight }} />
        <p style={{ color: '#FFFFFF', fontSize: 12, fontWeight: 500, letterSpacing: '-0.005em' }}>
          New: AI persona builder is live.{' '}
          <Link
            to="/"
            className="underline decoration-1 underline-offset-2"
            style={{ color: C.skyLight, fontWeight: 600 }}
          >
            See how it works →
          </Link>
        </p>
        <button
          aria-label="Dismiss"
          onClick={onClose}
          className="absolute right-4 top-1/2 -translate-y-1/2 p-1 rounded transition-colors"
          style={{ color: 'rgba(255,255,255,0.75)' }}
          onMouseOver={(e) => (e.currentTarget.style.color = '#FFFFFF')}
          onMouseOut={(e) => (e.currentTarget.style.color = 'rgba(255,255,255,0.75)')}
        >
          <X className="w-3.5 h-3.5" strokeWidth={2.2} />
        </button>
      </div>
    </div>
  )
}

function Wordmark() {
  // Light tone so the wordmark reads on the dark sign-in canvas.
  return <BrandMark size="md" tone="light" />
}

function GoogleIcon() {
  return (
    <svg className="w-[18px] h-[18px]" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
    </svg>
  )
}

function AppleIcon() {
  return (
    <svg className="w-[18px] h-[18px]" viewBox="0 0 24 24" fill={C.ink} aria-hidden="true">
      <path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.74 1.18 0 2.21-1.25 3.56-1.25.52.02 2.56.27 3.82 1.98-.09.06-2.25 1.32-2.25 3.93 0 3.09 2.63 4.14 2.77 4.23-.03.08-.4 1.38-1.8 2.93-.12.13-.65.75-1.18.75zM12.03 7.25c-.15-2.55 1.66-4.75 4.18-4.98.32 2.8-2.59 5.05-4.18 4.98z"/>
    </svg>
  )
}

function ProviderButton({ onClick, icon, label }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full flex items-center justify-center gap-3 rounded-xl py-3.5 transition-all"
      style={{
        background: C.surface,
        border: `1px solid ${C.hairline}`,
        color: C.ink,
        fontFamily: SANS,
        fontSize: 14,
        fontWeight: 500,
      }}
      onMouseOver={(e) => {
        e.currentTarget.style.background = '#1B1E25'
        e.currentTarget.style.borderColor = C.hairlineHi
      }}
      onMouseOut={(e) => {
        e.currentTarget.style.background = C.surface
        e.currentTarget.style.borderColor = C.hairline
      }}
    >
      {icon}
      <span>{label}</span>
    </button>
  )
}

function Field({ id, label, type, value, onChange, icon, trailing, autoComplete, placeholder }) {
  const [focused, setFocused] = useState(false)
  return (
    <div>
      {label && (
        <label
          htmlFor={id}
          className="block"
          style={{
            color: C.sub, fontFamily: SANS, fontSize: 12,
            fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase',
            marginBottom: 8,
          }}
        >
          {label}
        </label>
      )}
      <div
        className="relative flex items-center rounded-xl transition-all"
        style={{
          background: C.surface,
          border: `1px solid ${focused ? C.accent : C.hairline}`,
          boxShadow: focused ? `0 0 0 4px ${C.accent}22` : 'none',
        }}
      >
        <span className="pl-4 flex items-center" style={{ color: focused ? C.accent : C.subDim }}>
          {icon}
        </span>
        <input
          id={id}
          type={type}
          value={value}
          onChange={onChange}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          autoComplete={autoComplete}
          placeholder={placeholder}
          className="flex-1 bg-transparent py-3.5 px-3 outline-none"
          style={{
            color: C.ink, fontFamily: SANS, fontSize: 14, fontWeight: 400,
          }}
        />
        {trailing && <div className="pr-3">{trailing}</div>}
      </div>
    </div>
  )
}

export default function Login() {
  const navigate = useNavigate()
  const { signIn, signUp, signInWithOAuth } = useAuth()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [rememberMe, setRememberMe] = useState(true)
  const [isSignUp, setIsSignUp] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [showAnnouncement, setShowAnnouncement] = useState(true)
  const [emailMode, setEmailMode] = useState(false)

  const handleSubmit = async (e) => {
    e?.preventDefault?.()
    setLoading(true)
    setError('')

    if (isSignUp) {
      const { error } = await signUp({ email, password })
      if (error) {
        setError(error.message)
      } else {
        navigate('/onboarding')
      }
    } else {
      const { error } = await signIn({ email, password })
      if (error) {
        setError(error.message)
      } else {
        const { data: { user } } = await supabase.auth.getUser()
        const { data: profile } = await supabase
          .from('profiles')
          .select('onboarding_completed')
          .eq('id', user.id)
          .single()

        if (profile?.onboarding_completed) {
          navigate('/dashboard')
        } else {
          navigate('/onboarding')
        }
      }
    }

    setLoading(false)
  }

  return (
    <div
      className="min-h-screen flex flex-col relative overflow-hidden"
      style={{
        // Clean solid near-black. No atmospheric clouds. Form sits on
        // the canvas directly — minimal, like tradesea.ai's auth.
        background: C.canvas,
        fontFamily: SANS, color: C.ink,
      }}
    >
      {/* Override the browser's autofill yellow/white box so saved
          credentials don't paint over the dark input surface. The huge
          inset box-shadow technique is the standard fix because the
          actual background-color of an autofilled input is locked by
          the browser and can't be changed directly. */}
      <style>{`
        input:-webkit-autofill,
        input:-webkit-autofill:hover,
        input:-webkit-autofill:focus,
        input:-webkit-autofill:active {
          -webkit-text-fill-color: ${C.ink} !important;
          -webkit-box-shadow: 0 0 0 1000px ${C.surface} inset !important;
          caret-color: ${C.ink};
          transition: background-color 9999s ease-out 0s;
        }
      `}</style>

      <AnnouncementBar onClose={() => setShowAnnouncement(false)} hidden={!showAnnouncement} />

      <header className="relative z-10 w-full">
        <div className="max-w-7xl mx-auto px-6 md:px-8 py-5 flex items-center justify-between">
          <Wordmark />
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 transition-colors"
            style={{
              background: C.surface,
              border: `1px solid ${C.hairline}`,
              color: C.inkSoft, fontSize: 12, fontWeight: 500,
            }}
            onMouseOver={(e) => { e.currentTarget.style.color = C.accent; e.currentTarget.style.borderColor = C.accent + '80' }}
            onMouseOut={(e) => { e.currentTarget.style.color = C.sub; e.currentTarget.style.borderColor = C.hairlineHi }}
          >
            <ArrowRight className="w-3.5 h-3.5 rotate-180" />
            <span>Back to home</span>
          </Link>
        </div>
      </header>

      <div className="relative z-10 flex-1 flex items-center justify-center px-6 py-10 sm:py-14">
        <div className="w-full max-w-[440px]">
          <div
            className="px-2 sm:px-4 py-6 sm:py-8"
            style={{
              // No card box — form sits on the canvas directly so the
              // page reads as a clean, minimal auth surface.
              background: 'transparent',
              border: 'none',
              boxShadow: 'none',
            }}
          >
            <div className="flex justify-center mb-6">
              <div
                className="w-12 h-12 rounded-2xl flex items-center justify-center"
                style={{
                  background: `linear-gradient(135deg, ${C.accent} 0%, ${C.accentHi} 100%)`,
                  boxShadow: `0 12px 28px -10px ${C.accent}80, 0 0 0 1px rgba(255,255,255,0.20) inset`,
                }}
              >
                <span
                  style={{
                    width: 16, height: 16, borderRadius: 999,
                    background: `radial-gradient(circle at 30% 30%, ${C.skyLight} 0%, ${C.accent} 70%)`,
                    boxShadow: `0 0 14px ${C.skyLight}66`,
                  }}
                />
              </div>
            </div>

            <h1
              className="text-center"
              style={{
                fontFamily: SERIF, fontWeight: 400, color: C.ink,
                fontSize: 'clamp(28px, 3.4vw, 36px)',
                lineHeight: 1.08, letterSpacing: '-0.02em',
              }}
            >
              {isSignUp ? (
                <>Create your <span style={{ fontStyle: 'italic', color: C.accent }}>account</span></>
              ) : (
                <>Welcome <span style={{ fontStyle: 'italic', color: C.accent }}>back</span></>
              )}
            </h1>
            <p
              className="text-center mt-2"
              style={{ color: C.sub, fontSize: 14, lineHeight: 1.55 }}
            >
              {isSignUp ? 'Start qualifying leads on autopilot.' : 'Sign in to your account'}
            </p>

            <div className="mt-7">
              {!emailMode ? (
                <div className="space-y-3">
                  <ProviderButton
                    onClick={() => signInWithOAuth('google')}
                    icon={<GoogleIcon />}
                    label="Continue with Google"
                  />
                  <ProviderButton
                    onClick={() => signInWithOAuth('apple')}
                    icon={<AppleIcon />}
                    label="Continue with Apple"
                  />

                  <div className="flex items-center gap-4 py-1">
                    <div className="flex-1 h-px" style={{ background: C.hairline }} />
                    <span
                      style={{
                        color: C.subDim, fontSize: 11, fontWeight: 600,
                        letterSpacing: '0.22em', textTransform: 'uppercase',
                      }}
                    >
                      or
                    </span>
                    <div className="flex-1 h-px" style={{ background: C.hairline }} />
                  </div>

                  <button
                    type="button"
                    onClick={() => setEmailMode(true)}
                    className="w-full flex items-center justify-center gap-2 rounded-xl py-3.5 transition-all"
                    style={{
                      background: `linear-gradient(135deg, ${C.accent} 0%, ${C.accentHi} 100%)`,
                      color: '#FFFFFF', fontFamily: SANS, fontSize: 14, fontWeight: 600,
                      letterSpacing: '-0.005em',
                      border: `1px solid ${C.accentHi}`,
                      boxShadow: `0 12px 28px -10px ${C.accent}99, 0 0 0 1px rgba(255,255,255,0.10) inset`,
                    }}
                    onMouseOver={(e) => {
                      e.currentTarget.style.boxShadow = `0 16px 36px -10px ${C.accent}b3, 0 0 0 1px rgba(255,255,255,0.16) inset`
                      e.currentTarget.style.transform = 'translateY(-1px)'
                    }}
                    onMouseOut={(e) => {
                      e.currentTarget.style.boxShadow = `0 12px 28px -10px ${C.accent}99, 0 0 0 1px rgba(255,255,255,0.10) inset`
                      e.currentTarget.style.transform = 'translateY(0)'
                    }}
                  >
                    <Mail className="w-4 h-4" strokeWidth={1.8} />
                    <span>Continue with email</span>
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <Field
                    id="email"
                    label="Email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    icon={<Mail className="w-4 h-4" strokeWidth={1.6} />}
                    autoComplete="email"
                    placeholder="you@company.com"
                  />

                  <div>
                    <div className="flex items-center justify-between" style={{ marginBottom: 8 }}>
                      <label
                        htmlFor="password"
                        style={{
                          color: C.sub, fontFamily: SANS, fontSize: 12,
                          fontWeight: 600, letterSpacing: '0.06em',
                          textTransform: 'uppercase',
                        }}
                      >
                        Password
                      </label>
                      {!isSignUp && (
                        <Link
                          to="/forgot-password"
                          style={{ color: C.accent, fontSize: 12, fontWeight: 600 }}
                          onMouseOver={(e) => (e.currentTarget.style.color = C.accentHi)}
                          onMouseOut={(e) => (e.currentTarget.style.color = C.accent)}
                        >
                          Forgot?
                        </Link>
                      )}
                    </div>
                    <Field
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      icon={<Lock className="w-4 h-4" strokeWidth={1.6} />}
                      autoComplete={isSignUp ? 'new-password' : 'current-password'}
                      placeholder="••••••••"
                      trailing={
                        <button
                          type="button"
                          onClick={() => setShowPassword((v) => !v)}
                          className="p-1 rounded transition-colors"
                          style={{ color: C.subDim }}
                          onMouseOver={(e) => (e.currentTarget.style.color = C.ink)}
                          onMouseOut={(e) => (e.currentTarget.style.color = C.subDim)}
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" strokeWidth={1.6} /> : <Eye className="w-4 h-4" strokeWidth={1.6} />}
                        </button>
                      }
                    />
                  </div>

                  <label className="flex items-center gap-2.5 cursor-pointer select-none" style={{ paddingTop: 2 }}>
                    <button
                      type="button"
                      onClick={() => setRememberMe(!rememberMe)}
                      className="w-[18px] h-[18px] rounded flex items-center justify-center transition-all"
                      style={{
                        background: rememberMe ? C.accent : '#FFFFFF',
                        border: `1px solid ${rememberMe ? C.accent : C.hairlineHi}`,
                        boxShadow: rememberMe ? `0 0 0 3px ${C.accent}1f` : 'none',
                      }}
                      aria-pressed={rememberMe}
                    >
                      {rememberMe && <Check className="w-3 h-3" strokeWidth={3} style={{ color: '#FFFFFF' }} />}
                    </button>
                    <span style={{ color: C.sub, fontSize: 13 }}>Remember me on this device</span>
                  </label>

                  {error && (
                    <div
                      className="rounded-xl px-4 py-3"
                      style={{
                        background: 'rgba(251, 113, 133, 0.08)',
                        border: '1px solid rgba(251, 113, 133, 0.30)',
                        color: C.danger, fontSize: 13, lineHeight: 1.5,
                      }}
                      role="alert"
                    >
                      {error}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full flex items-center justify-center gap-2 rounded-xl py-3.5 mt-1 transition-all"
                    style={{
                      background: loading
                        ? `${C.accentHi}`
                        : `linear-gradient(135deg, ${C.accent} 0%, ${C.accentHi} 100%)`,
                      color: '#FFFFFF', fontFamily: SANS, fontSize: 14, fontWeight: 600,
                      letterSpacing: '-0.005em',
                      border: `1px solid ${C.accentHi}`,
                      boxShadow: `0 12px 28px -10px ${C.accent}99, 0 0 0 1px rgba(255,255,255,0.10) inset`,
                      cursor: loading ? 'wait' : 'pointer',
                      opacity: loading ? 0.85 : 1,
                    }}
                    onMouseOver={(e) => {
                      if (loading) return
                      e.currentTarget.style.boxShadow = `0 16px 36px -10px ${C.accent}b3, 0 0 0 1px rgba(255,255,255,0.16) inset`
                      e.currentTarget.style.transform = 'translateY(-1px)'
                    }}
                    onMouseOut={(e) => {
                      e.currentTarget.style.boxShadow = `0 12px 28px -10px ${C.accent}99, 0 0 0 1px rgba(255,255,255,0.10) inset`
                      e.currentTarget.style.transform = 'translateY(0)'
                    }}
                  >
                    <span>{loading ? 'Please wait…' : (isSignUp ? 'Create account' : 'Log in to ReachMeNow')}</span>
                    {!loading && <ArrowRight className="w-4 h-4" strokeWidth={2} />}
                  </button>

                  <button
                    type="button"
                    onClick={() => { setEmailMode(false); setError('') }}
                    className="w-full text-center pt-1 transition-colors"
                    style={{ color: C.subDim, fontSize: 12, fontWeight: 500 }}
                    onMouseOver={(e) => (e.currentTarget.style.color = C.ink)}
                    onMouseOut={(e) => (e.currentTarget.style.color = C.subDim)}
                  >
                    ← Back to all sign-in options
                  </button>
                </form>
              )}
            </div>

            <p className="mt-7 text-center" style={{ color: C.sub, fontSize: 14 }}>
              {isSignUp ? 'Already have an account?' : "Don't have an account?"}{' '}
              <button
                type="button"
                onClick={() => { setIsSignUp(!isSignUp); setError('') }}
                style={{ color: C.accent, fontWeight: 600 }}
                onMouseOver={(e) => (e.currentTarget.style.color = C.accentHi)}
                onMouseOut={(e) => (e.currentTarget.style.color = C.accent)}
              >
                {isSignUp ? 'Sign in' : 'Sign up'}
              </button>
            </p>
          </div>

          <p
            className="text-center mt-6"
            style={{ color: C.subDim, fontSize: 12, lineHeight: 1.55 }}
          >
            By continuing, you agree to our{' '}
            <Link to="#" className="underline decoration-1 underline-offset-2" style={{ color: C.sub }}>Terms</Link>
            {' '}and{' '}
            <Link to="#" className="underline decoration-1 underline-offset-2" style={{ color: C.sub }}>Privacy Policy</Link>.
          </p>
        </div>
      </div>

      <footer className="relative z-10 px-6 pb-6 pt-2 flex items-center justify-center gap-4" style={{ color: C.subDim, fontSize: 12 }}>
        <span>© ReachMeNow 2026</span>
        <span style={{ width: 3, height: 3, borderRadius: 999, background: C.subDim }} />
        <Link to="#" className="transition-colors" onMouseOver={(e) => (e.currentTarget.style.color = C.ink)} onMouseOut={(e) => (e.currentTarget.style.color = C.subDim)}>Privacy</Link>
        <span style={{ width: 3, height: 3, borderRadius: 999, background: C.subDim }} />
        <Link to="#" className="transition-colors" onMouseOver={(e) => (e.currentTarget.style.color = C.ink)} onMouseOut={(e) => (e.currentTarget.style.color = C.subDim)}>Terms</Link>
      </footer>
    </div>
  )
}
