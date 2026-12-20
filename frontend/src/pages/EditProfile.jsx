import { useState, useEffect } from 'react'
import { Link, useNavigate, useOutletContext } from 'react-router'
import { ExternalLink, Palette, RotateCcw, CheckCircle2, AlertCircle } from 'lucide-react'

import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../lib/supabase'
import { fetchProfile, updateProfile, ingestProfileToChatbot } from '../lib/profileApi'
import { useListItems } from '../hooks/useListItems'
import BasicInfoSection from '../components/edit-profile/BasicInfoSection'
import SkillsSection from '../components/edit-profile/SkillsSection'
import WorkSection from '../components/edit-profile/WorkSection'
import PortfolioSection from '../components/edit-profile/PortfolioSection'
import BookingSection from '../components/edit-profile/BookingSection'
import LinksSection from '../components/edit-profile/LinksSection'
import SocialLinksSection from '../components/edit-profile/SocialLinksSection'
import QualificationSection from '../components/edit-profile/QualificationSection'
import { FONT_SANS as SANS, FONT_SERIF as SERIF } from '../lib/typography'

// Theme-aware palette — values come from CSS vars in index.css.
const C = {
  canvas:     'var(--db-canvas)',
  surface:    'var(--db-surface)',
  ink:        'var(--db-ink)',
  sub:        'var(--db-sub)',
  subDim:     'var(--db-sub-dim)',
  hairline:   'var(--db-hairline)',
  hairlineHi: 'var(--db-hairline-hi)',
  accent:     'var(--db-accent)',
  accentHi:   'var(--db-accent-hi)',
  accentSoft: 'var(--db-accent-soft)',
  good:       'var(--db-good)',
  goodSoft:   'var(--db-good-soft)',
  danger:     'var(--db-danger)',
  dangerSoft: 'var(--db-danger-soft)',
}


const emptyWorkItem = (i) => ({ id: i + 1, title: '', subtitle: '', category: `CASE ${i + 1}` })
const emptyPortfolioItem = () => ({ title: '', image: '', url: '' })
const emptyBookingSlot = () => ({ day: '', time: '', type: '30-MIN DISCOVERY - VIDEO CALL' })
const emptyCustomLink = () => ({ name: '', url: '' })

const DEFAULT_WORK = [emptyWorkItem(0)]
const DEFAULT_PORTFOLIO = [emptyPortfolioItem()]
const DEFAULT_BOOKING = [emptyBookingSlot()]

function GhostButton({ icon: Icon, children, onClick, disabled, to, target }) {
  const baseStyle = {
    background: C.surface,
    border: `1px solid ${C.hairlineHi}`,
    color: C.ink,
    fontSize: 12, fontWeight: 500,
    boxShadow: '0 2px 4px rgba(31,18,8,0.05)',
  }
  const className = 'inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 transition-all'
  const hoverIn = (e) => {
    e.currentTarget.style.borderColor = `${C.accent}80`
    e.currentTarget.style.color = C.accent
  }
  const hoverOut = (e) => {
    e.currentTarget.style.borderColor = C.hairlineHi
    e.currentTarget.style.color = C.ink
  }
  if (to) {
    return (
      <Link to={to} target={target} className={className} style={baseStyle} onMouseOver={hoverIn} onMouseOut={hoverOut}>
        {Icon && <Icon size={12} strokeWidth={2} />}
        {children}
      </Link>
    )
  }
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={className}
      style={{ ...baseStyle, opacity: disabled ? 0.6 : 1, cursor: disabled ? 'wait' : 'pointer' }}
      onMouseOver={(e) => { if (!disabled) hoverIn(e) }}
      onMouseOut={(e) => { if (!disabled) hoverOut(e) }}
    >
      {Icon && <Icon size={12} strokeWidth={2} />}
      {children}
    </button>
  )
}

export default function EditProfile() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const outletContext = useOutletContext() || {}
  const layoutProfile = outletContext.profile

  const [profile, setProfile] = useState(layoutProfile || null)
  const [loading, setLoading] = useState(!layoutProfile)
  const [saving, setSaving] = useState(false)
  const [restartingOnboarding, setRestartingOnboarding] = useState(false)
  const [message, setMessage] = useState('')

  // Auto-dismiss the success/error toast after 4 seconds
  useEffect(() => {
    if (!message) return
    const t = setTimeout(() => setMessage(''), 4000)
    return () => clearTimeout(t)
  }, [message])

  const [displayName, setDisplayName] = useState('')
  const [pronouns, setPronouns] = useState('')
  const [oneLiner, setOneLiner] = useState('')
  const [selectedRole, setSelectedRole] = useState('')
  const [bio, setBio] = useState('')
  const [avatarUrl, setAvatarUrl] = useState('')
  const [skills, setSkills] = useState([])
  const [socialLinks, setSocialLinks] = useState({})

  const workItems = useListItems(DEFAULT_WORK, emptyWorkItem)
  const portfolioItems = useListItems(DEFAULT_PORTFOLIO, emptyPortfolioItem)
  const bookingSlots = useListItems(DEFAULT_BOOKING, emptyBookingSlot)
  const customLinks = useListItems([], emptyCustomLink)

  const seed = (data) => {
    setDisplayName(data.display_name || '')
    setPronouns(data.pronouns || '')
    setOneLiner(data.one_liner || '')
    setSelectedRole(data.role || '')
    setBio(data.bio || '')
    setAvatarUrl(data.avatar_url || '')
    setSkills(data.skills || [])
    setSocialLinks(data.social_links || {})
    if (data.work_items?.length) workItems.setItems(data.work_items)
    if (data.portfolio_items?.length) portfolioItems.setItems(data.portfolio_items)
    if (data.booking_slots?.length) bookingSlots.setItems(data.booking_slots)
    customLinks.setItems(data.custom_links || [])
  }

  useEffect(() => {
    if (layoutProfile) {
      setProfile(layoutProfile)
      seed(layoutProfile)
      setLoading(false)
      return
    }
    const loadProfile = async () => {
      if (!user) return
      const { data, error } = await fetchProfile(user.id)
      if (error) {
        console.error('Error fetching profile:', error)
        setLoading(false)
        return
      }
      setProfile(data)
      seed(data)
      setLoading(false)
    }
    loadProfile()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, layoutProfile])

  const handleRestartOnboarding = async () => {
    if (!user) return
    const ok = window.confirm(
      "Restart onboarding?\n\nYour saved profile data stays in place, but you'll be walked through the setup flow again."
    )
    if (!ok) return

    setRestartingOnboarding(true)
    try {
      await supabase
        .from('profiles')
        .update({ onboarding_completed: false })
        .eq('id', user.id)
      await supabase
        .from('onboarding_progress')
        .update({ completed: false, current_step: 1 })
        .eq('user_id', user.id)
      navigate('/onboarding', { replace: true })
    } catch (err) {
      console.error('Error restarting onboarding:', err)
      setMessage('Could not restart onboarding. Try again.')
      setRestartingOnboarding(false)
    }
  }

  const handleSave = async () => {
    setSaving(true)
    setMessage('')
    try {
      const payload = {
        display_name: displayName,
        pronouns,
        one_liner: oneLiner,
        role: selectedRole,
        bio,
        avatar_url: avatarUrl,
        skills,
        social_links: socialLinks,
        custom_links: customLinks.items.filter((l) => l.name && l.url),
        work_items: workItems.items.filter((w) => w.title.trim() !== ''),
        portfolio_items: portfolioItems.items.filter((p) => p.title.trim() !== '' || p.image.trim() !== ''),
        booking_slots: bookingSlots.items.filter((b) => b.day.trim() !== '' && b.time.trim() !== ''),
      }

      const { error } = await updateProfile(user.id, payload)
      if (error) throw error

      const { data: updated } = await fetchProfile(user.id)
      if (updated) {
        await ingestProfileToChatbot(user.id, updated)
        if (outletContext.setProfile) outletContext.setProfile(updated)
      }

      setMessage('Profile saved successfully!')
    } catch (err) {
      console.error('Error saving profile:', err)
      setMessage('Error saving profile. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <span
          className="inline-block w-7 h-7 rounded-full animate-spin"
          style={{ border: `2px solid ${C.accent}33`, borderTopColor: C.accent }}
        />
      </div>
    )
  }

  const isError = message.toLowerCase().includes('error') || message.toLowerCase().includes('could not')

  return (
    <div style={{ fontFamily: SANS, color: C.ink }}>
      <div className="dashboard-page">
        {/* Header: bulged 3D card */}
        <header
          className="rounded-3xl px-7 py-7 mb-8 relative overflow-hidden"
          style={{
            background: C.surface,
            border: `1px solid ${C.hairline}`,
            boxShadow:
              'inset 0 1px 0 rgba(255,255,255,0.9), 0 1px 0 rgba(31,18,8,0.04), 0 22px 44px -22px rgba(31,18,8,0.18), 0 8px 18px -12px rgba(0,119,182,0.10)',
          }}
        >
          <div
            aria-hidden
            className="absolute pointer-events-none"
            style={{
              top: -80, right: -60, width: 280, height: 160, filter: 'blur(80px)',
              background: `radial-gradient(circle at center, ${C.accent}18, transparent 70%)`,
            }}
          />
          <div className="relative flex items-start justify-between gap-6 flex-col lg:flex-row lg:items-end">
            {/* Left: heading */}
            <div className="min-w-0">
              <p
                style={{
                  color: C.accent, fontSize: 12, fontWeight: 700,
                  letterSpacing: '0.22em', textTransform: 'uppercase',
                  marginBottom: 10,
                }}
              >
                Settings
              </p>
              <h1
                style={{
                  fontFamily: SERIF, fontWeight: 400, color: C.ink,
                  fontSize: 'clamp(30px, 3.6vw, 44px)',
                  lineHeight: 1.05, letterSpacing: '-0.02em',
                }}
              >
                Edit your <span style={{ fontStyle: 'italic', color: C.accent }}>profile</span>.
              </h1>
              <p className="mt-2" style={{ color: C.sub, fontSize: 15, lineHeight: 1.55, maxWidth: 580 }}>
                This is what your AI uses to qualify leads and what visitors see on your public page.
              </p>
            </div>

            {/* Right: clean action group */}
            <div className="flex items-center gap-2 shrink-0 flex-wrap">
              {profile?.username && (
                <GhostButton to={`/${profile.username}`} target="_blank" icon={ExternalLink}>
                  Live page
                </GhostButton>
              )}
              <GhostButton to="/templates" icon={Palette}>
                Change template
              </GhostButton>
              <GhostButton
                onClick={handleRestartOnboarding}
                disabled={restartingOnboarding}
                icon={RotateCcw}
              >
                {restartingOnboarding ? 'Restarting…' : 'Run setup again'}
              </GhostButton>
            </div>
          </div>
        </header>

        {/* Floating toast: out of header so it doesn't crowd the actions */}
        {message && (
          <div
            className="fixed top-6 right-6 z-50 inline-flex items-center gap-2 rounded-xl px-4 py-2.5"
            style={{
              background: isError ? C.dangerSoft : C.goodSoft,
              color:      isError ? C.danger     : C.good,
              border:     `1px solid ${isError ? `${C.danger}33` : `${C.good}33`}`,
              fontSize: 13, fontWeight: 600,
              boxShadow: '0 12px 28px -10px rgba(31,18,8,0.20), 0 2px 6px -2px rgba(31,18,8,0.10)',
            }}
            role={isError ? 'alert' : 'status'}
          >
            {isError
              ? <AlertCircle size={14} strokeWidth={2.2} />
              : <CheckCircle2 size={14} strokeWidth={2.2} />}
            {message}
            <button
              onClick={() => setMessage('')}
              className="ml-1 -mr-1 opacity-60 hover:opacity-100 transition-opacity"
              aria-label="Dismiss"
              style={{ color: 'inherit' }}
            >
              ✕
            </button>
          </div>
        )}

        {/* Existing section components (their internal styling is preserved) */}
        <BasicInfoSection
          displayName={displayName} setDisplayName={setDisplayName}
          pronouns={pronouns} setPronouns={setPronouns}
          oneLiner={oneLiner} setOneLiner={setOneLiner}
          selectedRole={selectedRole} setSelectedRole={setSelectedRole}
          bio={bio} setBio={setBio}
          avatarUrl={avatarUrl} setAvatarUrl={setAvatarUrl}
        />

        <SkillsSection skills={skills} setSkills={setSkills} />

        <WorkSection
          items={workItems.items}
          add={workItems.add}
          update={workItems.update}
          remove={workItems.remove}
        />

        <PortfolioSection
          items={portfolioItems.items}
          add={portfolioItems.add}
          update={portfolioItems.update}
          remove={portfolioItems.remove}
        />

        <BookingSection
          items={bookingSlots.items}
          add={bookingSlots.add}
          update={bookingSlots.update}
          remove={bookingSlots.remove}
        />

        <LinksSection
          items={customLinks.items}
          add={customLinks.add}
          update={customLinks.update}
          remove={customLinks.remove}
        />

        <SocialLinksSection socialLinks={socialLinks} setSocialLinks={setSocialLinks} />

        <QualificationSection
          userId={user?.id}
          displayName={displayName}
          role={selectedRole}
          getProfileData={() => ({
            id: user?.id,
            display_name: displayName,
            pronouns,
            one_liner: oneLiner,
            role: selectedRole,
            bio,
            avatar_url: avatarUrl,
            skills,
            social_links: socialLinks,
            custom_links: customLinks.items.filter((l) => l.name && l.url),
            work_items: workItems.items,
            portfolio_items: portfolioItems.items,
            booking_slots: bookingSlots.items,
          })}
        />

        {/* Save */}
        <div className="flex justify-end pt-2">
          <button
            onClick={handleSave}
            disabled={saving}
            className="rounded-xl px-8 py-3 transition-all"
            style={{
              background: `linear-gradient(135deg, ${C.accent} 0%, ${C.accentHi} 100%)`,
              color: '#FFFFFF', fontSize: 14, fontWeight: 600,
              border: `1px solid ${C.accentHi}`,
              boxShadow: `0 12px 28px -10px ${C.accent}99`,
              opacity: saving ? 0.7 : 1,
              cursor: saving ? 'wait' : 'pointer',
            }}
            onMouseOver={(e) => {
              if (saving) return
              e.currentTarget.style.transform = 'translateY(-1px)'
              e.currentTarget.style.boxShadow = `0 16px 36px -10px ${C.accent}cc`
            }}
            onMouseOut={(e) => {
              e.currentTarget.style.transform = 'translateY(0)'
              e.currentTarget.style.boxShadow = `0 12px 28px -10px ${C.accent}99`
            }}
          >
            {saving ? 'Saving…' : 'Save profile'}
          </button>
        </div>
      </div>
    </div>
  )
}
