/**
 * VoiceSandbox: cinematic voice-led onboarding screen.
 *
 * Visual model: full-bleed dreamy cityscape, cool-blue gradient wash, centered
 * Playfair greeting, glowing orb with a live waveform inside that's driven by
 * the AI's actual output audio frequencies, and a status line ("Listening…",
 * "Speaking…") that fades through state changes.
 *
 * Functional bits preserved from v1:
 *  - Client-tool dispatch (set_field, set_qualification, prompt_resume_upload,
 *    finalize_onboarding).
 *  - Resume drop reveal when the agent asks; merges parsed profile into state
 *    and returns a JSON summary to the agent.
 *  - Always lands on /onboarding/confirm at the end.
 *  - Fallback links to /onboarding/magic-input and /onboarding/step-1.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import {
  AlertCircle, FileText, MessageSquare, Mic, PhoneOff, Upload, X,
} from 'lucide-react'
import {
  ConversationProvider,
  useConversationControls,
  useConversationStatus,
  useConversationMode,
} from '@elevenlabs/react'

import { extractOnboardingProfileFromFile } from '../../lib/onboardingApi'
import { FONT_SANS as SANS, FONT_SERIF as SERIF } from '../../lib/typography'

const AGENT_ID = import.meta.env.VITE_ELEVENLABS_AGENT_ID


const ROLE_VALUES = [
  'Consultant', 'Creator', 'Coach', 'Freelancer',
  'Founder', 'Designer', 'Developer', 'Other',
]

const normalizeRole = (v) => {
  if (!v) return ''
  const found = ROLE_VALUES.find((r) => r.toLowerCase() === v.trim().toLowerCase())
  return found || ''
}
const parseSkills = (v) => {
  if (Array.isArray(v)) return v
  if (!v) return []
  return v.split(/[,;]/).map((s) => s.trim()).filter(Boolean)
}

const USE_CASE_KEYS = [
  'freelance_projects', 'coaching_courses', 'paid_mentorship',
  'portfolio', 'networking', 'inbound_filter',
]

const emptyCollected = () => ({
  display_name: '', pronouns: '', one_liner: '', role: '', bio: '',
  skills: [], target_audience: '', use_case: '',
  work_items: [], portfolio_items: [], custom_links: [],
  social_links: {}, suggested_username: '',
  qualification: {
    min_budget: 0,
    max_timeline_weeks: 0,
    session_length_minutes: 0,
    expertise_areas: '',
    deal_breaker: '',
  },
  // Role-specific deep-dive Q&A from Phase 3.5 of the voice flow.
  // Each entry is { question, answer } in the operator's own words.
  operator_qa: [],
})


// ── Outer page ──────────────────────────────────────────────────────────
export default function VoiceSandbox() {
  const navigate = useNavigate()

  const [showResumeDrop, setShowResumeDrop] = useState(false)
  const resumeResolveRef = useRef(null)
  const collectedRef = useRef(emptyCollected())

  const [transcript, setTranscript] = useState([])
  const [showTranscript, setShowTranscript] = useState(false)
  const [error, setError] = useState('')
  const [extractingResume, setExtractingResume] = useState(false)
  const [endedSummary, setEndedSummary] = useState('')
  const [pendingNav, setPendingNav] = useState(null)

  const [, bumpTick] = useState(0)
  const bump = () => bumpTick((n) => n + 1)

  const setField = useCallback((key, value) => {
    const c = collectedRef.current
    if (key === 'skills') {
      c.skills = parseSkills(value)
    } else if (key === 'role') {
      c.role = normalizeRole(value) || c.role
    } else if (key === 'use_case') {
      const v = String(value || '').trim().toLowerCase()
      if (USE_CASE_KEYS.includes(v)) c.use_case = v
    } else {
      c[key] = value
    }
    bump()
  }, [])

  const mergeResumeProfile = useCallback((p) => {
    const c = collectedRef.current
    if (p.display_name && !c.display_name) c.display_name = p.display_name
    if (p.one_liner    && !c.one_liner)    c.one_liner = p.one_liner
    if (p.role         && !c.role)         c.role = normalizeRole(p.role) || c.role
    if (p.bio          && !c.bio)          c.bio = p.bio
    if (p.skills?.length && !c.skills.length) c.skills = p.skills
    if (p.work_items?.length)      c.work_items = p.work_items
    if (p.portfolio_items?.length) c.portfolio_items = p.portfolio_items
    if (p.custom_links?.length)    c.custom_links = p.custom_links
    if (p.social_links)            c.social_links = { ...c.social_links, ...p.social_links }
    if (p.suggested_username && !c.suggested_username) c.suggested_username = p.suggested_username
    bump()
  }, [])

  const handleResumeFile = useCallback(async (file) => {
    if (!file) return
    setExtractingResume(true)
    setError('')
    try {
      const profile = await extractOnboardingProfileFromFile(file)
      mergeResumeProfile(profile)
      const payload = {
        ok: true,
        display_name: profile.display_name,
        role: profile.role,
        bio_excerpt: (profile.bio || '').slice(0, 200),
        top_skills: (profile.skills || []).slice(0, 5),
        work_items: (profile.work_items || []).map((w) => w.title).slice(0, 3),
        portfolio_items: (profile.portfolio_items || []).map((p) => p.title).slice(0, 3),
        socials_found: Object.fromEntries(
          Object.entries(profile.social_links || {}).filter(([, v]) => v)
        ),
      }
      const r = resumeResolveRef.current
      resumeResolveRef.current = null
      if (r) r(JSON.stringify(payload))
      setShowResumeDrop(false)
    } catch (err) {
      console.error('resume extract error', err)
      setError(err?.message || 'Couldn\'t parse that resume.')
      const r = resumeResolveRef.current
      resumeResolveRef.current = null
      if (r) r(JSON.stringify({ ok: false, error: String(err?.message || err) }))
    } finally {
      setExtractingResume(false)
    }
  }, [mergeResumeProfile])

  const handleResumeSkip = useCallback(() => {
    setShowResumeDrop(false)
    const r = resumeResolveRef.current
    resumeResolveRef.current = null
    if (r) r(JSON.stringify({ ok: false, error: 'User skipped resume upload' }))
  }, [])

  // ── Client tools ──────────────────────────────────────────────────
  const clientTools = useMemo(() => ({
    set_field: ({ key, value }) => { setField(key, value); return 'ok' },
    set_qualification: ({
      min_budget,
      max_timeline_weeks,
      session_length_minutes,
      expertise_areas,
      deal_breaker,
    }) => {
      collectedRef.current.qualification = {
        min_budget: Number(min_budget) || 0,
        max_timeline_weeks: Number(max_timeline_weeks) || 0,
        session_length_minutes: Number(session_length_minutes) || 0,
        expertise_areas: String(expertise_areas || '').trim(),
        deal_breaker: String(deal_breaker || '').trim(),
      }
      bump()
      return 'ok'
    },
    record_operator_qa: ({ question, answer }) => {
      const q = String(question || '').trim()
      const a = String(answer || '').trim()
      if (!q || !a) return 'ok'
      const list = collectedRef.current.operator_qa || []
      // Replace if the same question came back (e.g. user clarified
      // their answer); otherwise append. Cap at 6 so the persona
      // prompt doesn't bloat if the agent gets chatty.
      const idx = list.findIndex((row) => row.question === q)
      if (idx >= 0) list[idx] = { question: q, answer: a }
      else if (list.length < 6) list.push({ question: q, answer: a })
      collectedRef.current.operator_qa = list
      bump()
      return 'ok'
    },
    prompt_resume_upload: () => {
      setShowResumeDrop(true)
      return new Promise((resolve) => { resumeResolveRef.current = resolve })
    },
    finalize_onboarding: ({ summary }) => {
      setEndedSummary(summary || '')
      const c = collectedRef.current
      setPendingNav({
        profile: {
          display_name: c.display_name,
          pronouns: c.pronouns,
          one_liner: c.one_liner,
          role: c.role || 'Other',
          bio: c.bio,
          skills: c.skills,
          work_items: c.work_items,
          portfolio_items: c.portfolio_items,
          custom_links: c.custom_links,
          social_links: c.social_links,
          suggested_username: c.suggested_username,
          qualification: c.qualification,
          target_audience: c.target_audience,
          use_case: c.use_case,
          operator_qa: c.operator_qa || [],
        },
      })
      return 'ok'
    },
  }), [setField]) // eslint-disable-line react-hooks/exhaustive-deps

  const providerOptions = useMemo(() => ({
    clientTools,
    onConnect: () => setError(''),
    onError:   (err) => setError(typeof err === 'string' ? err : err?.message || 'Voice error'),
    onMessage: ({ message, source }) => {
      if (!message) return
      setTranscript((prev) => [...prev, { role: source === 'user' ? 'user' : 'agent', text: message }])
    },
  }), [clientTools])

  const collected = collectedRef.current

  return (
    <div className="fixed inset-0 overflow-hidden" style={{ fontFamily: SANS, color: '#0F172A' }}>
      {/* Light "live" aurora-style background: three floating blue blobs over a soft base */}
      <div
        aria-hidden
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(135deg, rgba(91,212,255,0.18) 0%, #FFFFFF 45%, #E8F4FA 100%)',
        }}
      />
      <div
        aria-hidden
        className="absolute pointer-events-none"
        style={{
          top: '-15%', left: '-10%', width: '70vw', height: '70vw',
          background: 'radial-gradient(circle at center, rgba(91,212,255,0.55) 0%, rgba(91,212,255,0) 65%)',
          filter: 'blur(60px)',
          animation: 'auroraDriftA 22s ease-in-out infinite',
        }}
      />
      <div
        aria-hidden
        className="absolute pointer-events-none"
        style={{
          bottom: '-20%', right: '-15%', width: '80vw', height: '80vw',
          background: 'radial-gradient(circle at center, rgba(61,123,255,0.45) 0%, rgba(61,123,255,0) 65%)',
          filter: 'blur(60px)',
          animation: 'auroraDriftB 28s ease-in-out infinite',
        }}
      />
      <div
        aria-hidden
        className="absolute pointer-events-none"
        style={{
          top: '20%', right: '15%', width: '55vw', height: '55vw',
          background: 'radial-gradient(circle at center, rgba(168,210,255,0.50) 0%, rgba(168,210,255,0) 65%)',
          filter: 'blur(50px)',
          animation: 'auroraDriftC 18s ease-in-out infinite',
        }}
      />
      {/* Very faint global wash for legibility under the orb */}
      <div
        aria-hidden
        className="absolute inset-0"
        style={{
          background: 'radial-gradient(ellipse 60% 50% at 50% 50%, rgba(255,255,255,0.40) 0%, transparent 70%)',
        }}
      />

      <ConversationProvider {...providerOptions}>
        <VoiceBody
          showResumeDrop={showResumeDrop}
          extractingResume={extractingResume}
          onResumeFile={handleResumeFile}
          onResumeSkip={handleResumeSkip}
          transcript={transcript}
          showTranscript={showTranscript}
          setShowTranscript={setShowTranscript}
          collected={collected}
          error={error}
          setError={setError}
          endedSummary={endedSummary}
          pendingNav={pendingNav}
          onNavigateToConfirm={(state) => navigate('/onboarding/confirm', { state })}
        />
      </ConversationProvider>
    </div>
  )
}


// ── Inner body (inside ConversationProvider) ────────────────────────────
function VoiceBody({
  showResumeDrop, extractingResume, onResumeFile, onResumeSkip,
  transcript, showTranscript, setShowTranscript,
  collected, error, setError, endedSummary,
  pendingNav, onNavigateToConfirm,
}) {
  const controls = useConversationControls()
  const { startSession, endSession, getOutputByteFrequencyData } = controls
  const { status } = useConversationStatus()
  const { isSpeaking } = useConversationMode()

  const connected  = status === 'connected'
  const connecting = status === 'connecting'

  const start = useCallback(async () => {
    setError('')
    if (!AGENT_ID) {
      setError("Voice agent isn't configured yet. Set VITE_ELEVENLABS_AGENT_ID and refresh.")
      return
    }
    try {
      await navigator.mediaDevices.getUserMedia({ audio: true })
      startSession({ agentId: AGENT_ID, connectionType: 'websocket' })
    } catch (err) {
      console.error('start session error', err)
      setError(err?.message || 'Could not start voice. Check microphone permission.')
    }
  }, [startSession, setError])

  useEffect(() => {
    if (!pendingNav) return
    try { endSession() } catch { /* noop */ }
    const t = setTimeout(() => onNavigateToConfirm(pendingNav), 350)
    return () => clearTimeout(t)
  }, [pendingNav, endSession, onNavigateToConfirm])

  useEffect(() => () => { try { endSession() } catch { /* noop */ } }, [endSession])

  const statusText =
    connecting                ? 'Connecting…'
    : !connected              ? 'Tap the orb to begin'
    : isSpeaking              ? 'Speaking…'
    : 'Listening'

  const capturedCount =
    (collected.display_name ? 1 : 0) +
    (collected.role         ? 1 : 0) +
    (collected.one_liner    ? 1 : 0) +
    (collected.skills.length > 0 ? 1 : 0) +
    (collected.work_items.length > 0 ? 1 : 0)

  return (
    <div className="absolute inset-0 z-10 flex flex-col items-center justify-center px-6">
      {/* Greeting */}
      <div className="text-center max-w-2xl">
        <h1
          className="select-none"
          style={{
            fontFamily: SERIF,
            fontWeight: 500,
            fontSize: 'clamp(28px, 4vw, 44px)',
            lineHeight: 1.15,
            letterSpacing: '-0.018em',
            color: '#0F172A',
            textShadow: '0 1px 0 rgba(255,255,255,0.45), 0 2px 12px rgba(15,23,42,0.18)',
          }}
        >
          Hi there! I'm your <span style={{ fontStyle: 'italic', color: '#3D7BFF' }}>ReachMeNow</span> AI agent.
        </h1>
        <p
          className="mt-3 mx-auto select-none"
          style={{
            color: '#0F172A',
            fontSize: 14,
            lineHeight: 1.55,
            maxWidth: 460,
            opacity: 0.85,
          }}
        >
          I'll help you set up your AI persona. Let's chat for a minute about who you are and who you want to reach.
        </p>
      </div>

      {/* Orb */}
      <div className="mt-10">
        <VoiceOrb
          connected={connected}
          speaking={isSpeaking}
          getFrequencyData={getOutputByteFrequencyData}
          onClick={connected ? endSession : start}
        />
      </div>

      {/* Status */}
      <div className="mt-8 inline-flex items-center gap-2 select-none">
        {connected && !isSpeaking && (
          <span
            aria-hidden
            className="inline-block w-2 h-2 rounded-full"
            style={{
              background: '#3D7BFF',
              boxShadow: '0 0 12px rgba(61,123,255,0.7), inset 0 1px 0 rgba(255,255,255,0.4)',
              animation: 'orbPulseDot 1.6s ease-in-out infinite',
            }}
          />
        )}
        <p
          key={statusText}
          style={{
            color: '#0F172A',
            fontSize: 14, fontWeight: 600, letterSpacing: '0.04em',
            animation: 'orbFadeIn 320ms ease-out',
          }}
        >
          {statusText}{connected && !isSpeaking ? <DotsEllipsis /> : isSpeaking ? <DotsEllipsis /> : ''}
        </p>
      </div>

      {/* End session pill */}
      {connected && (
        <button
          onClick={endSession}
          className="mt-5 inline-flex items-center gap-1.5 rounded-full px-4 py-2 transition-all"
          style={{
            background: '#FFFFFF',
            border: '1px solid rgba(61,123,255,0.30)',
            color: '#0F172A',
            fontSize: 12, fontWeight: 600,
            boxShadow:
              'inset 0 1px 0 rgba(255,255,255,0.9), ' +
              '0 1px 0 rgba(15,23,42,0.05), ' +
              '0 8px 18px -8px rgba(15,23,42,0.25)',
          }}
          onMouseOver={(e) => { e.currentTarget.style.transform = 'translateY(-1px)' }}
          onMouseOut={(e) => { e.currentTarget.style.transform = 'translateY(0)' }}
        >
          <PhoneOff className="w-3 h-3" strokeWidth={2.4} />
          End chat
        </button>
      )}

      {/* Floating "captured so far" chip */}
      {capturedCount > 0 && (
        <button
          onClick={() => setShowTranscript((v) => !v)}
          className="fixed top-6 right-6 inline-flex items-center gap-2 rounded-full px-4 py-2.5 transition-all"
          style={{
            background: '#FFFFFF',
            border: '1px solid rgba(61,123,255,0.30)',
            color: '#0F172A', fontSize: 12, fontWeight: 700,
            boxShadow:
              'inset 0 1px 0 rgba(255,255,255,0.9), ' +
              '0 1px 0 rgba(15,23,42,0.05), ' +
              '0 14px 32px -12px rgba(15,23,42,0.35), ' +
              '0 4px 10px -4px rgba(61,123,255,0.18)',
          }}
          onMouseOver={(e) => { e.currentTarget.style.transform = 'translateY(-2px)' }}
          onMouseOut={(e) => { e.currentTarget.style.transform = 'translateY(0)' }}
        >
          <span
            className="inline-block w-1.5 h-1.5 rounded-full"
            style={{ background: '#5BD4FF', boxShadow: '0 0 8px #5BD4FFcc' }}
          />
          {capturedCount} {capturedCount === 1 ? 'detail' : 'details'} captured
          <MessageSquare className="w-3 h-3" strokeWidth={2.2} />
        </button>
      )}

      {/* Transcript drawer */}
      {showTranscript && (
        <div
          className="fixed right-6 top-20 w-[340px] max-h-[60vh] overflow-y-auto rounded-2xl p-4"
          style={{
            background: '#FFFFFF',
            border: '1px solid rgba(61,123,255,0.18)',
            boxShadow:
              'inset 0 1px 0 rgba(255,255,255,0.95), ' +
              '0 1px 0 rgba(15,23,42,0.04), ' +
              '0 36px 80px -28px rgba(15,23,42,0.40), ' +
              '0 12px 28px -10px rgba(61,123,255,0.15)',
          }}
        >
          {/* Captured fields */}
          <div className="mb-3 pb-3" style={{ borderBottom: '1px solid rgba(15,23,42,0.10)' }}>
            <p style={{
              color: 'rgba(15,23,42,0.55)', fontSize: 11, fontWeight: 700,
              letterSpacing: '0.10em', textTransform: 'uppercase', marginBottom: 6,
            }}>
              Captured so far
            </p>
            <div className="space-y-1" style={{ color: '#0F172A', fontSize: 12, lineHeight: 1.55 }}>
              {collected.display_name && <p><strong>Name:</strong> {collected.display_name}</p>}
              {collected.role         && <p><strong>Role:</strong> {collected.role}</p>}
              {collected.one_liner    && <p><strong>One-liner:</strong> {collected.one_liner}</p>}
              {collected.skills.length > 0 && (
                <p><strong>Skills:</strong> {collected.skills.slice(0, 6).join(', ')}{collected.skills.length > 6 ? '…' : ''}</p>
              )}
              {collected.work_items.length > 0 && (
                <p><strong>Work items:</strong> {collected.work_items.length} added</p>
              )}
              {capturedCount === 0 && (
                <p style={{ color: 'rgba(15,23,42,0.55)' }}>Nothing yet. Keep chatting.</p>
              )}
            </div>
          </div>
          {/* Transcript */}
          <p style={{
            color: 'rgba(15,23,42,0.55)', fontSize: 11, fontWeight: 700,
            letterSpacing: '0.10em', textTransform: 'uppercase', marginBottom: 6,
          }}>
            Transcript
          </p>
          {transcript.length === 0 ? (
            <p style={{ color: 'rgba(15,23,42,0.55)', fontSize: 12 }}>
              Conversation will appear here once it starts.
            </p>
          ) : (
            <div className="space-y-2">
              {transcript.slice(-20).map((m, i) => (
                <div key={i} style={{ fontSize: 12, lineHeight: 1.55 }}>
                  <span style={{
                    color: m.role === 'user' ? '#3D7BFF' : 'rgba(15,23,42,0.65)',
                    fontWeight: 600, marginRight: 6,
                  }}>
                    {m.role === 'user' ? 'You' : 'Concierge'}:
                  </span>
                  <span style={{ color: '#0F172A' }}>{m.text}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Resume drop overlay (modal-ish) */}
      {showResumeDrop && (
        <ResumeDropOverlay
          busy={extractingResume}
          onPick={onResumeFile}
          onCancel={onResumeSkip}
        />
      )}

      {/* Error toast */}
      {error && (
        <div
          className="fixed bottom-24 left-1/2 -translate-x-1/2 inline-flex items-start gap-2 rounded-xl px-4 py-3 max-w-md"
          style={{
            background: 'rgba(255,240,240,0.92)',
            border: '1px solid rgba(220,38,38,0.30)',
            color: '#7F1D1D',
            fontSize: 13, lineHeight: 1.5,
            backdropFilter: 'blur(14px)',
            boxShadow: '0 10px 30px -10px rgba(127,29,29,0.20)',
          }}
        >
          <AlertCircle size={14} strokeWidth={2.2} className="shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {endedSummary && (
        <p
          className="fixed bottom-28 left-1/2 -translate-x-1/2 text-center max-w-md select-none"
          style={{
            color: 'rgba(15,23,42,0.75)', fontSize: 13, fontStyle: 'italic',
          }}
        >
          {endedSummary}
        </p>
      )}

      {/* Footer skip links */}
      <div
        className="absolute bottom-8 left-0 right-0 flex items-center justify-center gap-5 select-none"
        style={{ color: 'rgba(15,23,42,0.65)', fontSize: 12 }}
      >
        <Link
          to="/onboarding/magic-input"
          className="hover:opacity-100 transition-opacity"
          style={{ opacity: 0.90 }}
        >
          Upload resume / paste instead
        </Link>
        <span style={{ opacity: 0.40 }}>·</span>
        <Link
          to="/onboarding/step-1"
          className="hover:opacity-100 transition-opacity"
          style={{ opacity: 0.70 }}
        >
          Fully manual setup
        </Link>
      </div>

      {/* Global keyframes for fade, dot pulse, and aurora drift */}
      <style>{`
        @keyframes orbFadeIn {
          from { opacity: 0; transform: translateY(2px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes orbPulseDot {
          0%, 100% { transform: scale(1);   opacity: 1;   }
          50%      { transform: scale(1.6); opacity: 0.6; }
        }
        @keyframes orbBreathe {
          0%, 100% { transform: scale(1);    box-shadow: 0 0 80px 0 rgba(91,212,255,0.45), 0 0 0 1px rgba(255,255,255,0.32); }
          50%      { transform: scale(1.04); box-shadow: 0 0 120px 8px rgba(91,212,255,0.60), 0 0 0 1px rgba(255,255,255,0.45); }
        }
        @keyframes orbSpeak {
          0%, 100% { transform: scale(1.03); box-shadow: 0 0 140px 12px rgba(91,212,255,0.75), 0 0 0 1px rgba(255,255,255,0.55); }
          50%      { transform: scale(1.07); box-shadow: 0 0 180px 22px rgba(91,212,255,0.90), 0 0 0 1px rgba(255,255,255,0.70); }
        }
        @keyframes auroraDriftA {
          0%, 100% { transform: translate(0,    0)    scale(1);    }
          33%      { transform: translate(60px, -40px) scale(1.10); }
          66%      { transform: translate(-30px, 50px) scale(0.95); }
        }
        @keyframes auroraDriftB {
          0%, 100% { transform: translate(0,    0)    scale(1);    }
          50%      { transform: translate(-50px, -60px) scale(1.08); }
        }
        @keyframes auroraDriftC {
          0%, 100% { transform: translate(0,    0)    scale(1);    }
          40%      { transform: translate(40px, 35px) scale(0.92); }
          70%      { transform: translate(-25px, -30px) scale(1.05); }
        }
      `}</style>
    </div>
  )
}


// ── Voice orb with live waveform ─────────────────────────────────────────
function VoiceOrb({ connected, speaking, getFrequencyData, onClick }) {
  const animClass = speaking
    ? 'orbSpeakAnim'
    : connected
      ? 'orbBreatheAnim'
      : ''

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={connected ? 'End voice chat' : 'Start voice chat'}
      className="relative inline-flex items-center justify-center"
      style={{
        // Wider outer area so the waveform can extend past the orb when speaking.
        width: 460, height: 220,
        cursor: 'pointer', border: 'none', padding: 0,
        background: 'transparent',
      }}
    >
      {/* Soft glow halo behind orb */}
      <div
        aria-hidden
        className="absolute rounded-full"
        style={{
          width: 220, height: 220,
          left: '50%', top: '50%', transform: 'translate(-50%, -50%)',
          background:
            'radial-gradient(circle at center, rgba(91,212,255,0.45) 0%, rgba(61,123,255,0.20) 45%, transparent 72%)',
          filter: 'blur(32px)',
          animation: speaking
            ? 'orbSpeak 1.6s ease-in-out infinite'
            : connected
              ? 'orbBreathe 3.4s ease-in-out infinite'
              : 'orbBreathe 5.4s ease-in-out infinite',
        }}
      />

      {/* Inner orb: light, simple, glass-like */}
      <div
        className="relative rounded-full flex items-center justify-center"
        style={{
          width: 168, height: 168,
          background:
            // Soft white → light cyan → cobalt-tinted rim
            'radial-gradient(circle at 32% 28%, #FFFFFF 0%, rgba(91,212,255,0.18) 30%, rgba(91,212,255,0.40) 65%, #5BD4FF 100%)',
          border: '1px solid rgba(255,255,255,0.85)',
          boxShadow:
            // Inner top sheen
            'inset 0 2px 1px rgba(255,255,255,0.95), ' +
            // Soft inner bottom shadow (subtle dome cue)
            'inset 0 -10px 22px rgba(61,123,255,0.22), ' +
            // Floor shadow under the orb
            '0 28px 60px -18px rgba(61,123,255,0.40), ' +
            // Cyan contact glow
            '0 8px 22px -6px rgba(91,212,255,0.35)',
        }}
      >
        {/* Mic icon only when idle */}
        {!connected && (
          <Mic
            className="absolute"
            style={{
              color: 'rgba(15,23,42,0.65)',
              width: 28, height: 28, top: 22,
            }}
            strokeWidth={1.8}
          />
        )}
      </div>

      {/* Live waveform canvas: sits ABOVE the orb, wider than it,
          so when the user is speaking the wave radiates beyond the orb. */}
      <div
        className="absolute pointer-events-none"
        style={{
          left: '50%', top: '50%', transform: 'translate(-50%, -50%)',
          mixBlendMode: 'normal',
        }}
      >
        <Waveform
          connected={connected}
          speaking={speaking}
          getFrequencyData={getFrequencyData}
          width={420}
          height={100}
          orbRadius={84}
        />
      </div>
    </button>
  )
}


// ── Voice spike visualizer: real frequency bars across the orb ─────────
//
// Discrete vertical bars across the orb diameter, mirrored above and below
// a horizontal centerline. Each bar's height comes from a frequency bin of
// the AI's actual audio output (via getOutputByteFrequencyData), low-pass
// smoothed so motion feels fluid. Bar heights are clamped to the orb's
// circular bounds so taller bars only appear toward the center.
function Waveform({
  connected, speaking, getFrequencyData,
  width = 420, height = 100, orbRadius = 84,
}) {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const dpr = window.devicePixelRatio || 1

    canvas.width  = width  * dpr
    canvas.height = height * dpr
    canvas.style.width  = `${width}px`
    canvas.style.height = `${height}px`
    ctx.scale(dpr, dpr)

    const NUM_BARS = 33
    const cx       = width / 2
    const cy       = height / 2
    const reach    = orbRadius - 2
    const span     = reach * 2
    const barSpacing = span / (NUM_BARS - 1)
    const barWidth = 1.5

    let raf = null
    let t = 0
    const smoothed = new Array(NUM_BARS).fill(0)

    const draw = () => {
      // ── Pull frequency data and downsample to NUM_BARS ────────────────
      const rawBars = new Array(NUM_BARS).fill(0)
      let gotAudio = false
      if (connected && typeof getFrequencyData === 'function') {
        try {
          const data = getFrequencyData()
          if (data && data.length) {
            gotAudio = true
            // Take the lower 2/3 of the spectrum (that's where voice lives).
            const usable  = Math.max(NUM_BARS, Math.floor(data.length * 0.66))
            const binSize = usable / NUM_BARS
            for (let i = 0; i < NUM_BARS; i++) {
              const start = Math.floor(i * binSize)
              const end   = Math.floor((i + 1) * binSize)
              let sum = 0
              for (let j = start; j < end; j++) sum += data[j]
              rawBars[i] = (sum / Math.max(1, end - start)) / 255
            }
          }
        } catch { /* SDK may not be ready */ }
      }

      // Idle / listening fallback: gentle breathing so bars never go dead.
      if (!gotAudio) {
        const base = !connected ? 0.10 : 0.18
        const amp  = !connected ? 0.05 : 0.07
        for (let i = 0; i < NUM_BARS; i++) {
          // Center-weighted envelope so middle bars are slightly taller.
          const center = 1 - Math.abs((i - (NUM_BARS - 1) / 2) / ((NUM_BARS - 1) / 2))
          rawBars[i] = base * (0.45 + 0.55 * center) +
                       Math.sin(t * 0.06 + i * 0.55) * amp * (0.4 + 0.6 * center)
        }
      }

      // Low-pass smoothing per bar for fluid motion.
      const smoothing = speaking ? 0.32 : 0.20
      for (let i = 0; i < NUM_BARS; i++) {
        smoothed[i] += (rawBars[i] - smoothed[i]) * smoothing
      }

      ctx.clearRect(0, 0, width, height)

      ctx.lineCap = 'round'

      for (let i = 0; i < NUM_BARS; i++) {
        const x  = cx - reach + i * barSpacing
        const dx = x - cx
        // Clamp each bar to fit inside the orb's circle.
        const maxOffset = Math.sqrt(Math.max(0, orbRadius * orbRadius - dx * dx)) - 2
        if (maxOffset < 2) continue

        // Bar half-height. Keep spikes short even when speaking, so the
        // visualizer reads as a calm pulse rather than aggressive bursts.
        const h = Math.min(maxOffset * 0.32, smoothed[i] * maxOffset * 0.38)
        if (h < 1.0) continue

        const top    = cy - h
        const bottom = cy + h

        // Thin vertical gradient: cyan top / white middle / cobalt bottom.
        const grad = ctx.createLinearGradient(0, top, 0, bottom)
        grad.addColorStop(0,    '#5BD4FF')
        grad.addColorStop(0.5,  '#FFFFFF')
        grad.addColorStop(1,    '#3D7BFF')

        ctx.strokeStyle = grad
        ctx.lineWidth   = barWidth
        ctx.shadowColor = 'rgba(91,212,255,0.55)'
        ctx.shadowBlur  = speaking ? 6 : 3

        // Draw bar as a rounded-cap stroke: thin, clean spike.
        ctx.beginPath()
        ctx.moveTo(x, top)
        ctx.lineTo(x, bottom)
        ctx.stroke()
      }

      t += 1
      raf = requestAnimationFrame(draw)
    }
    draw()
    return () => { if (raf) cancelAnimationFrame(raf) }
  }, [connected, speaking, getFrequencyData, width, height, orbRadius])

  return <canvas ref={canvasRef} className="block" style={{ pointerEvents: 'none' }} />
}


// ── Dot ellipsis (status text suffix) ───────────────────────────────────
function DotsEllipsis() {
  return (
    <span aria-hidden style={{ marginLeft: 4 }}>
      <span style={{ display: 'inline-block', animation: 'orbPulseDot 1.4s ease-in-out infinite' }}>.</span>
      <span style={{ display: 'inline-block', animation: 'orbPulseDot 1.4s ease-in-out 0.2s infinite' }}>.</span>
      <span style={{ display: 'inline-block', animation: 'orbPulseDot 1.4s ease-in-out 0.4s infinite' }}>.</span>
    </span>
  )
}


// ── Resume drop overlay (revealed by prompt_resume_upload) ──────────────
function ResumeDropOverlay({ busy, onPick, onCancel }) {
  const inputRef = useRef(null)
  const [hover, setHover] = useState(false)

  return (
    <div
      className="fixed inset-0 z-20 flex items-center justify-center px-6"
      style={{ background: 'rgba(8,18,38,0.55)', backdropFilter: 'blur(6px)' }}
    >
      <div
        onDragOver={(e) => { e.preventDefault(); setHover(true) }}
        onDragLeave={() => setHover(false)}
        onDrop={(e) => {
          e.preventDefault(); setHover(false)
          const f = e.dataTransfer.files?.[0]
          if (f) onPick(f)
        }}
        className="rounded-3xl px-7 py-7 w-full max-w-md text-center"
        style={{
          background: 'rgba(255,255,255,0.10)',
          border: `2px dashed ${hover ? 'rgba(200,230,255,0.85)' : 'rgba(255,255,255,0.35)'}`,
          backdropFilter: 'blur(20px) saturate(160%)',
          WebkitBackdropFilter: 'blur(20px) saturate(160%)',
          boxShadow: '0 30px 80px -20px rgba(31,18,8,0.55)',
        }}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,.docx,.txt,.md"
          className="hidden"
          onChange={(e) => onPick(e.target.files?.[0])}
          disabled={busy}
        />
        <div
          className="w-12 h-12 rounded-2xl mx-auto mb-3 flex items-center justify-center"
          style={{
            background: 'rgba(255,255,255,0.20)',
            border: '1px solid rgba(255,255,255,0.35)',
            color: '#FFFFFF',
          }}
        >
          {busy ? (
            <span
              className="inline-block w-5 h-5 rounded-full animate-spin"
              style={{ border: '2px solid rgba(255,255,255,0.35)', borderTopColor: '#FFFFFF' }}
            />
          ) : (
            <Upload className="w-5 h-5" strokeWidth={1.8} />
          )}
        </div>
        <p
          style={{
            fontFamily: SERIF, fontWeight: 400, color: '#FFFFFF',
            fontSize: 'clamp(20px, 2.6vw, 26px)', lineHeight: 1.2,
            textShadow: '0 2px 18px rgba(31,18,8,0.55)',
          }}
        >
          {busy ? 'Reading your resume…' : 'Drop your resume here'}
        </p>
        <p className="mt-1.5" style={{ color: 'rgba(255,255,255,0.75)', fontSize: 13 }}>
          {busy ? 'This takes about 3 seconds.' : 'PDF, DOCX, or TXT, up to 8 MB'}
        </p>

        {!busy && (
          <div className="mt-5 flex items-center justify-center gap-3">
            <button
              onClick={() => inputRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-full px-5 py-2.5"
              style={{
                background: 'rgba(255,255,255,0.92)',
                color: '#0B2440',
                fontSize: 13, fontWeight: 600,
                boxShadow: '0 12px 28px -10px rgba(31,18,8,0.5)',
              }}
            >
              <FileText className="w-3.5 h-3.5" strokeWidth={2} />
              Choose file
            </button>
            <button
              onClick={onCancel}
              className="inline-flex items-center gap-1.5 rounded-full px-4 py-2"
              style={{
                background: 'transparent',
                border: '1px solid rgba(255,255,255,0.35)',
                color: 'rgba(255,255,255,0.85)',
                fontSize: 12, fontWeight: 500,
              }}
            >
              <X className="w-3 h-3" strokeWidth={2.4} />
              Skip
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
