import { useState } from 'react'
import { useNavigate } from 'react-router'
import { AtSign, Check, ExternalLink, Plus, Zap } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { supabase } from '../../lib/supabase'
import OnboardingLayout, {
  OB_C, OB_SERIF, OB_RAISED_INPUT, OB_RAISED_INPUT_FOCUS,
} from './OnboardingLayout'
import { Footer } from './Step1'

const SOCIAL_LINKS = [
  { id: 'instagram', name: 'Instagram',  placeholder: '@arjun.designs' },
  { id: 'linkedin',  name: 'LinkedIn',   placeholder: 'linkedin.com/in/arjunverma' },
  { id: 'twitter',   name: 'X / Twitter', placeholder: '@arjunverma' },
  { id: 'youtube',   name: 'YouTube',    placeholder: 'youtube.com/@channel' },
  { id: 'whatsapp',  name: 'WhatsApp',   placeholder: '+91 98765 43210' },
  { id: 'email',     name: 'Email',      placeholder: 'arjun@verma.studio' },
]

export default function Step3() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [links, setLinks] = useState({
    instagram: '', linkedin: '', twitter: '', youtube: '', whatsapp: '', email: '',
  })
  const [customLinks, setCustomLinks] = useState([])
  const [loading, setLoading] = useState(false)
  const [focusedId, setFocusedId] = useState(null)

  const handleLinkChange = (id, value) => setLinks((prev) => ({ ...prev, [id]: value }))
  const handleAddCustomLink = () => setCustomLinks((prev) => [...prev, { name: '', url: '' }])
  const handleCustomLinkChange = (i, field, value) =>
    setCustomLinks((prev) => prev.map((l, j) => (j === i ? { ...l, [field]: value } : l)))

  const handleContinue = async () => {
    setLoading(true)
    try {
      const socialLinks = Object.entries(links).filter(([, v]) => v.trim() !== '')
      const { error: profileError } = await supabase
        .from('profiles')
        .update({
          social_links: Object.fromEntries(socialLinks),
          custom_links: customLinks.filter((l) => l.name && l.url),
        })
        .eq('id', user.id)
      if (profileError) throw profileError

      const { error: progressError } = await supabase
        .from('onboarding_progress')
        .upsert({
          user_id: user.id,
          current_step: 4,
          data: { social_links: links, custom_links: customLinks },
          updated_at: new Date().toISOString(),
        }, { onConflict: 'user_id' })
      if (progressError) throw progressError

      navigate('/onboarding/step-4')
    } catch (err) {
      console.error('Step 3 error:', err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <OnboardingLayout currentStep={3}>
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
                  Connect your <span style={{ fontStyle: 'italic', color: OB_C.accent }}>presence</span>.
                </h1>
              </div>

              {/* Social grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-4">
                {SOCIAL_LINKS.map((link) => {
                  const value = links[link.id]
                  const filled = value && value.trim() !== ''
                  const isFocused = focusedId === link.id
                  return (
                    <div
                      key={link.id}
                      className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 transition-all"
                      style={{
                        background: OB_C.surface,
                        border: `1px solid ${isFocused ? OB_C.accent : filled ? OB_C.accent + '66' : OB_C.hairline}`,
                        boxShadow: isFocused ? OB_RAISED_INPUT_FOCUS : OB_RAISED_INPUT,
                      }}
                    >
                      <span
                        className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
                        style={{
                          background: filled ? OB_C.accentSoft : OB_C.surfaceAlt,
                          color: filled ? OB_C.accent : OB_C.subDim,
                          border: `1px solid ${filled ? OB_C.accent + '33' : OB_C.hairline}`,
                        }}
                      >
                        <AtSign className="w-3.5 h-3.5" strokeWidth={2} />
                      </span>
                      <div className="flex-1 min-w-0">
                        <p style={{
                          color: OB_C.subDim, fontSize: 11, fontWeight: 600,
                          letterSpacing: '0.05em', textTransform: 'uppercase',
                        }}>
                          {link.name}
                        </p>
                        <input
                          type="text"
                          value={value}
                          onChange={(e) => handleLinkChange(link.id, e.target.value)}
                          placeholder={link.placeholder}
                          onFocus={() => setFocusedId(link.id)}
                          onBlur={() => setFocusedId(null)}
                          className="w-full bg-transparent outline-none"
                          style={{ color: OB_C.ink, fontSize: 13, fontWeight: 500 }}
                        />
                      </div>
                      {filled && (
                        <Check className="w-4 h-4 shrink-0" strokeWidth={2.2} style={{ color: OB_C.good }} />
                      )}
                    </div>
                  )
                })}
              </div>

              {/* Add custom link */}
              <button
                onClick={handleAddCustomLink}
                className="w-full flex items-center justify-center gap-2 rounded-xl py-3 mb-4 transition-all"
                style={{
                  background: 'transparent',
                  border: `1.5px dashed ${OB_C.hairlineHi}`,
                  color: OB_C.sub, fontSize: 13, fontWeight: 500,
                }}
                onMouseOver={(e) => { e.currentTarget.style.borderColor = OB_C.accent; e.currentTarget.style.color = OB_C.accent }}
                onMouseOut={(e) => { e.currentTarget.style.borderColor = OB_C.hairlineHi; e.currentTarget.style.color = OB_C.sub }}
              >
                <Plus className="w-4 h-4" strokeWidth={2} />
                Add custom link (portfolio, Substack, Calendly…)
              </button>

              {customLinks.map((link, index) => (
                <div key={index} className="flex gap-2 mb-2.5">
                  <CustomInput
                    value={link.name}
                    onChange={(v) => handleCustomLinkChange(index, 'name', v)}
                    placeholder="Link name"
                  />
                  <CustomInput
                    value={link.url}
                    onChange={(v) => handleCustomLinkChange(index, 'url', v)}
                    placeholder="https://…"
                  />
                </div>
              ))}

              {/* Smart routing card */}
              <div
                className="rounded-xl p-4 mb-6 flex items-start gap-3"
                style={{
                  background: OB_C.accentSoft,
                  border: `1px solid ${OB_C.accent}26`,
                }}
              >
                <div
                  className="w-7 h-7 rounded-full flex items-center justify-center shrink-0"
                  style={{ background: OB_C.surface, color: OB_C.accent, border: `1px solid ${OB_C.accent}33` }}
                >
                  <Zap className="w-3.5 h-3.5" strokeWidth={2} />
                </div>
                <div>
                  <p style={{ color: OB_C.ink, fontSize: 13, fontWeight: 600 }}>Smart routing is on</p>
                  <p style={{ color: OB_C.sub, fontSize: 12, lineHeight: 1.5, marginTop: 2 }}>
                    Your AI picks the right channel for each lead. Quick questions go to chat, scheduled talks to calendar, urgent stuff to WhatsApp.
                  </p>
                </div>
              </div>

              <Footer
                onBack={() => navigate('/onboarding/step-2')}
                onSkip={() => navigate('/onboarding/step-4')}
                onContinue={handleContinue}
                disabled={loading}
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
              Connect your <span style={{ fontStyle: 'italic', color: OB_C.accent }}>presence</span>.
            </h1>
            <p className="mt-4" style={{ color: OB_C.sub, fontSize: 14, lineHeight: 1.55 }}>
              Add the links you want visitors to reach you on. We'll show them as buttons and let your AI route messages to the right channel.
            </p>
          </>
        )
      }}
    </OnboardingLayout>
  )
}

function CustomInput({ value, onChange, placeholder }) {
  return (
    <input
      type="text"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="flex-1 rounded-xl py-2.5 px-4 outline-none transition-all"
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
