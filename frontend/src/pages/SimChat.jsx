/**
 * SimChat: a self-playing, recordable simulation of the ReachMeNow inbox
 * from the *operator's* side. Aayush watches his AI qualify a fresh inbound
 * lead in real time. Auto-loops so you can screen-record a clean take.
 *
 * Mounted at /sim/chat. No visible controls.
 *
 * Layout follows what real SaaS dashboards (Stripe, Linear, Front, Intercom)
 * actually look like: a thin icon sidebar, a conversation list, the active
 * conversation in the middle, and a lead-detail panel on the right that
 * progressively fills as the AI extracts criteria.
 */
import { useEffect, useRef, useState } from 'react'

import { FONT_SANS as SANS, FONT_MONO as MONO } from '../lib/typography'


// ── Palette ────────────────────────────────────────────────────────────────
// Warm pale palette inspired by the reference mock. The shell is a soft
// lavender-cream (#EFEDF2) so the simulation reads as a calm, light surface
// instead of a high-contrast dashboard. Visitor bubbles are a slightly
// darker tone of the same hue; operator (Aayush) bubbles are cobalt.
const C = {
  pageBg:     '#EFEDF2',   // around the chat — same tone as shell so the
                           // simulation blends into the page edge-to-edge
  shellBg:    '#EFEDF2',   // overall chat/page background (warm pale lavender)
  surface:    '#FFFFFF',   // white cards (header bar, lead panel sections)
  panel:      '#F3F1F6',   // very light panel bg for surrounding columns
  // sidebar palette retained for backward compat (sidebar is no longer
  // rendered — see grid below) — these keys are unused but kept to avoid
  // stale references in other code paths.
  sidebarBg:  '#0B1426',
  sidebarInk: '#8B97B0',
  sidebarHi:  '#E5EAF5',
  ink:        '#1F2937',   // warm dark gray for body text
  inkSoft:    '#374151',
  sub:        '#6B7280',
  subDim:     '#9CA3AF',
  hairline:   '#E4E0EA',   // very soft hairline (warm gray)
  hairline2:  '#D7D1DD',

  // Visitor bubble (left side, "incoming" from Sarah)
  bubbleGray: '#EDEAF1',   // pale lavender-gray for visitor bubbles
  bubbleGrayBorder: '#E0DAE6',

  // Operator (Aayush) bubble (right side, outgoing — cobalt)
  blue:       '#4F6BF1',
  blueDeep:   '#3949C4',
  blueSoft:   '#7B91F5',
  blueBg:     '#EEF0FC',

  green:      '#10B981',
  greenBg:    '#ECFDF5',
  amber:      '#F59E0B',
  amberBg:    '#FFFBEB',
  rose:       '#EF4444',
}


const ACTIVE_LEAD = {
  name:     'Sarah Chen',
  initials: 'SC',
  title:    'Co-founder · Stitch',
  industry: 'B2B SaaS',
  via:      'reachmenow.app/aayush',
  ip:       'San Francisco · 192.0.2.41',
  photo:    'https://plus.unsplash.com/premium_photo-1689568126014-06fea9d5d341?fm=jpg&q=60&w=400&auto=format&fit=crop',
}

// The AI persona's portrait. The chat-header avatar and the per-bubble AI
// badge both use this so the AI reads as a real, branded persona instead of
// a generic gradient mark.
const AI_PHOTO = 'https://plus.unsplash.com/premium_photo-1689977968861-9c91dbb16049?q=80&w=400&auto=format&fit=crop'


// ── Timeline ──────────────────────────────────────────────────────────────
// Each event mutates state at its `at` time (ms since simulation start). The
// run remounts ~5s after the last event for a clean continuous loop.
// Whole-window zoom positions. `s` is scale; (x, y) is the focal point in
// percent of the dashboard. Scales are kept moderate (max 1.22×) and the
// translate is clamped so the dashboard edges stay pinned to the viewport
// edges — no cropping AND no blank page background showing.
const CAM = {
  overview: { s: 1.00, x: 50, y: 50 },
  ai:       { s: 1.10, x: 42, y: 42 },
  input:    { s: 1.15, x: 42, y: 88 },
  panel:    { s: 1.15, x: 84, y: 50 },
  tags:     { s: 1.20, x: 84, y: 22 },
  score:    { s: 1.22, x: 84, y: 42 },
  props:    { s: 1.18, x: 84, y: 62 },
  cta:      { s: 1.20, x: 84, y: 90 },
}

// Compute a translate (in percent of dashboard) that moves the focal point
// toward viewport center, clamped so the dashboard never reveals blank page
// background on any side. Returns "{tx, ty}" in percent.
function clampedTranslate({ s, x, y }) {
  // Ideal translate to put focal point at center.
  const ideal = (axisCenter, s) => 50 - axisCenter * s
  // Clamp range so the dashboard's edges stay flush with the viewport's edges.
  // At scale s, the dashboard is s× bigger; max negative shift is (1 - s)*100.
  const clampRange = (s) => [Math.min(0, 100 * (1 - s)), 0]
  const [lo, hi] = clampRange(s)
  return {
    tx: Math.max(lo, Math.min(hi, ideal(x, s))),
    ty: Math.max(lo, Math.min(hi, ideal(y, s))),
  }
}

// Global speed multiplier applied to every timeline event, every typed-char
// delay, and the narration audio's playbackRate. Values below 1.0 make the
// whole simulation run faster while keeping the visual and audio in sync.
const SPEED = 1.0

// Timeline authored against the actual narration audio.
// Audio = public/sim-narration.mp3 (Bryan, 39.3s total). Word-level
// timestamps were extracted from the file via Whisper; each `at:` value
// below is the millisecond mark in the audio where the corresponding
// narration word starts, so the on-screen action lands on the spoken word.
//
// Reference (audio second → spoken word):
//   0.00 "This is your inbox while you sleep."
//   2.56 "A visitor lands on your link."
//   4.70 "Sarah, a first-time founder building B2B SaaS"
//   8.60 "your AI greets her"
//  13.24 "tags her intent"
//  14.70 "scores the fit"
//  16.02 "she's pre-seed"
//  17.36 "three founders"
//  19.32 "ICP and outbound"
//  20.66 "the signal sharpens"
//  22.80 "ninety-six"
//  24.06 "your calendar unlocks"
//  26.16 "three open slots"
//  27.76 "Tuesday"
//  29.88 "she picks one"
//  31.10 "the request lands with you"
//  32.80 "you decide if it makes the calendar"
//  34.96 "your time, gated by your AI"
//  37.58 "only the right ones get through"

const TIMELINE = [
  // [0.00] "This is your inbox while you sleep." — overview hold
  { at:     0, action: 'camera', zoom: CAM.overview },
  { at:  1900, action: 'camera', zoom: CAM.ai },

  // [2.56] "A visitor lands on your link." — AI types and greets Sarah.
  // 78 chars × 26ms ≈ 2030ms stream → AI greeting fully visible by ~5.13s.
  { at:  2300, action: 'typing-on',  who: 'ai' },
  { at:  3100, action: 'typing-off', who: 'ai' },
  { at:  3100, action: 'msg', who: 'ai',
    text: "Hey Sarah, thanks for stopping by Aayush's page. What brings you here today?", time: 'now' },

  // [4.70] "Sarah, a first-time founder building B2B SaaS" — her reply types
  // and lands right as the narrator finishes saying it.
  // 92 chars × 38ms ≈ 3500ms → done at ~8.2s.
  { at:  4700, action: 'camera',    zoom: CAM.input },
  { at:  4700, action: 'user-type', text: "Hi! I'm a first-time founder building a B2B SaaS and looking for mentorship on go-to-market." },
  { at:  8200, action: 'msg', who: 'user',
    text: "Hi! I'm a first-time founder building a B2B SaaS and looking for mentorship on go-to-market.", time: '10:10' },

  // [8.60] "your AI greets her" — pull back to chat so the greeting reads.
  { at:  8600, action: 'camera', zoom: CAM.ai },

  // [12.30] Sarah starts a follow-up (no AI question shown). It lands at
  // 14.7s right when the narrator says "Scores the fit", which also flips
  // the score on the right.
  // 64 chars × 38ms ≈ 2432ms → done at ~14.7s.
  { at: 12200, action: 'camera',    zoom: CAM.input },
  { at: 12300, action: 'user-type', text: "We just raised pre-seed, team of 3. Focused on ICP and outbound." },

  // [13.24] "tags her intent" — first tag appears on the lead panel while
  // Sarah is still typing in the chat below.
  { at: 13200, action: 'camera', zoom: CAM.tags },
  { at: 13300, action: 'tag',    label: 'GTM mentorship', tone: 'cobalt' },
  { at: 13500, action: 'prop',   key: 'ask', value: 'GTM mentorship' },

  // [14.70] "scores the fit" — score 52 reveal, Sarah's follow-up lands.
  { at: 14400, action: 'camera', zoom: CAM.score },
  { at: 14700, action: 'msg', who: 'user',
    text: "We just raised pre-seed, team of 3. Focused on ICP and outbound.", time: '10:12' },
  { at: 14800, action: 'score',  to: 52 },

  // [16.02] "she's pre-seed" — pan to props, Pre-seed tag + stage prop.
  { at: 15700, action: 'camera', zoom: CAM.props },
  { at: 16000, action: 'tag',    label: 'Pre-seed', tone: 'cobalt' },
  { at: 16100, action: 'prop',   key: 'stage', value: 'Pre-seed' },

  // [17.36] "three founders" — team prop fills.
  { at: 17300, action: 'prop',   key: 'team', value: '3 founders' },

  // [18.94] "focused on…" / [19.32] "ICP and outbound" — focus prop + B2B tag.
  { at: 18000, action: 'tag',    label: 'B2B SaaS', tone: 'cobalt' },
  { at: 19200, action: 'prop',   key: 'focus', value: 'ICP + outbound' },

  // [20.66] "the signal sharpens" — score climbs to 80.
  { at: 20400, action: 'camera', zoom: CAM.score },
  { at: 20700, action: 'score',  to: 80 },

  // [22.80] "96" — score jumps to 96, "Ready to book" tag + timeline prop.
  { at: 22300, action: 'tag',    label: 'Ready to book', tone: 'green' },
  { at: 22500, action: 'prop',   key: 'timeline', value: 'This week' },
  { at: 22800, action: 'score',  to: 96 },

  // [24.06] "your calendar unlocks" — CTA goes cobalt, unlock notice.
  { at: 23800, action: 'camera', zoom: CAM.cta },
  { at: 24100, action: 'unlock' },

  // [26.16] "three open slots" — pull back, AI shows the slot picker.
  // 63 chars × 26ms ≈ 1638ms → slots visible by ~27.6s.
  { at: 25300, action: 'camera',    zoom: CAM.overview },
  { at: 25400, action: 'typing-on', who: 'ai' },
  { at: 26000, action: 'typing-off',who: 'ai' },
  { at: 26000, action: 'msg', who: 'ai',
    text: "Here are his open 30-min slots this week. Pick whichever works:",
    time: '10:15',
    slots: [
      { dow: 'Tue', date: 'May 14', time: '2:00 PM' },
      { dow: 'Wed', date: 'May 15', time: '10:00 AM' },
      { dow: 'Thu', date: 'May 16', time: '3:30 PM' },
    ],
  },

  // [27.76] "Tuesday" / [28.80] "2pm" — hover Tuesday slot.
  { at: 27700, action: 'slot-hover', index: 0 },

  // [29.88] "she picks one" — slot pick animates.
  { at: 29800, action: 'slot-pick',  index: 0 },

  // [31.10] "the request lands with you" — AI ack msg 1.
  // 72 chars × 26ms ≈ 1872ms → done at ~32.97s.
  { at: 30400, action: 'typing-on',  who: 'ai' },
  { at: 31100, action: 'typing-off', who: 'ai' },
  { at: 31100, action: 'msg', who: 'ai',
    text: "Got it. Tuesday, May 14 at 2:00 PM. Sending your request to Aayush now.",
    time: '10:16',
  },

  // [32.80] "you decide if it makes the calendar" — AI ack msg 2.
  // 63 chars × 26ms ≈ 1638ms → done at ~34.84s.
  { at: 33000, action: 'typing-on',  who: 'ai' },
  { at: 33200, action: 'typing-off', who: 'ai' },
  { at: 33200, action: 'msg', who: 'ai',
    text: "I'll email you the moment he confirms, usually within 24 hours.",
    time: '10:16',
  },

  // [34.96] "your time, gated by your AI" — CTA flips green / confirm.
  { at: 34700, action: 'camera', zoom: CAM.cta },
  { at: 35100, action: 'confirm' },

  // [37.58] "only the right ones get through" — pull back to overview.
  { at: 37200, action: 'camera', zoom: CAM.overview },
]

// Audio is ~39.29s; give a brief tail so the outro line finishes before
// the run remounts to loop the next take.
const TOTAL_DURATION_MS = 40000


// ── Outer wrapper (loops by remounting the inner run) ─────────────────────

export default function SimChat() {
  const [runId, setRunId] = useState(0)
  // When embedded in an iframe (e.g. inside the landing page Showcase), skip
  // all the page chrome. The dashboard renders at its full 1200×760 native
  // size and a transform: scale() shrinks it uniformly to fit the iframe.
  // This preserves the original font sizes + density of the static thumbnail.
  const embedded = typeof window !== 'undefined' && window.self !== window.top

  if (embedded) {
    return (
      <ScaledStage>
        <SimulationRun
          key={runId}
          onComplete={() => setRunId((n) => n + 1)}
          compact
        />
      </ScaledStage>
    )
  }

  return (
    <div
      className="min-h-screen w-full flex items-center justify-center overflow-hidden relative"
      style={{
        background: C.pageBg,
        fontFamily: SANS, padding: 0,
      }}
    >
      <SimulationRun key={runId} onComplete={() => setRunId((n) => n + 1)} />
    </div>
  )
}


// ── Scaled stage (used in embedded / iframe mode) ─────────────────────────
//
// Renders the dashboard at its full 1200×760 native size and uses
// transform: scale() to shrink it to fit the iframe. ResizeObserver keeps
// the scale in sync if the iframe is resized. The result inside the iframe
// looks like the static thumbnail (same font sizes, density, proportions).

function ScaledStage({ children }) {
  const wrapRef = useRef(null)
  // Conservative initial guess so first paint is roughly correct; the
  // ResizeObserver below updates it as soon as the iframe is measured.
  const [scale, setScale] = useState(0.6)

  useEffect(() => {
    const el = wrapRef.current
    if (!el) return
    const measure = () => {
      const w = el.clientWidth
      const h = el.clientHeight
      if (w === 0 || h === 0) return
      setScale(Math.min(w / 1200, h / 760))
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  return (
    <div
      ref={wrapRef}
      className="w-full h-screen overflow-hidden flex items-center justify-center"
      style={{ background: C.pageBg, fontFamily: SANS }}
    >
      <div
        style={{
          width: 1200, height: 760, flexShrink: 0,
          transform: `scale(${scale})`,
          transformOrigin: 'center',
        }}
      >
        {children}
      </div>
    </div>
  )
}


function SimulationRun({ onComplete, compact = false }) {
  const [messages, setMessages]     = useState([])
  const [aiTyping, setAiTyping]     = useState(false)
  const [userInput, setUserInput]   = useState('')
  const [userTyping, setUserTyping] = useState(false)
  const [tags, setTags]             = useState([])
  const [props, setProps]           = useState({
    stage: null, team: null, ask: null, focus: null, channel: null, timeline: null,
  })
  // Score starts empty — no number, no progress on the ring. The first
  // `score` event in the timeline lights it up, so the qualification feels
  // like it's being computed live as the AI extracts criteria.
  const [score, setScore]           = useState(null)
  const [unlocked, setUnlocked]     = useState(false)
  // Slot picker (the booking climax)
  const [slotHover,  setSlotHover]  = useState(null)   // index | null
  const [slotPicked, setSlotPicked] = useState(null)   // index | null
  const [confirmed,  setConfirmed]  = useState(false)
  // Camera: scale + focal point. The dashboard wrapper applies translate +
  // scale; the translate is clamped so the dashboard edges always meet the
  // viewport edges (no blank background, no cropped content).
  const [camera, setCamera]         = useState(CAM.overview)

  const userCharTimers = useRef([])
  const aiStreamTimers = useRef([])
  const audioRef       = useRef(null)
  // No auto-scroll: the chat column uses justify-content: flex-end so the
  // latest message is always at the bottom and older messages stay still.

  // Run the timeline (and kick off the narration audio in lockstep)
  useEffect(() => {
    // Start narration from the top each loop. If the browser blocks autoplay
    // (no user gesture yet on standalone /sim/chat), the play() promise
    // rejects silently and the simulation keeps running without audio. When
    // embedded in the landing-page iframe, the user's play-button click
    // satisfies the gesture requirement and audio plays cleanly.
    const a = audioRef.current
    if (a) {
      try {
        a.currentTime = 0
        // Match audio playback to the visual SPEED so narration stays in
        // lockstep with the on-screen beats.
        a.playbackRate = 1 / SPEED
        const p = a.play()
        if (p && typeof p.catch === 'function') p.catch(() => {})
      } catch (_) {}
    }

    const timers = []
    TIMELINE.forEach((evt) => {
      const t = setTimeout(() => applyEvent(evt), evt.at * SPEED)
      timers.push(t)
    })
    const restartT = setTimeout(onComplete, TOTAL_DURATION_MS * SPEED)
    timers.push(restartT)
    return () => {
      timers.forEach(clearTimeout)
      userCharTimers.current.forEach(clearTimeout)
      userCharTimers.current = []
      aiStreamTimers.current.forEach(clearTimeout)
      aiStreamTimers.current = []
      if (a) {
        try { a.pause() } catch (_) {}
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function applyEvent(evt) {
    switch (evt.action) {
      case 'typing-on':
        if (evt.who === 'ai') setAiTyping(true)
        break
      case 'typing-off':
        if (evt.who === 'ai') setAiTyping(false)
        break
      case 'msg': {
        const isAi = evt.who === 'ai'
        const fullText = evt.text || ''
        // User messages show the full text immediately (they were just typed
        // into the input bar). AI messages stream character-by-character.
        setMessages((m) => [...m, {
          who: evt.who,
          fullText,
          revealed: isAi ? 0 : fullText.length,
          time: evt.time,
          slots: evt.slots,
        }])
        if (!isAi) {
          setUserInput('')
          setUserTyping(false)
          break
        }
        // Stream AI text ~26ms/char with a tiny jitter
        aiStreamTimers.current.forEach(clearTimeout)
        aiStreamTimers.current = []
        for (let i = 1; i <= fullText.length; i++) {
          const delay = (i * 26 + (i % 5 === 0 ? 18 : 0)) * SPEED
          const t = setTimeout(() => {
            setMessages((m) => {
              if (m.length === 0) return m
              const last = m.length - 1
              if (m[last].who !== 'ai') return m
              const updated = [...m]
              updated[last] = { ...updated[last], revealed: i }
              return updated
            })
          }, delay)
          aiStreamTimers.current.push(t)
        }
        break
      }
      case 'slot-hover':
        setSlotHover(evt.index)
        break
      case 'slot-pick':
        setSlotPicked(evt.index)
        setSlotHover(null)
        break
      case 'confirm':
        setConfirmed(true)
        break
      case 'user-type': {
        userCharTimers.current.forEach(clearTimeout)
        userCharTimers.current = []
        setUserTyping(true)
        setUserInput('')
        const chars = evt.text.split('')
        chars.forEach((ch, i) => {
          // ~38ms per char with tiny jitter so it reads as natural typing.
          const delay = (i * 38 + (i % 4 === 0 ? 30 : 0)) * SPEED
          const t = setTimeout(() => setUserInput((p) => p + ch), delay)
          userCharTimers.current.push(t)
        })
        break
      }
      case 'tag':
        setTags((t) => [...t, { label: evt.label, tone: evt.tone }])
        break
      case 'prop':
        setProps((p) => ({ ...p, [evt.key]: evt.value }))
        break
      case 'score':
        setScore(evt.to)
        break
      case 'unlock':
        setUnlocked(true)
        break
      case 'camera':
        setCamera(evt.zoom)
        break
      default:
        break
    }
  }

  return (
    <div
      className="relative"
      style={{
        // No border, no halo — the simulation blends edge-to-edge with the
        // surrounding page in both embedded and standalone modes.
        width:  compact ? '100%' : 'min(100vw, 1200px)',
        height: compact ? '100%' : 'min(100vh, 760px)',
        borderRadius: 0,
        overflow: 'hidden',
        background: C.shellBg,
        border: 'none',
        boxShadow: 'none',
        fontFamily: SANS, color: C.ink,
      }}
    >
      {/* Narration audio. Plays from the top on every simulation loop
          (the parent remounts SimulationRun via key={runId}). preload="auto"
          lets the file be ready by the time the play attempt fires. */}
      <audio
        ref={audioRef}
        src="/sim-narration.mp3"
        preload="auto"
        playsInline
      />

      {/* Camera-tracked dashboard. translate + scale composed so the focal
          point eases toward viewport center, but translate is CLAMPED so the
          dashboard edges always meet the viewport edges — no blank page bg
          revealed on any side, no part of the chat or panel cut off. */}
      {(() => {
        const { tx, ty } = clampedTranslate(camera)
        return (
          <div
            style={{
              width: '100%',
              height: '100%',
              transform: `translate(${tx}%, ${ty}%) scale(${camera.s})`,
              transformOrigin: '0 0',
              transition: 'transform 1100ms cubic-bezier(0.22, 1, 0.36, 1)',
              willChange: 'transform',
              display: 'grid',
              // Sidebar removed — the reference design has no icon nav.
              // Just chat (flexible) + lead panel on the right.
              gridTemplateColumns: '1fr 332px',
            }}
          >
            <ChatPane
              messages={messages}
              aiTyping={aiTyping}
              userInput={userInput}
              userTyping={userTyping}
              tags={tags}
              unlocked={unlocked}
              slotHover={slotHover}
              slotPicked={slotPicked}
            />
            <LeadPanel
              tags={tags}
              props={props}
              score={score}
              unlocked={unlocked}
              confirmed={confirmed}
            />
          </div>
        )
      })()}


      <style>{`
        @keyframes simBubbleIn { 0% { opacity: 0; transform: translateY(6px); } 100% { opacity: 1; transform: translateY(0); } }
        @keyframes simFadeIn   { 0% { opacity: 0; } 100% { opacity: 1; } }
        @keyframes simSlideIn  { 0% { opacity: 0; transform: translateX(6px); } 100% { opacity: 1; transform: translateX(0); } }
        @keyframes simDot      { 0%, 80%, 100% { opacity: 0.30; transform: translateY(0); } 40% { opacity: 1; transform: translateY(-2px); } }
        @keyframes simCursor   { 0%, 50% { opacity: 1; } 51%, 100% { opacity: 0; } }
        @keyframes simPulse    { 0%, 100% { opacity: 1; } 50% { opacity: 0.4; } }
        .sim-no-scrollbar::-webkit-scrollbar { width: 0; height: 0; display: none; }
        .sim-no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>
    </div>
  )
}


// ── Sidebar (icon nav like Linear / Stripe) ───────────────────────────────

function Sidebar() {
  const items = [
    { id: 'inbox', glyph: '✉', active: true,  badge: 3 },
    { id: 'leads', glyph: '◎', active: false, badge: null },
    { id: 'book',  glyph: '☷', active: false, badge: null },
    { id: 'temp',  glyph: '⊞', active: false, badge: null },
    { id: 'analy', glyph: '◔', active: false, badge: null },
  ]
  return (
    <div
      className="relative flex flex-col items-center py-4"
      style={{ background: C.sidebarBg, color: C.sidebarInk }}
    >
      {/* Brand mark */}
      <div
        aria-hidden
        className="rounded-lg flex items-center justify-center mb-4"
        style={{
          width: 32, height: 32,
          background: `linear-gradient(135deg, ${C.blueSoft} 0%, ${C.blue} 60%, ${C.blueDeep} 100%)`,
          boxShadow: '0 0 0 1px rgba(255,255,255,0.10), 0 4px 12px rgba(30,64,175,0.45)',
          color: '#FFFFFF', fontFamily: MONO, fontSize: 13, fontWeight: 700, letterSpacing: '-0.02em',
        }}
      >
        R
      </div>

      <div className="flex flex-col gap-1 mt-2">
        {items.map((it) => (
          <button
            key={it.id}
            className="relative inline-flex items-center justify-center rounded-lg"
            style={{
              width: 38, height: 38, border: 0, cursor: 'default',
              fontSize: 16,
              background: it.active ? 'rgba(96,165,250,0.15)' : 'transparent',
              color: it.active ? C.sidebarHi : C.sidebarInk,
            }}
          >
            {it.glyph}
            {it.active && (
              <span
                aria-hidden
                className="absolute left-0 top-1/2 -translate-y-1/2"
                style={{
                  width: 3, height: 18, background: C.blueSoft,
                  borderRadius: '0 4px 4px 0',
                  boxShadow: `0 0 8px ${C.blueSoft}`,
                }}
              />
            )}
            {it.badge && (
              <span
                aria-hidden
                style={{
                  position: 'absolute', top: 6, right: 6,
                  background: C.blue, color: '#FFFFFF',
                  fontSize: 9, fontWeight: 700,
                  padding: '1px 5px', borderRadius: 999,
                  letterSpacing: '0.02em',
                }}
              >
                {it.badge}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Bottom: avatar */}
      <div
        className="mt-auto rounded-full"
        style={{
          width: 30, height: 30,
          background: `linear-gradient(135deg, #C7D6FB, ${C.blueSoft}, ${C.blueDeep})`,
          boxShadow: '0 0 0 2px rgba(255,255,255,0.10)',
          color: '#FFFFFF', fontSize: 11, fontWeight: 700,
          display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
        }}
      >
        AK
      </div>
    </div>
  )
}


// ── Initial avatar (used in the chat header + lead panel) ────────────────

function InitialAvatar({ initials, photo, tone = 'cobalt', size = 36 }) {
  if (photo) {
    return (
      <div
        className="shrink-0 relative rounded-full overflow-hidden"
        style={{
          width: size, height: size,
          boxShadow: '0 0 0 2px rgba(255,255,255,0.65), 0 2px 6px rgba(15,23,42,0.12)',
          background: '#E5E9F2',
        }}
      >
        <img
          src={photo}
          alt=""
          draggable={false}
          style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
        />
      </div>
    )
  }
  const palette = {
    cobalt: ['#C7D6FB', '#60A5FA', '#1E40AF'],
    green:  ['#A7F3D0', '#34D399', '#047857'],
    amber:  ['#FCD34D', '#F59E0B', '#B45309'],
    rose:   ['#FCA5A5', '#F87171', '#B91C1C'],
  }[tone] || ['#C7D6FB', '#60A5FA', '#1E40AF']
  return (
    <div
      className="shrink-0 relative rounded-full inline-flex items-center justify-center"
      style={{
        width: size, height: size,
        background: `linear-gradient(135deg, ${palette[0]} 0%, ${palette[1]} 55%, ${palette[2]} 100%)`,
        color: '#FFFFFF', fontSize: size * 0.36, fontWeight: 600,
        letterSpacing: '-0.005em',
        boxShadow: '0 0 0 2px rgba(255,255,255,0.55), 0 2px 6px rgba(15,23,42,0.10)',
      }}
    >
      <span style={{ position: 'relative', zIndex: 1 }}>{initials}</span>
      <span
        aria-hidden
        className="absolute"
        style={{
          inset: 0, borderRadius: '50%',
          background: 'radial-gradient(circle at 32% 28%, rgba(255,255,255,0.45), transparent 55%)',
        }}
      />
    </div>
  )
}


// ── Chat pane (middle column) ─────────────────────────────────────────────

function ChatPane({ messages, aiTyping, userInput, userTyping, tags, unlocked, slotHover, slotPicked }) {
  const scrollRef = useRef(null)
  const tailRef = useRef(null)

  // Keep the latest message in view at the bottom of the scroll area, like
  // WhatsApp. Runs on every meaningful state change (new messages, streaming
  // progress, typing indicator, slot picks, calendar unlock).
  useEffect(() => {
    const el = scrollRef.current
    if (!el) return
    el.scrollTop = el.scrollHeight
  }, [messages, aiTyping, unlocked, slotHover, slotPicked])

  return (
    <div className="flex flex-col" style={{ background: C.panel, minHeight: 0, height: '100%' }}>
      {/* Thread header */}
      <div
        className="flex items-center"
        style={{
          padding: '14px 20px',
          background: C.surface,
          borderBottom: `1px solid ${C.hairline}`,
        }}
      >
        <ChatHeaderAiAvatar />
        <div className="ml-3 flex-1">
          <div className="flex items-center gap-2">
            <span style={{ fontSize: 14, fontWeight: 600, color: C.ink, letterSpacing: '-0.012em' }}>
              Aayush
            </span>
            <span
              style={{
                fontSize: 10, fontWeight: 600, color: C.green,
                padding: '2px 7px', borderRadius: 999,
                background: C.greenBg, border: `1px solid ${C.green}33`,
                letterSpacing: '0.02em',
              }}
            >
              ● live
            </span>
          </div>
          <div className="flex items-center gap-1.5" style={{ fontSize: 12, color: C.sub, marginTop: 2 }}>
            <span>Qualifying</span>
            <span style={{ fontWeight: 600, color: C.inkSoft }}>{ACTIVE_LEAD.name}</span>
            <span style={{ color: C.subDim }}>·</span>
            <span style={{ fontFamily: MONO, fontSize: 11 }}>{ACTIVE_LEAD.via}</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span
            style={{
              fontSize: 11, fontWeight: 600,
              color: C.blueDeep, background: C.blueBg,
              border: `1px solid ${C.blue}33`,
              padding: '3px 9px', borderRadius: 999,
              letterSpacing: '0.02em',
            }}
          >
            Qualifying
          </span>
          <IconBtn glyph="⋮" />
        </div>
      </div>

      {/* Message stream — WhatsApp-style. The first message appears at the
          top of the column, new messages stack downward, and a ref on the
          tail keeps the latest bubble auto-scrolled into view at the bottom
          near the input bar. Scrollbar is hidden so the chat reads cleanly
          when screen-recorded. */}
      <div
        ref={scrollRef}
        className="flex-1 sim-no-scrollbar"
        style={{
          overflowY: 'auto',
          padding: '16px 20px 16px', minHeight: 0,
          display: 'flex', flexDirection: 'column',
          scrollBehavior: 'smooth',
          scrollbarWidth: 'none',
        }}
      >
        <div className="flex flex-col gap-3.5">
          <div className="flex items-center gap-3" style={{ paddingBottom: 2 }}>
            <span style={{ flex: 1, height: 1, background: C.hairline }} />
            <span style={{
              fontFamily: MONO, fontSize: 11, color: C.subDim,
              letterSpacing: '0.16em', textTransform: 'uppercase',
            }}>
              Today
            </span>
            <span style={{ flex: 1, height: 1, background: C.hairline }} />
          </div>
          {messages.map((m, i) => (
            <Bubble
              key={i}
              who={m.who}
              fullText={m.fullText}
              revealed={m.revealed}
              time={m.time}
              slots={m.slots}
              slotHover={slotHover}
              slotPicked={slotPicked}
            />
          ))}
          {aiTyping && <TypingBubble />}

          {/* Inline system notice when calendar unlocks */}
          {unlocked && <SystemNotice />}
          <div ref={tailRef} style={{ height: 1 }} />
        </div>
      </div>

      {/* Input bar — pill-shaped to match the reference, with a circular
          cobalt send button on the right. */}
      <div
        className="flex items-center gap-2"
        style={{
          padding: '14px 20px',
          background: C.surface,
          borderTop: `1px solid ${C.hairline}`,
        }}
      >
        <div
          className="flex-1 relative"
          style={{
            padding: '12px 18px', borderRadius: 999,
            background: C.shellBg,
            border: `1px solid ${userTyping ? C.blueSoft : C.hairline}`,
            boxShadow: userTyping ? `0 0 0 3px ${C.blueBg}` : 'none',
            fontSize: 14, color: C.ink, lineHeight: 1.4, minHeight: 22,
            transition: 'border-color 0.2s, box-shadow 0.2s',
            wordBreak: 'break-word',
          }}
        >
          {userInput
            ? (
              <>
                {userInput}
                <span aria-hidden style={{
                  display: 'inline-block', width: 1.5, height: 14, marginLeft: 1,
                  background: C.blue, verticalAlign: -2,
                  animation: 'simCursor 1s steps(2) infinite',
                }} />
              </>
            )
            : <span style={{ color: C.subDim }}>Type your message…</span>}
        </div>
        <button
          aria-label="Send"
          className="inline-flex items-center justify-center"
          style={{
            width: 42, height: 42, borderRadius: '50%', border: 0, cursor: 'default',
            background: `linear-gradient(135deg, ${C.blue} 0%, ${C.blueDeep} 100%)`,
            color: '#FFFFFF',
            boxShadow: '0 6px 16px -4px rgba(57,73,196,0.45), inset 0 1px 0 rgba(255,255,255,0.18)',
          }}
        >
          <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
            <path d="M2 21l21-9L2 3v7l15 2-15 2z" />
          </svg>
        </button>
      </div>
    </div>
  )
}

function Tab({ label, active }) {
  return (
    <span
      style={{
        padding: '14px 0',
        color: active ? C.ink : C.sub,
        fontWeight: active ? 600 : 500,
        position: 'relative',
      }}
    >
      {label}
      {active && (
        <span
          aria-hidden
          style={{
            position: 'absolute', left: 0, right: 0, bottom: -1, height: 2,
            background: C.blue, borderRadius: 2,
          }}
        />
      )}
    </span>
  )
}

function IconBtn({ glyph }) {
  return (
    <button
      className="inline-flex items-center justify-center rounded-md"
      style={{
        width: 30, height: 30, border: 0, background: 'transparent',
        cursor: 'default', color: C.sub, fontSize: 14,
      }}
    >
      {glyph}
    </button>
  )
}

function Bubble({ who, fullText, revealed, time, slots, slotHover, slotPicked }) {
  // In the operator (Aayush) inbox view: AI messages are the operator's
  // outgoing replies (right-aligned, cobalt). Sarah's visitor messages
  // are incoming (left-aligned, soft warm-gray). No avatars next to
  // individual bubbles — the chat-header avatar carries persona.
  const isAi = who === 'ai'
  const fullLen = (fullText || '').length
  const text = (fullText || '').slice(0, revealed)
  const streaming = revealed < fullLen
  return (
    <div
      className="flex"
      style={{
        justifyContent: isAi ? 'flex-end' : 'flex-start',
        animation: 'simBubbleIn 360ms cubic-bezier(0.22, 1, 0.36, 1) both',
      }}
    >
      <div
        className="flex flex-col"
        style={{
          maxWidth: slots ? '88%' : '78%',
          alignItems: isAi ? 'flex-end' : 'flex-start',
        }}
      >
        <div
          style={{
            padding: slots ? '12px 14px 10px' : '10px 14px',
            borderRadius: 16,
            fontSize: 14, lineHeight: 1.5,
            ...(isAi
              ? {
                  // Operator's outgoing — cobalt bubble, right side.
                  background: `linear-gradient(135deg, ${C.blue} 0%, ${C.blueDeep} 100%)`,
                  color: '#FFFFFF',
                  borderTopRightRadius: 6,
                  boxShadow: '0 6px 16px -8px rgba(57,73,196,0.45)',
                }
              : {
                  // Visitor's incoming — pale warm-gray bubble, left side.
                  background: C.bubbleGray, color: C.ink,
                  border: `1px solid ${C.bubbleGrayBorder}`,
                  borderTopLeftRadius: 6,
                  boxShadow: '0 1px 2px rgba(15,23,42,0.04)',
                }
            ),
          }}
        >
          {text}
          {streaming && (
            <span
              aria-hidden
              style={{
                display: 'inline-block', width: 1.5, height: 14,
                marginLeft: 2, verticalAlign: -2,
                background: isAi ? '#FFFFFF' : C.blue,
                animation: 'simCursor 1s steps(2) infinite',
              }}
            />
          )}

          {slots && !streaming && (
            <SlotPicker slots={slots} slotHover={slotHover} slotPicked={slotPicked} />
          )}
        </div>
        <div
          style={{
            fontFamily: MONO, fontSize: 10, color: C.subDim,
            marginTop: 4, letterSpacing: '0.04em',
            display: 'inline-flex', alignItems: 'center', gap: 4,
          }}
        >
          {isAi
            // Operator's outgoing bubbles show delivery ticks.
            ? <><span>{time}</span><span style={{ color: C.blue }}>✓✓</span></>
            : <span>{time}</span>}
        </div>
      </div>
    </div>
  )
}

function SlotPicker({ slots, slotHover, slotPicked }) {
  return (
    <div
      style={{
        marginTop: 12,
        borderRadius: 12,
        background: C.panel,
        border: `1px solid ${C.hairline2}`,
        boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.55)',
        padding: 12,
      }}
    >
      <div
        className="flex items-center gap-2"
        style={{ marginBottom: 10 }}
      >
        <span
          aria-hidden
          className="inline-flex items-center justify-center rounded-md"
          style={{
            width: 22, height: 22,
            background: C.blueBg, color: C.blueDeep,
            border: `1px solid ${C.blue}33`,
          }}
        >
          <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="5" width="18" height="16" rx="2" />
            <line x1="3" y1="10" x2="21" y2="10" />
            <line x1="8" y1="3" x2="8" y2="7" />
            <line x1="16" y1="3" x2="16" y2="7" />
          </svg>
        </span>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: C.ink, letterSpacing: '-0.005em' }}>
            Aayush's calendar
          </div>
          <div style={{ fontSize: 11, color: C.sub, marginTop: 1 }}>
            30 min · Google Meet · PT
          </div>
        </div>
        <span
          style={{
            fontFamily: MONO, fontSize: 9.5, fontWeight: 600,
            color: C.green, background: C.greenBg,
            padding: '2px 7px', borderRadius: 999,
            border: `1px solid ${C.green}40`,
            letterSpacing: '0.04em', textTransform: 'uppercase',
          }}
        >
          ● live
        </span>
      </div>
      <div className="flex gap-2">
        {slots.map((slot, i) => {
          const isHover  = slotHover  === i
          const isPicked = slotPicked === i
          const isDimmed = slotPicked != null && !isPicked
          return (
            <button
              key={i}
              type="button"
              style={{
                flex: 1, padding: '10px 8px', borderRadius: 10,
                cursor: 'default',
                display: 'flex', flexDirection: 'column',
                alignItems: 'center', justifyContent: 'center', gap: 2,
                transition:
                  'transform 280ms cubic-bezier(0.22, 1, 0.36, 1), ' +
                  'background 250ms ease, color 250ms ease, ' +
                  'border-color 250ms ease, box-shadow 250ms ease, ' +
                  'opacity 350ms ease',
                opacity: isDimmed ? 0.35 : 1,
                transform: isPicked ? 'scale(1.04)' : isHover ? 'scale(1.02)' : 'scale(1)',
                ...(isPicked
                  ? {
                      background: `linear-gradient(135deg, ${C.blue} 0%, ${C.blueDeep} 100%)`,
                      color: '#FFFFFF',
                      border: `1px solid ${C.blueDeep}`,
                      boxShadow: '0 10px 24px -6px rgba(30,64,175,0.55), 0 0 0 3px rgba(91,148,255,0.30)',
                    }
                  : isHover
                    ? {
                        background: C.blueBg,
                        color: C.blueDeep,
                        border: `1px solid ${C.blue}`,
                        boxShadow: `0 0 0 3px ${C.blueBg}`,
                      }
                    : {
                        background: C.surface,
                        color: C.inkSoft,
                        border: `1px solid ${C.hairline2}`,
                        boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.6)',
                      }
                ),
              }}
            >
              <span style={{
                fontFamily: MONO, fontSize: 9.5, fontWeight: 700,
                letterSpacing: '0.14em', textTransform: 'uppercase',
                opacity: isPicked ? 0.85 : 0.75,
              }}>
                {slot.dow}
              </span>
              <span style={{
                fontSize: 13, fontWeight: 700, letterSpacing: '-0.012em',
                fontVariantNumeric: 'tabular-nums',
              }}>
                {slot.date}
              </span>
              <span style={{
                fontSize: 12, fontWeight: 600, marginTop: 2,
                fontVariantNumeric: 'tabular-nums',
                opacity: isPicked ? 1 : 0.85,
              }}>
                {isPicked ? `✓ ${slot.time}` : slot.time}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

function AiBadge() {
  return (
    <div
      className="relative shrink-0"
      style={{
        width: 26, height: 26, borderRadius: 8,
        overflow: 'hidden',
        boxShadow:
          '0 0 0 1.5px rgba(91,148,255,0.45), ' +
          '0 4px 10px -2px rgba(30,64,175,0.30)',
        background: '#E5E9F2',
      }}
    >
      <img
        src={AI_PHOTO}
        alt=""
        draggable={false}
        style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
      />
    </div>
  )
}

function ChatHeaderAiAvatar() {
  return (
    <div
      className="shrink-0 relative"
      style={{
        width: 36, height: 36, borderRadius: 12,
        overflow: 'hidden',
        boxShadow:
          '0 0 0 2px rgba(255,255,255,0.65), ' +
          '0 0 0 3px rgba(91,148,255,0.45), ' +
          '0 6px 16px -4px rgba(30,64,175,0.35)',
        background: '#E5E9F2',
      }}
    >
      <img
        src={AI_PHOTO}
        alt=""
        draggable={false}
        style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
      />
    </div>
  )
}

function TypingBubble() {
  return (
    <div className="flex items-end justify-end" style={{ animation: 'simBubbleIn 240ms ease both' }}>
      <div
        style={{
          padding: '10px 14px', borderRadius: 16, borderTopRightRadius: 6,
          background: `linear-gradient(135deg, ${C.blue} 0%, ${C.blueDeep} 100%)`,
          color: '#FFFFFF',
          display: 'inline-flex', gap: 4, alignItems: 'center',
        }}
      >
        {[0, 0.15, 0.30].map((delay, i) => (
          <span
            key={i}
            style={{
              width: 5, height: 5, borderRadius: 999, background: 'rgba(255,255,255,0.85)',
              animation: `simDot 1.2s ease-in-out infinite ${delay}s`,
            }}
          />
        ))}
      </div>
    </div>
  )
}

function SystemNotice() {
  return (
    <div
      className="self-center my-2"
      style={{
        padding: '8px 14px', borderRadius: 999,
        background: C.greenBg,
        border: `1px solid ${C.green}40`,
        color: C.green, fontFamily: MONO, fontSize: 11, fontWeight: 600,
        letterSpacing: '0.04em', textTransform: 'uppercase',
        animation: 'simFadeIn 500ms ease both',
        boxShadow: `0 4px 14px -4px ${C.green}40`,
      }}
    >
      ◉ Calendar unlocked · 3 slots offered
    </div>
  )
}


// ── Right panel (lead detail card, like Stripe / HubSpot record) ─────────

function LeadPanel({ tags, props, score, unlocked, confirmed }) {
  return (
    <div
      className="flex flex-col overflow-y-auto"
      style={{
        background: C.surface,
        borderLeft: `1px solid ${C.hairline}`,
      }}
    >
      {/* Header */}
      <div style={{ padding: '20px 18px 14px' }}>
        <div className="flex items-center gap-3 mb-3">
          <InitialAvatar initials={ACTIVE_LEAD.initials} photo={ACTIVE_LEAD.photo} size={44} />
          <div>
            <div style={{ fontSize: 15, fontWeight: 600, color: C.ink, letterSpacing: '-0.012em' }}>
              {ACTIVE_LEAD.name}
            </div>
            <div style={{ fontSize: 12, color: C.sub, marginTop: 1 }}>
              {ACTIVE_LEAD.title}
            </div>
          </div>
        </div>

        {/* Tags */}
        <div className="flex flex-wrap gap-1.5">
          {tags.length === 0 && (
            <span style={{ fontSize: 12, color: C.subDim, fontStyle: 'normal' }}>
              No labels yet. Listening…
            </span>
          )}
          {tags.map((t, i) => (
            <span
              key={i}
              style={{
                padding: '3px 9px', borderRadius: 6,
                fontSize: 11, fontWeight: 600,
                animation: 'simSlideIn 320ms cubic-bezier(0.22, 1, 0.36, 1) both',
                ...(t.tone === 'green'
                  ? { background: C.greenBg, color: C.green, border: `1px solid ${C.green}40` }
                  : { background: C.blueBg,  color: C.blue,  border: `1px solid ${C.blue}33` }
                ),
              }}
            >
              {t.label}
            </span>
          ))}
        </div>
      </div>

      {/* Fit score — empty until first criterion is extracted */}
      <Section title="Projected outcome">
        <div className="flex items-center gap-4">
          <ScoreRing score={score} />
          <div>
            {score == null ? (
              <>
                <div
                  style={{
                    fontSize: 22, fontWeight: 500, color: C.subDim,
                    fontVariantNumeric: 'tabular-nums', letterSpacing: '-0.02em',
                  }}
                >
                  —
                  <span style={{ fontSize: 13, fontWeight: 500, color: C.subDim, marginLeft: 4 }}>/ 100</span>
                </div>
                <div
                  className="flex items-center gap-1.5"
                  style={{ fontSize: 12, color: C.sub, fontWeight: 500, marginTop: 2 }}
                >
                  <span
                    style={{
                      width: 6, height: 6, borderRadius: 999, background: C.blue,
                      boxShadow: `0 0 8px ${C.blue}`,
                      animation: 'simPulse 1.4s ease-in-out infinite',
                    }}
                  />
                  Listening for first signal…
                </div>
              </>
            ) : (
              <>
                <div style={{ fontSize: 22, fontWeight: 600, color: C.ink, fontVariantNumeric: 'tabular-nums', letterSpacing: '-0.02em' }}>
                  {score}
                  <span style={{ fontSize: 13, fontWeight: 500, color: C.subDim, marginLeft: 4 }}>/ 100</span>
                </div>
                <div style={{ fontSize: 12, color: scoreTone(score).fg, fontWeight: 600, marginTop: 2 }}>
                  {scoreTone(score).label}
                </div>
              </>
            )}
          </div>
        </div>
      </Section>

      {/* Properties */}
      <Section title="Qualification summary">
        <table style={{ width: '100%', fontSize: 12, borderCollapse: 'collapse' }}>
          <tbody>
            {[
              { k: 'Stage',    v: props.stage    },
              { k: 'Team',     v: props.team     },
              { k: 'Ask',      v: props.ask      },
              { k: 'Focus',    v: props.focus    },
              { k: 'Channel',  v: props.channel  },
              { k: 'Timeline', v: props.timeline },
            ].map((r, i) => (
              <tr key={r.k} style={{ borderTop: i === 0 ? 'none' : `1px solid ${C.hairline}` }}>
                <td style={{ padding: '7px 0', color: C.sub, width: '40%' }}>{r.k}</td>
                <td
                  style={{
                    padding: '7px 0', textAlign: 'right',
                    color: r.v ? C.ink : C.subDim,
                    fontWeight: r.v ? 500 : 400,
                    transition: 'color 0.3s ease',
                  }}
                >
                  {r.v || '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Section>

      {/* Source */}
      <Section title="Matched so far">
        <div className="flex items-center gap-2" style={{ fontSize: 12, color: C.inkSoft }}>
          <span style={{
            width: 6, height: 6, borderRadius: 999, background: C.blue,
            boxShadow: `0 0 6px ${C.blue}`,
          }} />
          <span style={{ fontFamily: MONO, fontSize: 12 }}>{ACTIVE_LEAD.via}</span>
        </div>
        <p style={{ fontSize: 11, color: C.subDim, marginTop: 6 }}>
          {ACTIVE_LEAD.ip}
        </p>
      </Section>

      {/* Action footer */}
      <div
        className="mt-auto"
        style={{
          padding: '14px 18px 18px',
          borderTop: `1px solid ${C.hairline}`,
          background: C.panel,
        }}
      >
        <button
          className="w-full inline-flex items-center justify-center gap-2"
          style={{
            padding: '11px 14px', borderRadius: 10, border: 0,
            fontSize: 13, fontWeight: 600, cursor: 'default',
            background: confirmed
              ? `linear-gradient(135deg, ${C.green} 0%, #047857 100%)`
              : unlocked
                ? `linear-gradient(135deg, ${C.blue} 0%, ${C.blueDeep} 100%)`
                : C.hairline2,
            color: confirmed || unlocked ? '#FFFFFF' : C.subDim,
            boxShadow: confirmed
              ? '0 8px 22px -6px rgba(16,185,129,0.55), inset 0 1px 0 rgba(255,255,255,0.18)'
              : unlocked
                ? '0 8px 22px -6px rgba(30,64,175,0.55), inset 0 1px 0 rgba(255,255,255,0.18)'
                : 'none',
            transition: 'background 0.4s, color 0.4s, box-shadow 0.4s',
          }}
        >
          <span>{confirmed ? '✓' : '📅'}</span>
          {confirmed ? 'Request sent' : unlocked ? 'Schedule meeting' : 'Locked · qualifying…'}
        </button>
        <button
          className="w-full mt-2 inline-flex items-center justify-center gap-1.5"
          style={{
            padding: '10px 14px', borderRadius: 10,
            border: `1px solid ${C.hairline2}`, background: C.surface,
            fontSize: 12, fontWeight: 500, color: C.inkSoft, cursor: 'default',
            transition: 'color 0.3s ease',
          }}
        >
          {confirmed ? "Awaiting Aayush's response →" : 'Open full profile →'}
        </button>
      </div>
    </div>
  )
}

function Section({ title, children }) {
  return (
    <div
      style={{
        padding: '14px 18px',
        borderTop: `1px solid ${C.hairline}`,
      }}
    >
      <div
        style={{
          fontFamily: MONO, fontSize: 9.5, fontWeight: 700,
          color: C.subDim, letterSpacing: '0.18em', textTransform: 'uppercase',
          marginBottom: 10,
        }}
      >
        {title}
      </div>
      {children}
    </div>
  )
}

function ScoreRing({ score }) {
  const size = 52
  const r = 22
  const circ = 2 * Math.PI * r
  // When score is null/undefined, render just the dim track ring with a
  // subtle dashed style so it reads as "no data yet".
  const isEmpty = score == null
  const offset = isEmpty ? circ : circ - (score / 100) * circ
  const t = isEmpty ? { fg: C.subDim, label: 'Listening…' } : scoreTone(score)
  return (
    <div
      aria-hidden
      className="relative shrink-0"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} style={{ display: 'block', transform: 'rotate(-90deg)' }}>
        <circle
          cx={size / 2} cy={size / 2} r={r}
          stroke={C.hairline} strokeWidth={4} fill="none"
          strokeDasharray={isEmpty ? '3 4' : 'none'}
        />
        {!isEmpty && (
          <circle
            cx={size / 2} cy={size / 2} r={r}
            stroke={t.fg} strokeWidth={4} fill="none"
            strokeLinecap="round"
            strokeDasharray={circ}
            strokeDashoffset={offset}
            style={{
              transition: 'stroke-dashoffset 0.7s cubic-bezier(0.22, 1, 0.36, 1), stroke 0.4s ease',
              filter: `drop-shadow(0 0 6px ${t.fg}55)`,
            }}
          />
        )}
      </svg>
      <div
        className="absolute inset-0 flex items-center justify-center"
        style={{ fontSize: 12, fontWeight: 700, color: t.fg, fontVariantNumeric: 'tabular-nums' }}
      >
        {isEmpty ? '·' : score}
      </div>
    </div>
  )
}

function scoreTone(score) {
  if (score >= 80) return { fg: C.green, label: 'Strong fit' }
  if (score >= 60) return { fg: C.blue,  label: 'Promising' }
  if (score >= 40) return { fg: C.amber, label: 'Warming up' }
  return { fg: C.sub, label: 'Listening…' }
}
