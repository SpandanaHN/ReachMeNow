import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router'
import { Zap } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { supabase } from '../../lib/supabase'
import BrandMark from '../../components/BrandMark'
import { FONT_SANS, FONT_SERIF } from '../../lib/typography'

// Onboarding tokens — clean white register. After the dark landing +
// login, the visitor arrives in a bright, calm product surface that
// reads like Stripe / Notion / Linear: white canvas, slate text,
// subtle hairlines, cobalt brand accent. Low cognitive load.
export const OB_C = {
  canvas:     '#FFFFFF',                            // pure white page bg
  surface:    '#FFFFFF',                            // card surface
  surfaceAlt: '#F8FAFC',                            // very faint slate for layered accents
  sidebarBg:  '#F8FAFC',                            // left rail — slight tint
  ink:        '#0F172A',                            // slate-900
  inkSoft:    '#334155',                            // slate-700
  sub:        '#64748B',                            // slate-500
  subDim:     '#94A3B8',                            // slate-400
  hairline:   '#E2E8F0',                            // slate-200
  hairlineHi: '#CBD5E1',                            // slate-300
  accent:     '#3D7BFF',                            // V4 blueSoft — brand cobalt
  accentHi:   '#1B4FE0',                            // V4 blue
  accentSoft: 'rgba(91, 148, 255, 0.10)',
  skyLight:   '#5B92FF',                            // V4 blueBright
  good:       '#10B981',
  goodSoft:   'rgba(16, 185, 129, 0.10)',
  danger:     '#EF4444',
  dangerSoft: 'rgba(239, 68, 68, 0.08)',
}

export const OB_SANS  = FONT_SANS
export const OB_SERIF = FONT_SERIF

// Subtle elevation — feel premium without becoming heavy or noisy.
export const OB_RAISED_CARD = '0 1px 2px rgba(15, 23, 42, 0.04), 0 8px 24px -12px rgba(15, 23, 42, 0.10)'
export const OB_RAISED_INPUT = '0 1px 2px rgba(15, 23, 42, 0.04)'
export const OB_RAISED_INPUT_FOCUS = '0 0 0 3px rgba(91, 148, 255, 0.18)'

export default function OnboardingLayout({ children, currentStep, totalSteps = 5 }) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [onboardingData, setOnboardingData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!user) return

    const loadProgress = async () => {
      const { data, error } = await supabase
        .from('onboarding_progress')
        .select('*')
        .eq('user_id', user.id)
        .single()

      if (error && error.code !== 'PGRST116') {
        console.error('Error loading onboarding progress:', error)
      }

      if (data) {
        setOnboardingData(data)
        if (data.current_step > currentStep) {
          navigate(`/onboarding/step-${data.current_step}`)
        }
      } else {
        const { data: newData, error: createError } = await supabase
          .from('onboarding_progress')
          .upsert({ user_id: user.id, current_step: 1, data: {} }, { onConflict: 'user_id' })
          .select()
          .single()

        if (createError) {
          console.error('Error creating onboarding progress:', createError)
        } else {
          setOnboardingData(newData)
        }
      }
      setLoading(false)
    }

    loadProgress()
  }, [user, currentStep, navigate])

  const updateProgress = async (step, data) => {
    if (!user) return
    const { error } = await supabase
      .from('onboarding_progress')
      .update({
        current_step: step,
        data: { ...onboardingData?.data, ...data },
        updated_at: new Date().toISOString(),
      })
      .eq('user_id', user.id)
    if (error) console.error('Error updating progress:', error)
  }

  if (loading) {
    return (
      <div
        className="min-h-screen flex items-center justify-center"
        style={{ background: OB_C.canvas }}
      >
        <span
          className="inline-block w-8 h-8 rounded-full animate-spin"
          style={{ border: `2px solid rgba(91,148,255,0.20)`, borderTopColor: OB_C.accent }}
        />
      </div>
    )
  }

  return (
    <div
      className="min-h-screen flex"
      style={{ background: OB_C.canvas, fontFamily: OB_SANS, color: OB_C.ink }}
    >
      {/* Left rail (lg+) */}
      <aside
        className="hidden lg:flex lg:w-[44%] xl:w-[42%] flex-col justify-between p-10 xl:p-14"
        style={{
          background: OB_C.sidebarBg,
          borderRight: `1px solid ${OB_C.hairline}`,
        }}
      >
        {/* Wordmark */}
        <div className="flex flex-col">
          <BrandMark size="md" />
          <span
            className="mt-1.5 ml-[18px]"
            style={{
              color: OB_C.subDim, fontSize: 9.5,
              letterSpacing: '0.18em', textTransform: 'uppercase',
            }}
          >
            Be reachable. Get booked.
          </span>
        </div>

        {/* Center: step indicator + headline (children) */}
        <div className="max-w-md">
          {/* Step indicator */}
          <div className="flex items-center gap-2 mb-7">
            {[...Array(totalSteps)].map((_, i) => (
              <div
                key={i}
                className="h-1 rounded-full transition-all duration-300"
                style={{
                  width: i < currentStep ? 28 : 18,
                  background: i < currentStep ? OB_C.accent : OB_C.hairlineHi,
                }}
              />
            ))}
            <span
              className="ml-3"
              style={{
                color: OB_C.sub, fontSize: 12,
                fontWeight: 600, letterSpacing: '0.04em', textTransform: 'uppercase',
              }}
            >
              Step {currentStep} of {totalSteps}
            </span>
          </div>

          {children && typeof children === 'function'
            ? children({ onboardingData, updateProgress, currentStep })
            : children}
        </div>

        {/* Footer hint */}
        <div
          className="inline-flex items-center gap-2"
          style={{ color: OB_C.sub, fontSize: 12 }}
        >
          <Zap className="w-3.5 h-3.5" strokeWidth={2} style={{ color: OB_C.accent }} />
          <span>You can edit any of this later in Settings.</span>
        </div>
      </aside>

      {/* Right form area */}
      <div className="w-full lg:w-[56%] xl:w-[58%] flex flex-col" style={{ background: OB_C.canvas }}>
        {/* Mobile top bar */}
        <div className="lg:hidden flex items-center justify-between px-6 py-5">
          <BrandMark size="sm" />
          <span
            style={{ color: OB_C.sub, fontSize: 12, fontWeight: 600, letterSpacing: '0.04em', textTransform: 'uppercase' }}
          >
            Step {currentStep}/{totalSteps}
          </span>
        </div>

        {children && typeof children === 'function'
          ? children({ onboardingData, updateProgress, currentStep, isRightSide: true })
          : children}
      </div>
    </div>
  )
}
