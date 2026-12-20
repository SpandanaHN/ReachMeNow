import { useState, useEffect, useRef } from 'react'
import { Link, useNavigate } from 'react-router'
import {
  Sparkles, AlertCircle, FileText, Globe, Pencil, Upload, X,
} from 'lucide-react'

import OnboardingLayout, {
  OB_C, OB_SERIF, OB_RAISED_INPUT, OB_RAISED_INPUT_FOCUS,
} from './OnboardingLayout'
import {
  extractOnboardingProfile,
  extractOnboardingProfileFromFile,
  extractOnboardingProfileFromUrl,
} from '../../lib/onboardingApi'

const TABS = [
  { id: 'upload', label: 'Upload resume',   icon: Upload,   hint: 'Drop a PDF, DOCX, TXT, or MD. We extract everything in seconds.' },
  { id: 'url',    label: 'From a link',     icon: Globe,    hint: 'Your personal site, portfolio, or GitHub README work great. LinkedIn often blocks fetching. Use the Paste tab if it fails.' },
  { id: 'paste',  label: 'Paste text',      icon: Pencil,   hint: 'Paste your LinkedIn About, resume text, or a few sentences.' },
]

const SPINNER_PHASES = [
  'Reading what you do…',
  'Sketching your bio in your voice…',
  'Finding your skills…',
  'Picking the right template…',
  'Almost there…',
]

const ACCEPTED_FILE_EXTS = ['.pdf', '.docx', '.txt', '.md']

export default function MagicInput() {
  const navigate = useNavigate()
  const [tab, setTab] = useState('upload')

  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [phase, setPhase] = useState(0)

  useEffect(() => {
    if (!submitting) return
    setPhase(0)
    const i = setInterval(() => setPhase((p) => Math.min(p + 1, SPINNER_PHASES.length - 1)), 1400)
    return () => clearInterval(i)
  }, [submitting])

  const onProfileReady = (profile, sourceType) => {
    navigate('/onboarding/confirm', { state: { profile, sourceType } })
  }

  const handleError = (err) => {
    console.error('extract error:', err)
    setError(err?.message || 'Something went wrong. Try a different tab or use manual setup.')
    setSubmitting(false)
  }

  return (
    <OnboardingLayout currentStep={1} totalSteps={2}>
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
                  Let your AI know you <span style={{ fontStyle: 'italic', color: OB_C.accent }}>in 30 seconds</span>.
                </h1>
              </div>

              {/* Tab strip */}
              <div className="flex p-1 rounded-xl mb-4"
                style={{
                  background: OB_C.surfaceAlt,
                  border: `1px solid ${OB_C.hairline}`,
                }}
              >
                {TABS.map((t) => {
                  const Icon = t.icon
                  const isActive = tab === t.id
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => { setTab(t.id); setError('') }}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 transition-all"
                      style={{
                        background: isActive ? OB_C.surface : 'transparent',
                        color: isActive ? OB_C.ink : OB_C.sub,
                        fontSize: 12,
                        fontWeight: isActive ? 600 : 500,
                        boxShadow: isActive ? '0 1px 2px rgba(31,18,8,0.06)' : 'none',
                      }}
                    >
                      <Icon className="w-3.5 h-3.5" strokeWidth={2} />
                      <span className="hidden sm:inline">{t.label}</span>
                    </button>
                  )
                })}
              </div>

              <p className="mb-4" style={{ color: OB_C.subDim, fontSize: 12, lineHeight: 1.5 }}>
                {TABS.find((t) => t.id === tab).hint}
              </p>

              {/* Tab content */}
              <div className="flex-1 min-h-0 flex flex-col">
                {tab === 'upload' && (
                  <UploadPanel
                    submitting={submitting}
                    onStart={() => { setSubmitting(true); setError('') }}
                    onSuccess={(profile) => onProfileReady(profile, 'resume')}
                    onError={handleError}
                  />
                )}
                {tab === 'url' && (
                  <UrlPanel
                    submitting={submitting}
                    onStart={() => { setSubmitting(true); setError('') }}
                    onSuccess={(profile, isLinkedIn) =>
                      onProfileReady(profile, isLinkedIn ? 'linkedin' : 'description')
                    }
                    onError={handleError}
                  />
                )}
                {tab === 'paste' && (
                  <PastePanel
                    submitting={submitting}
                    onStart={() => { setSubmitting(true); setError('') }}
                    onSuccess={(profile) => onProfileReady(profile, 'description')}
                    onError={handleError}
                  />
                )}
              </div>

              {error && (
                <div
                  className="mt-3 rounded-xl px-4 py-3 inline-flex items-start gap-2"
                  style={{
                    background: OB_C.dangerSoft, color: OB_C.danger,
                    border: `1px solid ${OB_C.danger}33`,
                    fontSize: 13, lineHeight: 1.5,
                  }}
                >
                  <AlertCircle size={14} strokeWidth={2.2} className="shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {/* Live spinner phase text */}
              {submitting && (
                <p className="mt-3 text-center fl-card-reveal" style={{
                  color: OB_C.sub, fontSize: 13, fontStyle: 'italic',
                }}>
                  {SPINNER_PHASES[phase]}
                </p>
              )}

              {/* Bottom: manual escape */}
              <div className="mt-5 text-center">
                <Link
                  to="/onboarding/step-1"
                  className="transition-colors"
                  style={{ color: OB_C.sub, fontSize: 12, fontWeight: 500 }}
                  onMouseOver={(e) => (e.currentTarget.style.color = OB_C.ink)}
                  onMouseOut={(e) => (e.currentTarget.style.color = OB_C.sub)}
                >
                  Or set up manually →
                </Link>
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
              Let your AI know you <span style={{ fontStyle: 'italic', color: OB_C.accent }}>in 30 seconds</span>.
            </h1>
            <p className="mt-4" style={{ color: OB_C.sub, fontSize: 14, lineHeight: 1.55 }}>
              Drop a resume, paste a link, or type a couple of sentences. We extract your role,
              bio, skills, and recent work in seconds.
            </p>
            <div className="mt-6 space-y-2.5" style={{ color: OB_C.sub, fontSize: 14, lineHeight: 1.55 }}>
              <div className="inline-flex items-start gap-2">
                <Sparkles className="w-3.5 h-3.5 mt-1 shrink-0" strokeWidth={2} style={{ color: OB_C.accent }} />
                <span>Your AI persona is generated from your own words.</span>
              </div>
              <div className="inline-flex items-start gap-2">
                <Sparkles className="w-3.5 h-3.5 mt-1 shrink-0" strokeWidth={2} style={{ color: OB_C.accent }} />
                <span>You'll review everything before it goes live.</span>
              </div>
            </div>
          </>
        )
      }}
    </OnboardingLayout>
  )
}

// ────────────────────────────────────────────────────────────────────────
// Panel 1: file upload (drag-and-drop + click)
// ────────────────────────────────────────────────────────────────────────

function UploadPanel({ submitting, onStart, onSuccess, onError }) {
  const inputRef = useRef(null)
  const [hover, setHover] = useState(false)
  const [file, setFile] = useState(null)

  const accept = (chosen) => {
    if (!chosen) return
    const name = chosen.name.toLowerCase()
    if (!ACCEPTED_FILE_EXTS.some((ext) => name.endsWith(ext))) {
      onError(new Error(`Unsupported file. Use ${ACCEPTED_FILE_EXTS.join(', ')}.`))
      return
    }
    if (chosen.size > 8 * 1024 * 1024) {
      onError(new Error('File too large. Keep it under 8 MB.'))
      return
    }
    setFile(chosen)
  }

  const submit = async () => {
    if (!file || submitting) return
    onStart()
    try {
      const profile = await extractOnboardingProfileFromFile(file)
      onSuccess(profile)
    } catch (err) { onError(err) }
  }

  return (
    <div className="flex-1 flex flex-col">
      <div
        onDragOver={(e) => { e.preventDefault(); setHover(true) }}
        onDragLeave={() => setHover(false)}
        onDrop={(e) => {
          e.preventDefault(); setHover(false)
          const f = e.dataTransfer.files?.[0]
          if (f) accept(f)
        }}
        onClick={() => inputRef.current?.click()}
        className="flex-1 min-h-[220px] rounded-2xl flex flex-col items-center justify-center text-center px-6 py-10 cursor-pointer transition-all"
        style={{
          background: hover ? OB_C.accentSoft : OB_C.surface,
          border: `2px dashed ${hover ? OB_C.accent : OB_C.hairlineHi}`,
          color: OB_C.ink,
        }}
      >
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPTED_FILE_EXTS.join(',')}
          className="hidden"
          onChange={(e) => accept(e.target.files?.[0])}
          disabled={submitting}
        />
        {file ? (
          <>
            <div
              className="w-12 h-12 rounded-2xl flex items-center justify-center mb-3"
              style={{ background: OB_C.accentSoft, color: OB_C.accent }}
            >
              <FileText className="w-5 h-5" strokeWidth={1.8} />
            </div>
            <p style={{ color: OB_C.ink, fontSize: 14, fontWeight: 600 }}>{file.name}</p>
            <p className="mt-1" style={{ color: OB_C.subDim, fontSize: 12 }}>
              {(file.size / 1024).toFixed(0)} KB · ready to extract
            </p>
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); setFile(null) }}
              className="mt-3 inline-flex items-center gap-1 px-3 py-1 rounded-full transition-colors"
              style={{
                background: OB_C.surface,
                border: `1px solid ${OB_C.hairlineHi}`,
                color: OB_C.sub, fontSize: 12, fontWeight: 500,
              }}
            >
              <X className="w-3 h-3" strokeWidth={2.4} />
              Replace
            </button>
          </>
        ) : (
          <>
            <div
              className="w-12 h-12 rounded-2xl flex items-center justify-center mb-3"
              style={{ background: OB_C.accentSoft, color: OB_C.accent }}
            >
              <Upload className="w-5 h-5" strokeWidth={1.8} />
            </div>
            <p style={{ color: OB_C.ink, fontSize: 14, fontWeight: 600 }}>
              Drop your resume here
            </p>
            <p className="mt-1" style={{ color: OB_C.subDim, fontSize: 12 }}>
              Or click to choose. PDF, DOCX, TXT, MD · up to 8 MB
            </p>
          </>
        )}
      </div>

      <BuildButton disabled={!file || submitting} submitting={submitting} onClick={submit} />
    </div>
  )
}

// ────────────────────────────────────────────────────────────────────────
// Panel 2: URL fetch
// ────────────────────────────────────────────────────────────────────────

function UrlPanel({ submitting, onStart, onSuccess, onError }) {
  const [url, setUrl] = useState('')
  const [focused, setFocused] = useState(false)

  const trimmed = url.trim()
  const looksLikeLinkedIn = /linkedin\.com/i.test(trimmed)
  const canSubmit = trimmed.length > 4 && !submitting

  const submit = async (e) => {
    e?.preventDefault?.()
    if (!canSubmit) return
    onStart()
    try {
      const profile = await extractOnboardingProfileFromUrl(trimmed)
      onSuccess(profile, looksLikeLinkedIn)
    } catch (err) { onError(err) }
  }

  return (
    <form onSubmit={submit} className="flex-1 flex flex-col">
      <div
        className="rounded-2xl px-5 py-4 transition-all"
        style={{
          background: OB_C.surface,
          border: `1px solid ${focused ? OB_C.accent : OB_C.hairline}`,
          boxShadow: focused ? OB_RAISED_INPUT_FOCUS : OB_RAISED_INPUT,
        }}
      >
        <div className="flex items-center gap-3">
          <Globe className="w-4 h-4 shrink-0" strokeWidth={2} style={{ color: focused ? OB_C.accent : OB_C.subDim }} />
          <input
            type="text"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            placeholder="https://yoursite.com  or  github.com/you  or  linkedin.com/in/you"
            className="flex-1 bg-transparent outline-none"
            style={{ color: OB_C.ink, fontSize: 14 }}
            disabled={submitting}
          />
        </div>
      </div>

      {looksLikeLinkedIn && (
        <div
          className="mt-3 rounded-xl px-4 py-3 inline-flex items-start gap-2"
          style={{
            background: OB_C.accentSoft, color: OB_C.accentHi,
            border: `1px solid ${OB_C.accent}33`, fontSize: 12, lineHeight: 1.5,
          }}
        >
          <AlertCircle size={14} strokeWidth={2.2} className="shrink-0 mt-0.5" />
          <span>
            <strong>Heads up:</strong> LinkedIn often blocks automated fetching. If it fails, switch
            to the <em>Paste text</em> tab and paste your About section. Same result, more reliable.
          </span>
        </div>
      )}

      <div className="flex-1" />

      <BuildButton disabled={!canSubmit} submitting={submitting} onClick={submit} />
    </form>
  )
}

// ────────────────────────────────────────────────────────────────────────
// Panel 3: paste text (original)
// ────────────────────────────────────────────────────────────────────────

function PastePanel({ submitting, onStart, onSuccess, onError }) {
  const [text, setText] = useState('')
  const [focused, setFocused] = useState(false)
  const canSubmit = text.trim().length >= 20 && !submitting

  const submit = async (e) => {
    e?.preventDefault?.()
    if (!canSubmit) return
    onStart()
    try {
      const profile = await extractOnboardingProfile({ source: text, sourceType: 'description' })
      onSuccess(profile)
    } catch (err) { onError(err) }
  }

  return (
    <form onSubmit={submit} className="flex-1 flex flex-col">
      <div
        className="flex-1 min-h-0 rounded-2xl transition-all relative"
        style={{
          background: OB_C.surface,
          border: `1px solid ${focused ? OB_C.accent : OB_C.hairline}`,
          boxShadow: focused ? OB_RAISED_INPUT_FOCUS : OB_RAISED_INPUT,
        }}
      >
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder="Paste your LinkedIn About section, resume text, or a few sentences about what you do…"
          rows={10}
          className="w-full h-full min-h-[260px] rounded-2xl bg-transparent px-5 py-4 outline-none resize-none"
          style={{ color: OB_C.ink, fontSize: 14, lineHeight: 1.6 }}
          disabled={submitting}
        />
        {text && !submitting && (
          <span className="absolute bottom-3 right-4"
            style={{
              color: text.trim().length >= 20 ? OB_C.good : OB_C.subDim,
              fontSize: 12, fontWeight: 600,
            }}
          >
            {text.trim().length} chars
          </span>
        )}
      </div>

      <BuildButton disabled={!canSubmit} submitting={submitting} onClick={submit} />
    </form>
  )
}

// ────────────────────────────────────────────────────────────────────────
// Shared submit button
// ────────────────────────────────────────────────────────────────────────

function BuildButton({ disabled, submitting, onClick }) {
  return (
    <button
      type="submit"
      onClick={onClick}
      disabled={disabled}
      className="mt-5 inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 transition-all self-end"
      style={{
        background: disabled
          ? '#F0EBE0'
          : `linear-gradient(180deg, ${OB_C.accent} 0%, ${OB_C.accentHi} 100%)`,
        color: disabled ? OB_C.subDim : '#FFFFFF',
        border: `1px solid ${disabled ? OB_C.hairlineHi : OB_C.accentHi}`,
        fontSize: 14, fontWeight: 600,
        boxShadow: disabled ? 'none' : `0 10px 22px -10px ${OB_C.accent}99`,
        cursor: disabled ? 'not-allowed' : 'pointer',
      }}
    >
      {submitting ? (
        <>
          <span
            className="inline-block w-3.5 h-3.5 rounded-full animate-spin"
            style={{ border: `2px solid rgba(255,255,255,0.4)`, borderTopColor: '#FFFFFF' }}
          />
          Building…
        </>
      ) : (
        <>
          <Sparkles className="w-4 h-4" strokeWidth={2} />
          Build my profile
        </>
      )}
    </button>
  )
}
