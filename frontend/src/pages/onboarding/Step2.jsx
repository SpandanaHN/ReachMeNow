import { useState } from 'react'
import { useNavigate } from 'react-router'
import { Camera, X } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { supabase } from '../../lib/supabase'
import OnboardingLayout, {
  OB_C, OB_SERIF, OB_RAISED_INPUT, OB_RAISED_INPUT_FOCUS,
} from './OnboardingLayout'
import { Footer } from './Step1'

const ROLES = ['Consultant', 'Creator', 'Coach', 'Freelancer', 'Founder', 'Designer', 'Developer', 'Other']

export default function Step2() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [displayName, setDisplayName] = useState('')
  const [pronouns, setPronouns] = useState('')
  const [oneLiner, setOneLiner] = useState('')
  const [selectedRole, setSelectedRole] = useState('')
  const [about, setAbout] = useState('')
  const [avatarUrl, setAvatarUrl] = useState('')
  const [skills, setSkills] = useState([])
  const [skillInput, setSkillInput] = useState('')
  const [uploading, setUploading] = useState(false)
  const [loading, setLoading] = useState(false)

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    const fileExt = file.name.split('.').pop()
    const filePath = `${user.id}/avatar.${fileExt}`
    const { error: uploadError } = await supabase.storage
      .from('avatars')
      .upload(filePath, file, { upsert: true })
    if (uploadError) {
      console.error('Upload error:', uploadError)
    } else {
      const { data: { publicUrl } } = supabase.storage.from('avatars').getPublicUrl(filePath)
      setAvatarUrl(publicUrl)
    }
    setUploading(false)
  }

  const handleContinue = async () => {
    setLoading(true)
    try {
      const { error: profileError } = await supabase
        .from('profiles')
        .update({
          display_name: displayName,
          pronouns,
          one_liner: oneLiner,
          role: selectedRole,
          bio: about,
          avatar_url: avatarUrl,
          skills,
        })
        .eq('id', user.id)
      if (profileError) throw profileError

      const { error: progressError } = await supabase
        .from('onboarding_progress')
        .upsert({
          user_id: user.id,
          current_step: 3,
          data: { display_name: displayName, pronouns, one_liner: oneLiner, role: selectedRole, bio: about, avatar_url: avatarUrl, skills },
          updated_at: new Date().toISOString(),
        }, { onConflict: 'user_id' })
      if (progressError) throw progressError

      navigate('/onboarding/step-3')
    } catch (err) {
      console.error('Step 2 error:', err)
    } finally {
      setLoading(false)
    }
  }

  const getInitials = () => {
    if (displayName) return displayName.split(' ').map((n) => n[0]).join('').substring(0, 2).toUpperCase()
    return 'AV'
  }

  return (
    <OnboardingLayout currentStep={2}>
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
                  Tell us who <span style={{ fontStyle: 'italic', color: OB_C.accent }}>you are</span>.
                </h1>
              </div>

              {/* Profile photo */}
              <div className="flex items-start gap-4 mb-6">
                <div className="relative">
                  <div
                    className="w-16 h-16 rounded-full flex items-center justify-center overflow-hidden"
                    style={{
                      background: `linear-gradient(135deg, ${OB_C.accent} 0%, ${OB_C.accentHi} 100%)`,
                      color: '#FFFFFF', fontSize: 20, fontWeight: 700, letterSpacing: '-0.012em',
                      boxShadow: `0 8px 18px -8px ${OB_C.accent}80`,
                    }}
                  >
                    {avatarUrl
                      ? <img src={avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
                      : getInitials()
                    }
                  </div>
                  <label
                    className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full flex items-center justify-center cursor-pointer transition-colors"
                    style={{
                      background: OB_C.surface,
                      border: `1px solid ${OB_C.hairlineHi}`,
                      color: OB_C.accent,
                      boxShadow: '0 4px 10px -4px rgba(31,18,8,0.18)',
                    }}
                  >
                    <Camera className="w-3.5 h-3.5" strokeWidth={2} />
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleAvatarUpload}
                      disabled={uploading}
                      className="hidden"
                    />
                  </label>
                </div>
                <div>
                  <h3 style={{ color: OB_C.ink, fontSize: 14, fontWeight: 600 }}>Profile photo</h3>
                  <p style={{ color: OB_C.sub, fontSize: 12 }}>Square, at least 400×400px. PNG or JPG.</p>
                </div>
              </div>

              {/* Display name + Pronouns */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-4">
                <Labeled label="Display name">
                  <TextInput value={displayName} onChange={setDisplayName} placeholder="Arjun Verma" />
                </Labeled>
                <Labeled label="Pronouns (optional)">
                  <TextInput value={pronouns} onChange={setPronouns} placeholder="he/him" />
                </Labeled>
              </div>

              {/* One-liner */}
              <Labeled label="What you do (one line)" className="mb-4">
                <TextInput
                  value={oneLiner}
                  onChange={setOneLiner}
                  placeholder="I help SaaS founders ship faster, with less drama."
                />
              </Labeled>

              {/* Role */}
              <div className="mb-4">
                <Label>Pick a role</Label>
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
                            ? `linear-gradient(180deg, ${OB_C.accent} 0%, ${OB_C.accentHi} 100%)`
                            : OB_C.surface,
                          color: isActive ? '#FFFFFF' : OB_C.ink,
                          border: `1px solid ${isActive ? OB_C.accentHi : OB_C.hairlineHi}`,
                          fontSize: 12, fontWeight: 500,
                          boxShadow: isActive ? `0 6px 14px -6px ${OB_C.accent}80` : 'none',
                        }}
                        onMouseOver={(e) => { if (!isActive) e.currentTarget.style.borderColor = OB_C.accent }}
                        onMouseOut={(e) => { if (!isActive) e.currentTarget.style.borderColor = OB_C.hairlineHi }}
                      >
                        {role}
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* About */}
              <Labeled label="About (shown on your page)" className="mb-4">
                <TextArea value={about} onChange={setAbout} rows={4}
                  placeholder="Independent product designer & creator from Bangalore. 8 years working with early-stage teams." />
              </Labeled>

              {/* Skills */}
              <div className="mb-6">
                <Label>Skills (press Enter to add)</Label>
                {skills.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mb-2">
                    {skills.map((skill, i) => (
                      <span
                        key={i}
                        className="inline-flex items-center gap-1.5 rounded-full pl-3 pr-1.5 py-1"
                        style={{
                          background: OB_C.accentSoft, color: OB_C.accentHi,
                          border: `1px solid ${OB_C.accent}26`,
                          fontSize: 12, fontWeight: 500,
                        }}
                      >
                        {skill}
                        <button
                          onClick={() => setSkills(skills.filter((_, j) => j !== i))}
                          className="inline-flex items-center justify-center w-4 h-4 rounded-full"
                          style={{ color: OB_C.accentHi }}
                          aria-label={`Remove ${skill}`}
                        >
                          <X className="w-3 h-3" strokeWidth={2.4} />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
                <TextInput
                  value={skillInput}
                  onChange={setSkillInput}
                  placeholder="Add a skill (e.g., Strategy, Growth, Design)"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && skillInput.trim()) {
                      e.preventDefault()
                      setSkills([...skills, skillInput.trim()])
                      setSkillInput('')
                    }
                  }}
                />
              </div>

              <Footer
                onBack={() => navigate('/onboarding/step-1')}
                onSkip={() => navigate('/onboarding/step-3')}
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
              Tell us who <span style={{ fontStyle: 'italic', color: OB_C.accent }}>you are</span>.
            </h1>
            <p className="mt-4" style={{ color: OB_C.sub, fontSize: 14, lineHeight: 1.55 }}>
              A short profile and a clear one-liner. This is the first thing your visitors see, so make it sound like you.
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

function Labeled({ label, className = '', children }) {
  return (
    <div className={className}>
      <Label>{label}</Label>
      {children}
    </div>
  )
}

function TextInput({ value, onChange, placeholder, onKeyDown }) {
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
