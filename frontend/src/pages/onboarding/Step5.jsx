import { useState } from 'react'
import { useNavigate } from 'react-router'
import { Check, Loader2 } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { supabase } from '../../lib/supabase'
import OnboardingLayout, {
  OB_C, OB_SERIF, OB_RAISED_INPUT, OB_RAISED_INPUT_FOCUS,
} from './OnboardingLayout'
import { Footer } from './Step1'
import { authedFetch } from '../../lib/chatbotApi'

export default function Step5() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)

  const [workItems, setWorkItems] = useState([
    { id: 1, title: '', subtitle: '', category: 'CASE 1' },
    { id: 2, title: '', subtitle: '', category: 'CASE 2' },
    { id: 3, title: '', subtitle: '', category: 'CASE 3' },
  ])

  const [portfolioItems, setPortfolioItems] = useState([
    { title: '', image: '', url: '' },
    { title: '', image: '', url: '' },
    { title: '', image: '', url: '' },
    { title: '', image: '', url: '' },
  ])

  const [bookingSlots, setBookingSlots] = useState([
    { day: '', time: '', type: '30-MIN DISCOVERY - VIDEO CALL' },
    { day: '', time: '', type: '30-MIN DISCOVERY - VIDEO CALL' },
  ])

  const [qualificationSettings, setQualificationSettings] = useState({
    // Free-form description of the operator's ideal lead — fed into the
    // bot's persona prompt + RAG chunks so it can self-screen visitors
    // the same way the voice agent does during a conversation.
    ideal_lead_description: '',
    min_budget: 1000,
    max_timeline_weeks: 12,
    qualification_score_threshold: 70,
    booking_link: '',
  })

  const handleWorkItemChange = (i, field, value) =>
    setWorkItems((prev) => prev.map((it, j) => (j === i ? { ...it, [field]: value } : it)))
  const handlePortfolioItemChange = (i, field, value) =>
    setPortfolioItems((prev) => prev.map((it, j) => (j === i ? { ...it, [field]: value } : it)))
  const handleBookingSlotChange = (i, field, value) =>
    setBookingSlots((prev) => prev.map((s, j) => (j === i ? { ...s, [field]: value } : s)))
  const handleQualificationChange = (field, value) =>
    setQualificationSettings((prev) => ({ ...prev, [field]: value }))

  const handleContinue = async () => {
    setLoading(true)
    try {
      const filteredWorkItems = workItems.filter((it) => it.title.trim() !== '')
      const filteredPortfolioItems = portfolioItems.filter((it) => it.title.trim() !== '' || it.image.trim() !== '')
      const filteredBookingSlots = bookingSlots.filter((s) => s.day.trim() !== '' && s.time.trim() !== '')

      const { error: profileError } = await supabase
        .from('profiles')
        .update({
          work_items: filteredWorkItems,
          portfolio_items: filteredPortfolioItems,
          booking_slots: filteredBookingSlots,
          updated_at: new Date().toISOString(),
        })
        .eq('id', user.id)

      try {
        await authedFetch(`/qualification-settings/${user.id}`, {
          method: 'POST',
          body: JSON.stringify(qualificationSettings),
        })
      } catch (qualError) {
        console.error('Error saving qualification settings:', qualError)
      }

      if (profileError) throw profileError

      const { error: progressError } = await supabase
        .from('onboarding_progress')
        .upsert({
          user_id: user.id,
          current_step: 5,
          completed: true,
          data: { work_items: filteredWorkItems, portfolio_items: filteredPortfolioItems, booking_slots: filteredBookingSlots },
          updated_at: new Date().toISOString(),
        }, { onConflict: 'user_id' })
      if (progressError) throw progressError

      const { data: profileData } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single()
      if (profileData) {
        try {
          await authedFetch('/ingest-profile', {
            method: 'POST',
            body: JSON.stringify({ user_id: user.id, profile_data: profileData }),
          })
        } catch (ingestError) {
          console.error('Error calling chatbot ingestion:', ingestError)
        }
      }

      navigate('/dashboard')
    } catch (err) {
      console.error('Step 5 error:', err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <OnboardingLayout currentStep={5}>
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
                  Showcase your <span style={{ fontStyle: 'italic', color: OB_C.accent }}>work</span>.
                </h1>
              </div>

              {/* Recent work */}
              <SectionTitle title="Recent work" sub="Up to 3 projects, cases, or roles." />
              <div className="space-y-2.5 mb-6">
                {workItems.map((item, i) => (
                  <div key={item.id} className="rounded-xl p-3"
                    style={{
                      background: OB_C.surfaceAlt,
                      border: `1px solid ${OB_C.hairline}`,
                    }}
                  >
                    <p style={{
                      color: OB_C.subDim, fontSize: 11, fontWeight: 700,
                      letterSpacing: '0.12em', textTransform: 'uppercase',
                      marginBottom: 6,
                    }}>
                      {item.category}
                    </p>
                    <UnderlineInput
                      value={item.title}
                      onChange={(v) => handleWorkItemChange(i, 'title', v)}
                      placeholder="Project name (e.g., Lumen AI)"
                    />
                    <div className="mt-2">
                      <UnderlineInput
                        value={item.subtitle}
                        onChange={(v) => handleWorkItemChange(i, 'subtitle', v)}
                        placeholder="Brief description"
                        small
                      />
                    </div>
                  </div>
                ))}
              </div>

              {/* Portfolio */}
              <SectionTitle title="Portfolio items" sub="Up to 4. Visual work visitors can click into." />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-6">
                {portfolioItems.map((item, i) => (
                  <div key={i} className="rounded-xl p-3"
                    style={{
                      background: OB_C.surfaceAlt,
                      border: `1px solid ${OB_C.hairline}`,
                    }}
                  >
                    <UnderlineInput
                      value={item.title}
                      onChange={(v) => handlePortfolioItemChange(i, 'title', v)}
                      placeholder={`Item ${i + 1} title`}
                    />
                    <div className="mt-2">
                      <UnderlineInput
                        value={item.image}
                        onChange={(v) => handlePortfolioItemChange(i, 'image', v)}
                        placeholder="Image URL (optional)"
                        small
                      />
                    </div>
                  </div>
                ))}
              </div>

              {/* Booking slots */}
              <SectionTitle title="Booking slots" sub="Up to 2. Qualified leads pick from these." />
              <div className="space-y-2.5 mb-6">
                {bookingSlots.map((slot, i) => (
                  <div key={i} className="rounded-xl p-3 flex gap-3"
                    style={{
                      background: OB_C.surfaceAlt,
                      border: `1px solid ${OB_C.hairline}`,
                    }}
                  >
                    <UnderlineInput
                      value={slot.day}
                      onChange={(v) => handleBookingSlotChange(i, 'day', v)}
                      placeholder="Day (e.g., Wed, May 7)"
                    />
                    <UnderlineInput
                      value={slot.time}
                      onChange={(v) => handleBookingSlotChange(i, 'time', v)}
                      placeholder="Time (e.g., 11:00 AM)"
                    />
                  </div>
                ))}
              </div>

              {/* Qualification */}
              <SectionTitle
                title="Lead qualification criteria"
                sub="Your AI uses these to decide who reaches your calendar."
              />

              {/* Free-form ideal-lead description. This is what brings
                  manual onboarding up to the same context-richness as
                  the voice flow — the bot reads this and learns who
                  you actually want to meet. */}
              <div className="rounded-xl p-3 mb-2.5"
                style={{
                  background: OB_C.surfaceAlt,
                  border: `1px solid ${OB_C.hairline}`,
                }}
              >
                <p style={{
                  color: OB_C.subDim, fontSize: 11, fontWeight: 700,
                  letterSpacing: '0.12em', textTransform: 'uppercase',
                  marginBottom: 6,
                }}>
                  Describe your ideal lead
                </p>
                <textarea
                  value={qualificationSettings.ideal_lead_description}
                  onChange={(e) => handleQualificationChange('ideal_lead_description', e.target.value)}
                  placeholder={
                    'e.g. Series A B2B SaaS founders, US/EU, $5k+/mo budget, ' +
                    'looking for help with outbound. I don\'t take agencies, ' +
                    'marketplaces, or anything pre-revenue.'
                  }
                  rows={4}
                  className="w-full bg-transparent outline-none resize-none"
                  style={{
                    color: OB_C.ink, fontSize: 14, lineHeight: 1.55,
                    padding: '6px 0',
                  }}
                />
                <p className="mt-1" style={{ color: OB_C.subDim, fontSize: 11, lineHeight: 1.5 }}>
                  Be specific. Your AI uses these exact words to screen visitors
                  before unlocking your calendar — same context the voice flow
                  picks up naturally.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-2.5">
                <NumberCard
                  label="Minimum budget ($)"
                  value={qualificationSettings.min_budget}
                  onChange={(v) => handleQualificationChange('min_budget', parseInt(v) || 0)}
                  placeholder="1000"
                />
                <NumberCard
                  label="Max timeline (weeks)"
                  value={qualificationSettings.max_timeline_weeks}
                  onChange={(v) => handleQualificationChange('max_timeline_weeks', parseInt(v) || 0)}
                  placeholder="12"
                />
              </div>
              <div className="rounded-xl p-3 mb-6"
                style={{
                  background: OB_C.surfaceAlt,
                  border: `1px solid ${OB_C.hairline}`,
                }}
              >
                <p style={{
                  color: OB_C.subDim, fontSize: 11, fontWeight: 700,
                  letterSpacing: '0.12em', textTransform: 'uppercase',
                  marginBottom: 6,
                }}>
                  Booking / Calendar link (optional)
                </p>
                <UnderlineInput
                  value={qualificationSettings.booking_link}
                  onChange={(v) => handleQualificationChange('booking_link', v)}
                  placeholder="https://calendly.com/yourname"
                  type="url"
                />
                <p className="mt-1" style={{ color: OB_C.subDim, fontSize: 11 }}>
                  Your chatbot will share this with qualified leads.
                </p>
              </div>

              {/* Finish button (slightly different: uses Footer pattern w/ custom label) */}
              <FinishFooter
                onBack={() => navigate('/onboarding/step-4')}
                onSkip={() => navigate('/dashboard')}
                onFinish={handleContinue}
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
              Showcase your <span style={{ fontStyle: 'italic', color: OB_C.accent }}>work</span>.
            </h1>
            <p className="mt-4" style={{ color: OB_C.sub, fontSize: 14, lineHeight: 1.55 }}>
              Add your recent projects, portfolio items, and available booking slots. This helps visitors understand what you do, and lets your AI book qualified meetings.
            </p>
          </>
        )
      }}
    </OnboardingLayout>
  )
}

function SectionTitle({ title, sub }) {
  return (
    <div className="mb-3">
      <h3 style={{ color: OB_C.ink, fontSize: 14, fontWeight: 600, letterSpacing: '-0.005em' }}>
        {title}
      </h3>
      {sub && (
        <p style={{ color: OB_C.sub, fontSize: 12, lineHeight: 1.5 }}>
          {sub}
        </p>
      )}
    </div>
  )
}

function UnderlineInput({ value, onChange, placeholder, small, type = 'text' }) {
  return (
    <input
      type={type}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="w-full bg-transparent py-1 outline-none transition-colors"
      style={{
        borderBottom: `1px solid ${OB_C.hairline}`,
        color: OB_C.ink,
        fontSize: small ? 12 : 13.5,
        fontWeight: small ? 400 : 500,
      }}
      onFocus={(e) => (e.currentTarget.style.borderBottomColor = OB_C.accent)}
      onBlur={(e) => (e.currentTarget.style.borderBottomColor = OB_C.hairline)}
    />
  )
}

function NumberCard({ label, value, onChange, placeholder }) {
  return (
    <div className="rounded-xl p-3"
      style={{
        background: OB_C.surfaceAlt,
        border: `1px solid ${OB_C.hairline}`,
      }}
    >
      <p style={{
        color: OB_C.subDim, fontSize: 11, fontWeight: 700,
        letterSpacing: '0.12em', textTransform: 'uppercase',
        marginBottom: 6,
      }}>
        {label}
      </p>
      <UnderlineInput
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        type="number"
      />
    </div>
  )
}

function FinishFooter({ onBack, onSkip, onFinish, loading }) {
  return (
    <div
      className="flex items-center justify-between pt-6 mt-8"
      style={{ borderTop: `1px solid ${OB_C.hairline}` }}
    >
      <button
        onClick={onBack}
        className="inline-flex items-center gap-1 transition-colors"
        style={{ color: OB_C.sub, fontSize: 13, fontWeight: 500 }}
        onMouseOver={(e) => (e.currentTarget.style.color = OB_C.ink)}
        onMouseOut={(e) => (e.currentTarget.style.color = OB_C.sub)}
      >
        ← Back
      </button>
      <div className="flex items-center gap-4">
        <button
          onClick={onSkip}
          className="transition-colors"
          style={{ color: OB_C.sub, fontSize: 13, fontWeight: 500 }}
          onMouseOver={(e) => (e.currentTarget.style.color = OB_C.ink)}
          onMouseOut={(e) => (e.currentTarget.style.color = OB_C.sub)}
        >
          Skip for now
        </button>
        <button
          onClick={onFinish}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-full px-6 py-2.5 transition-all"
          style={{
            background: `linear-gradient(180deg, ${OB_C.accent} 0%, ${OB_C.accentHi} 100%)`,
            color: '#FFFFFF',
            border: `1px solid ${OB_C.accentHi}`,
            fontSize: 14, fontWeight: 600,
            boxShadow: `0 10px 22px -10px ${OB_C.accent}99`,
            opacity: loading ? 0.8 : 1,
            cursor: loading ? 'wait' : 'pointer',
          }}
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" strokeWidth={2} />
              Finishing…
            </>
          ) : (
            <>
              <Check className="w-4 h-4" strokeWidth={2.4} />
              Finish setup
            </>
          )}
        </button>
      </div>
    </div>
  )
}

// Re-export to silence unused-import lint warning on Footer (Step5 uses its own FinishFooter)
export { Footer }
