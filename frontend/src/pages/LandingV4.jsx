/**
 * LandingV4: cinematic / "ambient intelligence" landing.
 *
 * Blends the cinematic.html aesthetic (matte-midnight, royal-blue + cyan,
 * breathing orb, glass cards, mono labels, italic serif accents) with the V3
 * funnel structure (hero, conversation showcase, principles, capabilities,
 * closing, footer).
 *
 * Lives at /v4. V3 at /v3 stays untouched.
 */
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { ArrowRight } from 'lucide-react'
import Lenis from 'lenis'

import { FONT_SANS as SANS, FONT_SERIF as SERIF, FONT_MONO as MONO } from '../lib/typography'

const C = {
  bg:         '#02040C',
  bg1:        '#04060F',
  bg2:        '#070B1A',
  bg3:        '#0B1228',
  ink:        '#E6ECFA',
  ink2:       '#B9C2DB',
  inkDim:     '#6B779B',
  inkFaint:   '#3E4868',
  inkGhost:   '#202944',
  blue:       '#1B4FE0',
  blueSoft:   '#3D7BFF',
  blueBright: '#5B92FF',
  cyan:       '#5BD4FF',
  ice:        '#A8D2FF',
  pale:       '#C7D6FB',
  // Semantic accents for product-data variety
  emerald:    '#34D399',
  amber:      '#FBBF24',
  violet:     '#A78BFA',
  coral:      '#FB7185',
}

// Subtle SVG fractal-noise overlay, hue-tintable. Used inside mockup cards
// so they read with image-like texture instead of flat panels.
const CARD_NOISE_URL =
  `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.75' numOctaves='2' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(%23n)' opacity='1'/></svg>")`

export default function LandingV4() {
  // Cursor-reactive ambient light. Pure visual effect, no perf concern at 60fps
  // because we only update CSS custom properties on a single absolutely-pos div.
  const cursorRef = useRef({ x: 0, y: 0, tx: 0, ty: 0 })
  const lightRef  = useRef(null)

  // Cinematic footer-approach system. As the user scrolls to within ~150vh
  // of the footer, three layers crossfade in over a long, eased ramp:
  //   1. a near-black wash that gently drops the page brightness
  //   2. a bottom-center blue bloom that concentrates and scales
  //   3. a soft viewport vignette that deepens the edges
  // None of them have a hard boundary, so the footer doesn't read as a
  // separate section — the page simply descends into a calmer, deeper
  // atmosphere. cubic-out easing (1 - (1-t)^3) approximates the requested
  // cubic-bezier(0.22, 1, 0.36, 1) curve.
  const darkenRef         = useRef(null)
  const footerGlowRef     = useRef(null)
  const vignetteRef       = useRef(null)
  const footerSentinelRef = useRef(null)

  useEffect(() => {
    // Lenis: momentum-based smooth scroll. Long duration + eased ramp
    // gives the page that "premium AI SaaS" inertial glide instead of
    // the browser's stuttery wheel-step jumps.
    const lenis = new Lenis({
      duration: 1.4,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.2,
    })

    cursorRef.current.x  = window.innerWidth  / 2
    cursorRef.current.y  = window.innerHeight / 2
    cursorRef.current.tx = cursorRef.current.x
    cursorRef.current.ty = cursorRef.current.y

    const onMove = (e) => {
      cursorRef.current.tx = e.clientX
      cursorRef.current.ty = e.clientY
    }
    window.addEventListener('pointermove', onMove)

    // Cubic-out — slow, elegant arrival for the footer transition.
    const ease = (t) => 1 - Math.pow(1 - t, 3)
    let smoothed = 0

    // Single RAF drives Lenis + cursor light + footer-approach math, so
    // every visual update is in lockstep with the smooth-scroll engine.
    let raf
    const loop = (time) => {
      lenis.raf(time)

      const cur = cursorRef.current
      cur.x += (cur.tx - cur.x) * 0.08
      cur.y += (cur.ty - cur.y) * 0.08
      if (lightRef.current) {
        lightRef.current.style.background =
          `radial-gradient(circle 700px at ${cur.x}px ${cur.y}px,
            rgba(91,148,255,0.18) 0%,
            rgba(91,148,255,0.10) 22%,
            rgba(27,79,224,0.05) 42%,
            transparent 70%)`
      }

      // Footer-approach progress: distance from the sentinel (just above
      // the footer) to the top of the viewport, ramped 0→1 over ~150vh.
      const sentinel = footerSentinelRef.current
      let target = 0
      if (sentinel) {
        const distance = sentinel.getBoundingClientRect().top
        const startDist = window.innerHeight * 1.5
        target = Math.max(0, Math.min(1, 1 - distance / startDist))
      }
      smoothed += (target - smoothed) * 0.10
      const e = ease(smoothed)

      if (darkenRef.current) {
        darkenRef.current.style.opacity = String(e * 0.32)
      }
      if (footerGlowRef.current) {
        footerGlowRef.current.style.opacity   = String(e * 0.80)
        footerGlowRef.current.style.transform = `scale(${1 + e * 0.18})`
      }
      if (vignetteRef.current) {
        vignetteRef.current.style.opacity = String(e * 0.22)
      }

      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)

    return () => {
      window.removeEventListener('pointermove', onMove)
      if (raf) cancelAnimationFrame(raf)
      lenis.destroy()
    }
  }, [])

  return (
    <div
      className="relative min-h-screen w-full overflow-x-hidden"
      style={{
        background: C.bg, color: C.ink, fontFamily: SANS,
        fontSize: 15, lineHeight: 1.55, fontWeight: 300, letterSpacing: '-0.005em',
      }}
    >
      {/* Atmospheric layer 1: cursor-reactive icy blue light */}
      <div
        ref={lightRef}
        aria-hidden
        className="fixed inset-0 pointer-events-none"
        style={{ zIndex: 0, mixBlendMode: 'screen' }}
      />

      {/* Atmospheric layer 2: drifting ambient glows. Same three-orb idiom
          as before, just with a touch more saturation in the cyan and a
          softer, longer drift cycle so the motion feels less mechanical. */}
      <div
        aria-hidden
        className="fixed pointer-events-none"
        style={{
          inset: '-15%', zIndex: 0,
          background: `
            radial-gradient(ellipse 40% 30% at 15% 25%, rgba(27,79,224,0.24), transparent 60%),
            radial-gradient(ellipse 35% 30% at 85% 75%, rgba(91,212,255,0.16), transparent 60%),
            radial-gradient(ellipse 50% 35% at 50% 110%, rgba(61,123,255,0.20), transparent 60%)`,
          filter: 'blur(80px)',
          animation: 'v4Atmosphere 44s ease-in-out infinite alternate',
          mixBlendMode: 'screen',
        }}
      />

      {/* Atmospheric layer 2.5: subtle dot-grid texture. Fine cobalt dots
          on a 34px lattice with a soft radial mask that fades the pattern
          toward the edges. Gives the page that "premium AI SaaS" tech
          surface (think Linear / Vercel) without competing with content. */}
      <div
        aria-hidden
        className="fixed inset-0 pointer-events-none"
        style={{
          zIndex: 0,
          backgroundImage:
            'radial-gradient(circle at center, rgba(167,210,255,0.12) 1px, transparent 1.4px)',
          backgroundSize: '34px 34px',
          maskImage:
            'radial-gradient(ellipse 100% 78% at 50% 38%, black 0%, rgba(0,0,0,0.55) 55%, transparent 92%)',
          WebkitMaskImage:
            'radial-gradient(ellipse 100% 78% at 50% 38%, black 0%, rgba(0,0,0,0.55) 55%, transparent 92%)',
          opacity: 0.75,
        }}
      />


      {/* Cinematic footer-approach: darken wash. Opacity ramps 0 → 0.45
          as the sentinel before the footer enters the viewport, dropping
          overall brightness by ~10–15% so the eye feels the descent. */}
      <div
        ref={darkenRef}
        aria-hidden
        className="fixed inset-0 pointer-events-none"
        style={{
          zIndex: 1,
          background: '#02050D',
          opacity: 0,
          willChange: 'opacity',
        }}
      />

      {/* Cinematic footer-approach: bottom-center bloom. Soft blue energy
          field rising from the bottom of the viewport — atmospheric, not
          neon. Scales 1.00 → 1.18 and opacity 0 → 0.95 across the ramp. */}
      <div
        ref={footerGlowRef}
        aria-hidden
        className="fixed pointer-events-none"
        style={{
          left: 0, right: 0, bottom: 0, height: '90vh',
          zIndex: 1,
          background:
            'radial-gradient(ellipse 75% 90% at 50% 105%, rgba(100,160,255,0.30) 0%, rgba(70,130,255,0.20) 28%, rgba(35,90,255,0.10) 52%, transparent 75%)',
          filter: 'blur(70px)',
          mixBlendMode: 'screen',
          opacity: 0,
          transformOrigin: '50% 100%',
          willChange: 'opacity, transform',
        }}
      />

      {/* Cinematic footer-approach: viewport vignette. Corners deepen to
          frame the bloom and pull the eye toward the bottom-center glow. */}
      <div
        ref={vignetteRef}
        aria-hidden
        className="fixed inset-0 pointer-events-none"
        style={{
          zIndex: 1,
          background:
            'radial-gradient(ellipse 110% 95% at 50% 50%, transparent 42%, rgba(0,0,0,0.55) 100%)',
          opacity: 0,
          willChange: 'opacity',
        }}
      />

      {/* Atmospheric layer 3: SVG grain — sits ABOVE the cinematic layers
          so the noise texture is preserved through the darken + bloom. */}
      <div
        aria-hidden
        className="fixed inset-0 pointer-events-none"
        style={{
          zIndex: 1, opacity: 0.06, mixBlendMode: 'overlay',
          backgroundImage:
            `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(%23n)' opacity='1'/></svg>")`,
        }}
      />

      {/* Page content above atmosphere */}
      <div className="relative" style={{ zIndex: 2 }}>
        <TopNav />
        <Hero />
        <TrustedBy />
        <WhatIs />
        <Showcase />
        <ByTheNumbers />
        <Pause />
        <Principles />
        <Capabilities />
        <FAQ />
        {/* Bottom-of-page tonal zone — the page itself darkens as the
            user scrolls into this region, so the footer is part of an
            already-dark stretch instead of sitting on top of a hard
            overlay edge. This is what makes the seam disappear. */}
        <div className="relative">
          <div
            aria-hidden
            className="absolute inset-x-0 pointer-events-none"
            style={{
              top: '-60vh', bottom: 0,
              background:
                'linear-gradient(180deg,' +
                  ' rgba(2,5,13,0)    0%,'  +
                  ' rgba(2,5,13,0.30) 30%,' +
                  ' rgba(2,5,13,0.60) 60%,' +
                  ' rgba(2,5,13,0.85) 100%)',
              zIndex: 0,
            }}
          />
          <div
            aria-hidden
            className="absolute inset-x-0 pointer-events-none"
            style={{
              bottom: -40, height: '60vh',
              background:
                'radial-gradient(ellipse 70% 80% at 50% 100%,' +
                  ' rgba(100,160,255,0.18) 0%,' +
                  ' rgba(70,130,255,0.10) 30%,' +
                  ' transparent 70%)',
              filter: 'blur(60px)',
              mixBlendMode: 'screen',
              zIndex: 0,
            }}
          />

          <Closing />
          {/* Sentinel for the cinematic footer-approach ramp. The
              transition begins ~150vh before this element reaches the
              top of the viewport so the descent is seamless. */}
          <div ref={footerSentinelRef} aria-hidden style={{ height: 1 }} />
          <FooterV4 />
        </div>
      </div>

      <style>{`
        @keyframes v4Atmosphere {
          0%   { transform: translate3d(0,0,0) scale(1);    }
          50%  { transform: translate3d(-2%,3%,0) scale(1.06); }
          100% { transform: translate3d(3%,-2%,0) scale(1.03); }
        }
        @keyframes v4PulseDot {
          50% { opacity: 0.4; }
        }
        @keyframes v4ExpandRing {
          0%   { opacity: 0.6; width: 80px;  height: 80px; }
          100% { opacity: 0;   width: 420px; height: 420px; }
        }
      `}</style>
    </div>
  )
}


// ── Atoms ─────────────────────────────────────────────────────────────────

function Label({ children, style }) {
  return (
    <span
      style={{
        fontFamily: MONO, fontSize: 11, letterSpacing: '0.18em',
        textTransform: 'uppercase', color: C.inkDim,
        whiteSpace: 'nowrap', display: 'inline-flex', alignItems: 'center',
        ...style,
      }}
    >
      <span
        aria-hidden
        style={{
          display: 'inline-block', width: 18, height: 1,
          background: C.blueBright, marginRight: 12,
          boxShadow: `0 0 8px ${C.blueBright}`,
        }}
      />
      {children}
    </span>
  )
}

function PillLabel({ children }) {
  return (
    <span
      style={{
        display: 'inline-flex', alignItems: 'center',
        padding: '6px 14px', borderRadius: 999,
        background: 'rgba(91,148,255,0.06)',
        border: '1px solid rgba(91,148,255,0.18)',
        backdropFilter: 'blur(10px)', WebkitBackdropFilter: 'blur(10px)',
        fontFamily: MONO, fontSize: 11, letterSpacing: '0.18em',
        textTransform: 'uppercase', color: C.inkDim, whiteSpace: 'nowrap',
      }}
    >
      <span
        aria-hidden
        style={{
          display: 'inline-block', width: 18, height: 1,
          background: C.blueBright, marginRight: 10,
          boxShadow: `0 0 8px ${C.blueBright}`,
        }}
      />
      {children}
    </span>
  )
}

function BtnGlow({ to = '/login', children, large = false }) {
  return (
    <Link
      to={to}
      className="group inline-flex items-center gap-2 transition-all rounded-full"
      style={{
        padding: large ? '15px 28px' : '11px 20px',
        fontFamily: SANS, fontSize: large ? 14.5 : 13.5, letterSpacing: '-0.005em',
        fontWeight: 600,
        color: '#fff', textDecoration: 'none',
        background: `linear-gradient(135deg, ${C.blue} 0%, ${C.blueSoft} 100%)`,
        boxShadow:
          `0 0 0 1px rgba(91,148,255,0.55), ` +
          `0 10px 36px -8px rgba(61,123,255,0.75), ` +
          `inset 0 1px 0 rgba(255,255,255,0.28)`,
      }}
      onMouseOver={(e) => {
        e.currentTarget.style.transform = 'translateY(-1px)'
        e.currentTarget.style.boxShadow =
          `0 0 0 1px rgba(91,148,255,0.75), 0 14px 44px -8px rgba(61,123,255,1), inset 0 1px 0 rgba(255,255,255,0.40)`
      }}
      onMouseOut={(e) => {
        e.currentTarget.style.transform = 'translateY(0)'
        e.currentTarget.style.boxShadow =
          `0 0 0 1px rgba(91,148,255,0.55), 0 10px 36px -8px rgba(61,123,255,0.75), inset 0 1px 0 rgba(255,255,255,0.28)`
      }}
    >
      {children}
      <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" strokeWidth={2.4} />
    </Link>
  )
}

function BtnGhost({ to = '#', children, large = false }) {
  return (
    <Link
      to={to}
      className="inline-flex items-center gap-2 transition-all rounded-full"
      style={{
        padding: large ? '15px 28px' : '11px 20px',
        fontFamily: SANS, fontSize: large ? 14.5 : 13.5, letterSpacing: '-0.005em',
        fontWeight: 500,
        color: C.ink, textDecoration: 'none',
        background: 'rgba(255,255,255,0.06)',
        border: '1px solid rgba(167,210,255,0.25)',
        backdropFilter: 'blur(10px)', WebkitBackdropFilter: 'blur(10px)',
      }}
      onMouseOver={(e) => {
        e.currentTarget.style.background   = 'rgba(255,255,255,0.12)'
        e.currentTarget.style.borderColor  = 'rgba(167,210,255,0.50)'
      }}
      onMouseOut={(e) => {
        e.currentTarget.style.background   = 'rgba(255,255,255,0.06)'
        e.currentTarget.style.borderColor  = 'rgba(167,210,255,0.25)'
      }}
    >
      {children}
    </Link>
  )
}

function Mk({ size = 14 }) {
  return (
    <span
      aria-hidden
      className="relative inline-block"
      style={{
        width: size, height: size, borderRadius: '50%',
        background: `radial-gradient(circle at 30% 30%, ${C.ice} 0%, ${C.blueBright} 35%, ${C.blue} 70%, #0E1A40 100%)`,
        boxShadow: `0 0 0 1px rgba(91,148,255,0.3), 0 0 14px rgba(91,148,255,0.6), inset 0 0 6px rgba(255,255,255,0.3)`,
      }}
    >
      <span
        aria-hidden
        className="absolute"
        style={{
          inset: 3, borderRadius: '50%',
          background: 'radial-gradient(circle at 30% 30%, rgba(255,255,255,0.5), transparent 60%)',
        }}
      />
    </span>
  )
}



// ── Sections ──────────────────────────────────────────────────────────────

function TopNav() {
  return (
    <nav
      className="fixed top-0 left-0 right-0"
      style={{
        zIndex: 50, padding: '20px 0',
        background: 'linear-gradient(180deg, rgba(2,4,12,0.82) 0%, rgba(2,4,12,0.5) 60%, rgba(2,4,12,0) 100%)',
        backdropFilter: 'blur(20px) saturate(1.2)',
        WebkitBackdropFilter: 'blur(20px) saturate(1.2)',
      }}
    >
      <div className="max-w-[1180px] mx-auto px-10 flex items-center justify-between gap-6">
        <Link
          to="/"
          className="inline-flex items-center gap-2.5"
          style={{ fontFamily: MONO, fontSize: 14, letterSpacing: '0.04em', color: C.ink, textDecoration: 'none', fontWeight: 600 }}
        >
          <Mk size={14} />
          reachmenow.app
        </Link>
        <div
          className="hidden md:flex items-center"
          style={{ gap: 6, fontFamily: SANS, fontSize: 14, letterSpacing: '-0.005em', textTransform: 'none' }}
        >
          <NavLink href="#product">Product</NavLink>
          <NavLink href="#how-it-works">How it works</NavLink>
          <NavLink href="#capabilities">Capabilities</NavLink>
          <NavLink to="/pricing">Pricing</NavLink>
        </div>
        <div className="flex items-center gap-2.5">
          <BtnGhost to="/login">Log in</BtnGhost>
          <BtnGlow  to="/login">Request access</BtnGlow>
        </div>
      </div>
    </nav>
  )
}

// Nav link with brighter base color and a subtle hover lift + underline,
// so the row of links reads as actionable instead of fading into the bg.
function NavLink({ href, to, children }) {
  const base = {
    position: 'relative',
    padding: '8px 14px',
    color: C.ink2,
    fontWeight: 500,
    textDecoration: 'none',
    borderRadius: 8,
    transition: 'color 180ms ease, background 180ms ease',
  }
  const on = (e) => {
    e.currentTarget.style.color = C.ink
    e.currentTarget.style.background = 'rgba(167,210,255,0.08)'
    const u = e.currentTarget.querySelector('[data-underline]')
    if (u) u.style.transform = 'scaleX(1)'
  }
  const off = (e) => {
    e.currentTarget.style.color = C.ink2
    e.currentTarget.style.background = 'transparent'
    const u = e.currentTarget.querySelector('[data-underline]')
    if (u) u.style.transform = 'scaleX(0)'
  }
  const Underline = (
    <span
      data-underline
      aria-hidden
      style={{
        position: 'absolute', left: 12, right: 12, bottom: 4, height: 1.5,
        background: `linear-gradient(90deg, ${C.blueBright}, ${C.ice})`,
        borderRadius: 2,
        transform: 'scaleX(0)', transformOrigin: 'left center',
        transition: 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
      }}
    />
  )
  if (to) {
    return (
      <Link to={to} style={base} onMouseOver={on} onMouseOut={off}>
        {children}{Underline}
      </Link>
    )
  }
  return (
    <a href={href} style={base} onMouseOver={on} onMouseOut={off}>
      {children}{Underline}
    </a>
  )
}


function Hero() {
  return (
    <section
      id="introduction"
      className="relative overflow-hidden flex flex-col items-center justify-center text-center"
      style={{ padding: '140px 16px 70px' }}
    >
      <div className="relative max-w-[920px] mx-auto px-4" style={{ zIndex: 3 }}>
        <div className="mb-10">
          <PillLabel>Ambient intelligence for inbound</PillLabel>
        </div>

        <h1
          className="text-balance"
          style={{
            fontFamily: SANS,
            fontWeight: 400,
            fontSize: 'clamp(38px, 5.8vw, 64px)',
            // Loosened line-height + descender padding so the "g" in
            // "closing" isn't clipped by the gradient text background.
            lineHeight: 1.15,
            letterSpacing: '-0.03em',
            marginBottom: 22,
            paddingBottom: '0.08em',
            background: 'linear-gradient(180deg, #FFFFFF 0%, #C7D6FB 60%, #8AA4D4 100%)',
            WebkitBackgroundClip: 'text',
            backgroundClip: 'text',
            color: 'transparent',
          }}
        >
          Stop <SerifSpan size="1.06em" gradient>screening</SerifSpan> leads.
          <br />
          Start <SerifSpan size="1.06em" gradient>closing</SerifSpan> deals.
        </h1>

        <div className="flex flex-wrap gap-3 justify-center items-center" style={{ marginTop: 36 }}>
          <BtnGlow  to="/login" large>request access</BtnGlow>
          <BtnGhost to="#product" large>see it speak</BtnGhost>
        </div>

        {/* URL whisper */}
        <div
          className="inline-flex items-center gap-3 mt-14"
          style={{
            padding: '10px 18px', borderRadius: 999,
            background: 'rgba(8,12,28,0.6)',
            border: '1px solid rgba(91,148,255,0.15)',
            backdropFilter: 'blur(10px)', WebkitBackdropFilter: 'blur(10px)',
            fontFamily: MONO, fontSize: 13, color: C.inkDim,
          }}
        >
          <span aria-hidden style={{
            width: 5, height: 5, borderRadius: '50%',
            background: C.cyan, boxShadow: `0 0 10px ${C.cyan}`,
            animation: 'v4PulseDot 2s ease-in-out infinite',
          }} />
          reachmenow.app / <b style={{ color: C.cyan, fontWeight: 500 }}>your-name</b>
        </div>
      </div>
    </section>
  )
}


function SerifSpan({ children, size = '1em', gradient = false }) {
  if (gradient) {
    return (
      <span
        style={{
          fontFamily: SERIF, fontStyle: 'italic', fontWeight: 400,
          fontSize: size, letterSpacing: '-0.01em',
          background: `linear-gradient(180deg, ${C.ice} 0%, ${C.blueBright} 60%, ${C.blueSoft} 100%)`,
          WebkitBackgroundClip: 'text', backgroundClip: 'text',
          color: 'transparent',
          textShadow: '0 0 60px rgba(91,148,255,0.35)',
          display: 'inline-block',
          // Give the inline-block enough line-box for italic-serif descenders
          // (the "g" in "closing", the "p" in "shipping", etc.) so the
          // gradient text-clip doesn't crop them.
          lineHeight: 1.2,
          paddingBottom: '0.08em',
        }}
      >
        {children}
      </span>
    )
  }
  return (
    <span style={{
      fontFamily: SERIF, fontStyle: 'italic', fontWeight: 400,
      fontSize: size, color: C.ice, letterSpacing: '-0.01em',
    }}>
      {children}
    </span>
  )
}


function Pause() {
  return (
    <section className="text-center" style={{ padding: '120px 16px' }}>
      <p
        className="mx-auto text-balance"
        style={{
          fontFamily: SERIF, fontStyle: 'italic', fontWeight: 400,
          fontSize: 'clamp(20px, 2.6vw, 28px)',
          lineHeight: 1.35, letterSpacing: '-0.012em',
          color: C.ink2, maxWidth: 640, opacity: 0.85,
        }}
      >
        Not every visitor deserves your{' '}
        <span style={{
          background: `linear-gradient(180deg, ${C.ice} 0%, ${C.blueBright} 100%)`,
          WebkitBackgroundClip: 'text', backgroundClip: 'text',
          color: 'transparent',
        }}>
          Tuesday afternoon.
        </span>
      </p>
    </section>
  )
}


// ── Principles (3 moments) ────────────────────────────────────────────────

function Principles() {
  return (
    <section id="how-it-works" style={{ padding: '100px 16px 60px' }}>
      <div className="text-center" style={{ marginBottom: 88 }}>
        <div style={{ marginBottom: 18 }}><PillLabel>How it works</PillLabel></div>
        <h2
          className="mx-auto text-balance"
          style={{
            fontFamily: SANS, fontWeight: 400,
            fontSize: 'clamp(28px, 4vw, 44px)',
            lineHeight: 1.1, letterSpacing: '-0.025em',
            maxWidth: 640, color: C.ink,
          }}
        >
          The link decides. <SerifSpan size="1.06em">You stay shipping.</SerifSpan>
        </h2>
      </div>

      <Moment
        n="01"
        title={<>Tell it who's <SerifSpan size="1.06em">a fit.</SerifSpan></>}
        body="Answer a few questions about who you serve. That becomes the qualifier for every visitor."
        visual={<MomentVisualCriteria />}
      />
      <Moment
        reverse
        n="02"
        title={<>One address. <SerifSpan size="1.06em">Wherever you are.</SerifSpan></>}
        body="Paste reachmenow.app/you in your bio, your DMs, your outreach. Every visitor runs through the qualifier first."
        visual={<MomentVisualUrl />}
      />
      <Moment
        n="03"
        title={<>Calendar opens for the <SerifSpan size="1.06em">right people.</SerifSpan></>}
        body={<>Qualified leads unlock your slots and book. You join with a one-minute <span style={{ color: C.ice, fontFamily: SERIF, fontStyle: 'italic' }}>brief</span> in hand.</>}
        visual={<MomentVisualCalendar />}
      />
    </section>
  )
}


function Moment({ n, title, body, visual, reverse = false }) {
  return (
    <div
      className="max-w-[1000px] mx-auto px-4 grid items-center gap-10 md:gap-16"
      style={{ gridTemplateColumns: reverse ? '1fr 1.05fr' : '1.05fr 1fr', marginBottom: 130 }}
    >
      <div className={reverse ? 'md:order-2' : ''}>
        <div style={{
          fontFamily: MONO, fontSize: 11, letterSpacing: '0.18em',
          color: C.blueBright, marginBottom: 18, textTransform: 'uppercase',
        }}>
          {n}
        </div>
        <h3
          className="text-balance"
          style={{
            fontFamily: SANS, fontWeight: 400,
            fontSize: 'clamp(24px, 3vw, 36px)',
            lineHeight: 1.1, letterSpacing: '-0.022em',
            color: C.ink, marginBottom: 16,
          }}
        >
          {title}
        </h3>
        <p style={{ fontSize: 15, color: C.ink2, lineHeight: 1.6, maxWidth: 400, fontWeight: 300 }}>
          {body}
        </p>
      </div>
      <div className={reverse ? 'md:order-1' : ''}>
        <div
          className="relative overflow-hidden"
          style={{
            aspectRatio: '1.05 / 1', borderRadius: 24,
            background: 'linear-gradient(180deg, rgba(11,18,40,0.6), rgba(7,11,26,0.4))',
            border: '1px solid rgba(91,148,255,0.12)',
            boxShadow: '0 40px 100px -40px rgba(0,0,0,0.6), inset 0 1px 0 rgba(167,210,255,0.08)',
          }}
        >
          <div aria-hidden className="absolute inset-0 pointer-events-none" style={{
            background: 'radial-gradient(ellipse 60% 50% at 50% 0%, rgba(61,123,255,0.25), transparent 60%)',
          }} />
          {visual}
        </div>
      </div>
    </div>
  )
}


// Real brand SVG logos used in the share visual. Each renders white on its
// official brand-color square so the share dialog feels like a real product.
function LogoX() {
  return (
    <svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor" aria-hidden>
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
    </svg>
  )
}
function LogoLinkedIn() {
  return (
    <svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor" aria-hidden>
      <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14zM8 17v-7H6v7h2zm-1-8.4a1.2 1.2 0 1 0 0-2.4 1.2 1.2 0 0 0 0 2.4zM18 17v-4c0-1.66-1.34-3-3-3a2.5 2.5 0 0 0-2 1V10h-2v7h2v-3.5c0-.83.67-1.5 1.5-1.5s1.5.67 1.5 1.5V17h2z"/>
    </svg>
  )
}
function LogoWhatsApp() {
  return (
    <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden>
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.149-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347zm-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884zm8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413z"/>
    </svg>
  )
}
function LogoGmail() {
  return (
    <svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor" aria-hidden>
      <path d="M22 6c0-1.1-.9-2-2-2H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6zm-2 0l-8 5-8-5h16zm0 12H4V8l8 5 8-5v10z"/>
    </svg>
  )
}

function MomentVisualUrl() {
  // Real-feeling share sheet with brand-correct icons for each channel and
  // the actual ReachMeNow mark on the link preview. The card reads as a
  // production share modal, not a placeholder.
  const channels = [
    { name: 'X',        bg: '#0F1419', Icon: LogoX,        sub: '@aayushk' },
    { name: 'LinkedIn', bg: '#0A66C2', Icon: LogoLinkedIn, sub: 'aayush-k'  },
    { name: 'WhatsApp', bg: '#25D366', Icon: LogoWhatsApp, sub: 'Status'    },
    { name: 'Gmail',    bg: '#EA4335', Icon: LogoGmail,    sub: 'Compose'   },
  ]
  return (
    <div className="absolute inset-0 p-6 flex flex-col">
      <div
        className="relative flex flex-col overflow-hidden"
        style={{
          flex: 1,
          background: 'linear-gradient(180deg, rgba(11,18,40,0.88) 0%, rgba(7,11,26,0.72) 100%)',
          border: '1px solid rgba(91,148,255,0.28)',
          borderRadius: 12,
          backdropFilter: 'blur(14px)', WebkitBackdropFilter: 'blur(14px)',
          boxShadow:
            'inset 0 1px 0 rgba(167,210,255,0.14), ' +
            '0 18px 40px -16px rgba(0,0,0,0.55)',
        }}
      >
        <MockChrome title="share · your link" badge="public" />

        {/* Card-only noise texture */}
        <div
          aria-hidden
          className="absolute inset-0 pointer-events-none"
          style={{
            opacity: 0.08, mixBlendMode: 'overlay',
            backgroundImage: CARD_NOISE_URL,
            borderRadius: 12,
          }}
        />

        <div className="relative flex-1 flex flex-col justify-center gap-4 px-5 py-4">
          {/* Link preview row — uses the actual ReachMeNow logo so the
              dialog reads as the user's own branded link, not a placeholder. */}
          <div>
            <div style={fieldLabelStyle}>Your link</div>
            <div
              className="flex items-center gap-2.5 mt-2"
              style={{
                padding: 8, borderRadius: 10,
                background: 'rgba(91,148,255,0.08)',
                border: '1px solid rgba(91,148,255,0.30)',
                boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.04)',
              }}
            >
              <span
                style={{
                  width: 28, height: 28, borderRadius: 7,
                  background: '#FFFFFF',
                  boxShadow: '0 2px 6px rgba(0,0,0,0.25), inset 0 0 0 1px rgba(91,148,255,0.20)',
                  display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                  overflow: 'hidden', flexShrink: 0,
                }}
              >
                <img
                  src="/logo.png"
                  alt=""
                  draggable={false}
                  style={{ width: '85%', height: '85%', objectFit: 'contain' }}
                />
              </span>
              <span style={{
                fontFamily: MONO, fontSize: 13, color: C.inkDim, flex: 1,
                whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
              }}>
                reachmenow.app/
                <span style={{
                  background: `linear-gradient(180deg, ${C.ice}, ${C.blueBright})`,
                  WebkitBackgroundClip: 'text', backgroundClip: 'text',
                  color: 'transparent', fontWeight: 600,
                }}>
                  aayush
                </span>
              </span>
              <span
                style={{
                  padding: '6px 12px', borderRadius: 7,
                  fontFamily: MONO, fontSize: 11, color: '#FFFFFF', fontWeight: 600,
                  background: `linear-gradient(135deg, ${C.blue} 0%, ${C.blueSoft} 100%)`,
                  border: '1px solid rgba(91,212,255,0.50)',
                  boxShadow: '0 0 12px rgba(61,123,255,0.45)',
                  letterSpacing: '0.04em', textTransform: 'uppercase',
                  flexShrink: 0,
                }}
              >
                Copy
              </span>
            </div>
          </div>

          {/* Two-column: real-brand channel grid + QR card */}
          <div className="flex gap-3">
            <div className="flex-1">
              <div style={fieldLabelStyle}>Share to</div>
              <div className="grid grid-cols-2 gap-1.5 mt-2">
                {channels.map((ch) => {
                  const Icon = ch.Icon
                  return (
                    <div
                      key={ch.name}
                      className="flex items-center gap-2"
                      style={{
                        padding: '7px 9px', borderRadius: 8,
                        background: 'rgba(91,148,255,0.06)',
                        border: '1px solid rgba(91,148,255,0.22)',
                      }}
                    >
                      <span
                        aria-hidden
                        className="inline-flex items-center justify-center shrink-0"
                        style={{
                          width: 22, height: 22, borderRadius: 6,
                          background: ch.bg,
                          color: '#FFFFFF',
                          boxShadow: '0 2px 6px rgba(0,0,0,0.35), inset 0 1px 0 rgba(255,255,255,0.14)',
                        }}
                      >
                        <Icon />
                      </span>
                      <span className="flex flex-col" style={{ lineHeight: 1.15, minWidth: 0 }}>
                        <span style={{ fontFamily: SANS, fontSize: 11, color: C.ice, fontWeight: 500 }}>
                          {ch.name}
                        </span>
                        <span style={{
                          fontFamily: MONO, fontSize: 9, color: C.inkFaint,
                          whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                        }}>
                          {ch.sub}
                        </span>
                      </span>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* QR code mock — denser pattern so it reads as a real QR */}
            <div className="flex flex-col items-center">
              <div style={fieldLabelStyle}>QR</div>
              <div
                className="relative mt-2"
                style={{
                  width: 80, height: 80, borderRadius: 8, padding: 5,
                  background: '#FFFFFF',
                  boxShadow: '0 4px 16px -4px rgba(91,148,255,0.45), inset 0 0 0 1px rgba(15,20,40,0.06)',
                }}
              >
                <QrPattern />
              </div>
            </div>
          </div>
        </div>

        {/* Footer: live indicator + visit count */}
        <div
          className="relative flex items-center justify-between px-5 py-3"
          style={{ borderTop: '1px solid rgba(91,148,255,0.18)' }}
        >
          <span className="inline-flex items-center gap-2" style={{ fontFamily: MONO, fontSize: 10, color: C.cyan }}>
            <span style={{
              width: 5, height: 5, borderRadius: 999, background: C.cyan,
              boxShadow: `0 0 8px ${C.cyan}`,
              animation: 'v4PulseDot 2s ease-in-out infinite',
            }} />
            live · public
          </span>
          <span style={{ fontFamily: MONO, fontSize: 10, color: C.inkDim }}>
            2,341 visits this month
          </span>
        </div>
      </div>
    </div>
  )
}

// Pseudo-QR pattern. Dense matrix of small squares with the three corner
// finder marks. Generated deterministically so it always looks the same.
function QrPattern() {
  const N = 17
  const cells = []
  // Three corner finder squares
  const isFinder = (x, y) => {
    const corners = [[0, 0], [N - 7, 0], [0, N - 7]]
    return corners.some(([cx, cy]) => x >= cx && x < cx + 7 && y >= cy && y < cy + 7)
  }
  const isFinderRing = (x, y) => {
    const corners = [[0, 0], [N - 7, 0], [0, N - 7]]
    return corners.some(([cx, cy]) => {
      const lx = x - cx, ly = y - cy
      if (lx < 0 || lx > 6 || ly < 0 || ly > 6) return false
      // outer 7×7 minus inner 3×3 ring
      const inOuter = (lx === 0 || lx === 6 || ly === 0 || ly === 6)
      const inInner = (lx >= 2 && lx <= 4 && ly >= 2 && ly <= 4)
      return inOuter || inInner
    })
  }
  // Deterministic data cells (no Math.random so SSR/build is stable)
  const dataOn = (x, y) => ((x * 31 + y * 17 + x * y) % 7) < 3
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      let on
      if (isFinder(x, y)) on = isFinderRing(x, y)
      else on = dataOn(x, y)
      if (on) cells.push(<rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" />)
    }
  }
  return (
    <svg viewBox={`0 0 ${N} ${N}`} width="100%" height="100%" shapeRendering="crispEdges" fill="#0B1228">
      {cells}
    </svg>
  )
}


// Browser-window chrome (3 traffic dots + brand mark + title bar). Used at
// the top of each product-mockup visual so the cards read as real app
// screenshots, with the actual ReachMeNow logo carrying brand identity.
function MockChrome({ title, badge }) {
  return (
    <div
      className="relative flex items-center justify-center px-3 py-2"
      style={{
        background: 'rgba(11,18,40,0.55)',
        borderBottom: '1px solid rgba(91,148,255,0.18)',
        minHeight: 34,
      }}
    >
      <div className="absolute left-3 flex items-center gap-2">
        <span className="flex items-center gap-1">
          <span style={{ width: 8, height: 8, borderRadius: 999, background: '#FB7185' }} />
          <span style={{ width: 8, height: 8, borderRadius: 999, background: '#FBBF24' }} />
          <span style={{ width: 8, height: 8, borderRadius: 999, background: '#34D399' }} />
        </span>
        <span
          className="inline-flex items-center justify-center"
          style={{
            width: 18, height: 18, borderRadius: 5,
            background: '#FFFFFF',
            boxShadow: '0 1px 3px rgba(0,0,0,0.30), inset 0 0 0 1px rgba(91,148,255,0.20)',
            overflow: 'hidden',
            marginLeft: 4,
          }}
        >
          <img
            src="/logo.png"
            alt=""
            draggable={false}
            style={{ width: '85%', height: '85%', objectFit: 'contain' }}
          />
        </span>
      </div>
      <span style={{ fontFamily: MONO, fontSize: 11, color: C.ice, letterSpacing: '0.06em' }}>
        {title}
      </span>
      {badge && (
        <span
          className="absolute right-3"
          style={{
            fontFamily: MONO, fontSize: 9, color: C.blueBright, fontWeight: 600,
            letterSpacing: '0.16em', textTransform: 'uppercase',
            padding: '2px 7px', borderRadius: 999,
            background: 'rgba(91,148,255,0.12)',
            border: '1px solid rgba(91,148,255,0.30)',
          }}
        >
          {badge}
        </span>
      )}
    </div>
  )
}

function MomentVisualCriteria() {
  // Polished settings/wizard panel. Looks like an actual onboarding screen
  // from a real product, not a placeholder card.
  const stages = ['Pre-seed', 'Seed', 'A', 'B', 'C', 'D+']
  const stageActive = [2, 3, 4] // Series A, B, C
  const industries = ['B2B SaaS', 'Fintech', 'DevTools', 'Consumer']
  return (
    <div className="absolute inset-0 p-6 flex flex-col">
      <div
        className="relative flex flex-col overflow-hidden"
        style={{
          flex: 1,
          background: 'linear-gradient(180deg, rgba(11,18,40,0.85) 0%, rgba(7,11,26,0.65) 100%)',
          border: '1px solid rgba(91,148,255,0.28)',
          borderRadius: 12,
          backdropFilter: 'blur(14px)', WebkitBackdropFilter: 'blur(14px)',
          boxShadow:
            'inset 0 1px 0 rgba(167,210,255,0.14), ' +
            '0 18px 40px -16px rgba(0,0,0,0.55)',
        }}
      >
        <MockChrome title="qualification · setup" badge="step 1 of 3" />

        {/* Card-only noise texture */}
        <div
          aria-hidden
          className="absolute inset-0 pointer-events-none"
          style={{
            opacity: 0.08, mixBlendMode: 'overlay',
            backgroundImage: CARD_NOISE_URL,
            borderRadius: 12,
          }}
        />

        <div className="relative flex-1 flex flex-col justify-center gap-4 px-5 py-4">
          {/* Stage: segmented tabs */}
          <div>
            <div style={fieldLabelStyle}>Stage</div>
            <div className="flex gap-1.5 mt-2">
              {stages.map((s, i) => {
                const on = stageActive.includes(i)
                return (
                  <span
                    key={s}
                    style={{
                      padding: '5px 10px', borderRadius: 6,
                      fontFamily: MONO, fontSize: 11, letterSpacing: '0.03em',
                      color: on ? '#FFFFFF' : C.inkDim,
                      background: on
                        ? 'linear-gradient(180deg, rgba(91,212,255,0.30), rgba(61,123,255,0.18))'
                        : 'rgba(91,148,255,0.06)',
                      border: on
                        ? '1px solid rgba(91,212,255,0.55)'
                        : '1px solid rgba(91,148,255,0.20)',
                      boxShadow: on ? '0 0 10px rgba(91,212,255,0.30)' : 'none',
                      fontWeight: on ? 600 : 400,
                    }}
                  >
                    {s}
                  </span>
                )
              })}
            </div>
          </div>

          {/* Team size: stepper */}
          <div className="flex items-center justify-between gap-3">
            <span style={fieldLabelStyle}>Team size</span>
            <div
              className="inline-flex items-center"
              style={{
                background: 'rgba(91,148,255,0.06)',
                border: '1px solid rgba(91,148,255,0.30)',
                borderRadius: 6, overflow: 'hidden',
              }}
            >
              <span style={stepBtnStyle}>−</span>
              <span style={{
                padding: '5px 14px', fontFamily: MONO, fontSize: 12,
                color: '#FFFFFF', minWidth: 70, textAlign: 'center',
                borderLeft: '1px solid rgba(91,148,255,0.20)',
                borderRight: '1px solid rgba(91,148,255,0.20)',
              }}>
                ≥ 15
              </span>
              <span style={stepBtnStyle}>+</span>
            </div>
          </div>

          {/* Budget: slider */}
          <div>
            <div className="flex justify-between items-center">
              <span style={fieldLabelStyle}>Budget</span>
              <span style={{
                fontFamily: MONO, fontSize: 11, color: C.cyan, fontWeight: 600,
                padding: '2px 8px', borderRadius: 4,
                background: 'rgba(91,212,255,0.12)',
                border: '1px solid rgba(91,212,255,0.35)',
              }}>
                $5k+ per mo
              </span>
            </div>
            <div
              className="relative mt-2"
              style={{ height: 6, borderRadius: 999, background: 'rgba(91,148,255,0.10)' }}
            >
              <div
                className="absolute top-0 bottom-0 left-0"
                style={{
                  width: '52%', borderRadius: 999,
                  background: `linear-gradient(90deg, ${C.cyan}, ${C.blueBright})`,
                  boxShadow: `0 0 10px rgba(91,212,255,0.55)`,
                }}
              />
              <span
                className="absolute"
                style={{
                  left: 'calc(52% - 7px)', top: -4, width: 14, height: 14,
                  borderRadius: 999, background: '#FFFFFF',
                  boxShadow:
                    '0 0 0 3px rgba(91,212,255,0.30), ' +
                    '0 4px 10px rgba(0,0,0,0.5)',
                }}
              />
            </div>
          </div>

          {/* Industries: chip multi-select */}
          <div>
            <div style={fieldLabelStyle}>Industries</div>
            <div className="flex flex-wrap gap-1.5 mt-2">
              {industries.map((it, i) => {
                const on = i === 0
                return (
                  <span
                    key={it}
                    style={{
                      padding: '5px 10px', borderRadius: 999,
                      fontFamily: MONO, fontSize: 11,
                      color: on ? C.cyan : C.inkDim,
                      background: on
                        ? 'rgba(91,212,255,0.14)'
                        : 'rgba(91,148,255,0.04)',
                      border: on
                        ? '1px solid rgba(91,212,255,0.45)'
                        : '1px solid rgba(91,148,255,0.18)',
                      fontWeight: on ? 600 : 400,
                    }}
                  >
                    {on && '✓ '}{it}
                  </span>
                )
              })}
            </div>
          </div>
        </div>

        {/* Footer with Save button */}
        <div
          className="relative flex items-center justify-between px-5 py-3"
          style={{ borderTop: '1px solid rgba(91,148,255,0.18)' }}
        >
          <span style={{ fontFamily: MONO, fontSize: 10, color: C.inkDim }}>
            4 fields · auto-saved
          </span>
          <span
            style={{
              padding: '6px 14px', borderRadius: 6,
              fontFamily: MONO, fontSize: 11, color: '#FFFFFF', fontWeight: 600,
              background: `linear-gradient(135deg, ${C.blue} 0%, ${C.blueSoft} 100%)`,
              border: '1px solid rgba(91,212,255,0.55)',
              boxShadow:
                '0 0 0 1px rgba(91,148,255,0.30), ' +
                '0 6px 20px -6px rgba(61,123,255,0.65)',
              letterSpacing: '0.02em',
            }}
          >
            Save criteria →
          </span>
        </div>
      </div>
    </div>
  )
}
const fieldLabelStyle = {
  fontFamily: MONO, fontSize: 10, color: C.blueBright,
  letterSpacing: '0.14em', textTransform: 'uppercase', fontWeight: 600,
}
const stepBtnStyle = {
  padding: '5px 11px', fontFamily: MONO, fontSize: 13,
  color: C.ice, fontWeight: 500, cursor: 'default',
}


function MomentVisualCalendar() {
  // Week-view calendar with a single booked slot. Floating brief popover
  // hovers over the booked cell showing why the lead qualified.
  const days = ['MON', 'TUE', 'WED', 'THU', 'FRI']
  const times = ['10', '11', '14', '15']
  // Cell state: 'open' | 'declined' | 'booked'
  const grid = {
    '10-0': 'open',     '10-1': 'declined', '10-2': 'open',     '10-3': 'open',     '10-4': 'declined',
    '11-0': 'declined', '11-1': 'open',     '11-2': 'declined', '11-3': 'open',     '11-4': 'open',
    '14-0': 'declined', '14-1': 'booked',   '14-2': 'open',     '14-3': 'declined', '14-4': 'open',
    '15-0': 'open',     '15-1': 'open',     '15-2': 'declined', '15-3': 'open',     '15-4': 'declined',
  }

  return (
    <div className="absolute inset-0 p-6 flex flex-col">
      <div
        className="relative flex flex-col overflow-hidden"
        style={{
          flex: 1,
          background: 'linear-gradient(180deg, rgba(11,18,40,0.85) 0%, rgba(7,11,26,0.65) 100%)',
          border: '1px solid rgba(91,148,255,0.28)',
          borderRadius: 12,
          backdropFilter: 'blur(14px)', WebkitBackdropFilter: 'blur(14px)',
          boxShadow:
            'inset 0 1px 0 rgba(167,210,255,0.14), ' +
            '0 18px 40px -16px rgba(0,0,0,0.55)',
        }}
      >
        <MockChrome title="calendar · this week" badge="1 booked" />

        {/* Emerald mesh behind the booked cell */}
        <div
          aria-hidden
          className="absolute pointer-events-none"
          style={{
            top: '54%', left: '24%', width: 150, height: 150,
            background:
              'radial-gradient(circle at center, rgba(52,211,153,0.22) 0%, transparent 60%)',
            filter: 'blur(22px)',
          }}
        />

        {/* Card-only noise texture */}
        <div
          aria-hidden
          className="absolute inset-0 pointer-events-none"
          style={{
            opacity: 0.08, mixBlendMode: 'overlay',
            backgroundImage: CARD_NOISE_URL,
            borderRadius: 12,
          }}
        />

        <div className="relative flex-1 flex flex-col gap-2 px-5 py-4">
          {/* Day header row */}
          <div
            className="grid"
            style={{ gridTemplateColumns: '28px repeat(5, 1fr)', gap: 6 }}
          >
            <span />
            {days.map((d, i) => (
              <span
                key={d}
                className="text-center"
                style={{
                  fontFamily: MONO, fontSize: 10, fontWeight: 600,
                  color: i === 1 ? C.cyan : C.inkDim,
                  letterSpacing: '0.12em',
                }}
              >
                {d}
              </span>
            ))}
          </div>

          {/* Time rows */}
          {times.map((t) => (
            <div
              key={t}
              className="grid"
              style={{ gridTemplateColumns: '28px repeat(5, 1fr)', gap: 6 }}
            >
              <span
                style={{
                  fontFamily: MONO, fontSize: 10, color: C.inkFaint,
                  alignSelf: 'center', textAlign: 'right',
                }}
              >
                {t}
              </span>
              {days.map((_, i) => {
                const state = grid[`${t}-${i}`]
                if (state === 'booked') {
                  return (
                    <div
                      key={i}
                      className="relative flex items-center justify-center"
                      style={{
                        height: 26, borderRadius: 6,
                        background: 'linear-gradient(135deg, rgba(52,211,153,0.34) 0%, rgba(91,212,255,0.22) 100%)',
                        border: '1px solid rgba(52,211,153,0.65)',
                        boxShadow:
                          '0 0 22px rgba(52,211,153,0.50), ' +
                          'inset 0 1px 0 rgba(255,255,255,0.14)',
                        fontFamily: MONO, fontSize: 9, color: '#FFFFFF', fontWeight: 600,
                        letterSpacing: '0.04em',
                      }}
                    >
                      <span style={{ color: C.emerald, marginRight: 3 }}>★</span>
                      Sarah K
                    </div>
                  )
                }
                if (state === 'open') {
                  return (
                    <div
                      key={i}
                      style={{
                        height: 26, borderRadius: 6,
                        background: 'rgba(91,148,255,0.06)',
                        border: '1px dashed rgba(91,148,255,0.28)',
                      }}
                    />
                  )
                }
                // declined
                return (
                  <div
                    key={i}
                    style={{
                      height: 26, borderRadius: 6,
                      background: 'rgba(91,148,255,0.02)',
                      border: '1px solid rgba(91,148,255,0.10)',
                      opacity: 0.5,
                    }}
                  />
                )
              })}
            </div>
          ))}

          {/* Floating brief popover for the booked slot */}
          <div
            className="absolute"
            style={{
              right: 14, bottom: 64, width: 200,
              padding: '10px 12px', borderRadius: 10,
              background: 'linear-gradient(180deg, rgba(11,18,40,0.92), rgba(7,11,26,0.92))',
              border: '1px solid rgba(52,211,153,0.45)',
              boxShadow:
                '0 0 24px rgba(52,211,153,0.30), ' +
                '0 10px 24px -8px rgba(0,0,0,0.65)',
              backdropFilter: 'blur(12px)',
            }}
          >
            <div className="flex items-center gap-2 mb-1.5">
              <span
                style={{
                  width: 6, height: 6, borderRadius: 999, background: C.emerald,
                  boxShadow: `0 0 8px ${C.emerald}`,
                }}
              />
              <span style={{ fontFamily: MONO, fontSize: 10, fontWeight: 600, color: C.emerald, letterSpacing: '0.10em', textTransform: 'uppercase' }}>
                Brief · Sarah K
              </span>
            </div>
            <p style={{ fontSize: 11, color: C.ink2, lineHeight: 1.5 }}>
              Series B SaaS · 40 reps · <span style={{ color: '#FFFFFF', fontWeight: 500 }}>$24K per qtr</span> · this quarter.
            </p>
            <div className="mt-2 flex items-center gap-1.5" style={{ fontFamily: MONO, fontSize: 9.5, color: C.cyan, letterSpacing: '0.08em' }}>
              <span>QUALIFIED 4 of 4</span>
              <span style={{ color: C.inkFaint }}>·</span>
              <span style={{ color: C.inkDim }}>14:00 · 30 min</span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div
          className="relative flex items-center justify-between px-5 py-3"
          style={{ borderTop: '1px solid rgba(91,148,255,0.18)' }}
        >
          <span style={{ fontFamily: MONO, fontSize: 10, color: C.inkDim }}>
            tue · may 13
          </span>
          <span style={{ fontFamily: MONO, fontSize: 10, color: C.inkDim }}>
            <b style={{ color: C.emerald, fontWeight: 600 }}>1</b> booked · 6 declined
          </span>
        </div>
      </div>
    </div>
  )
}


// ── Capabilities ──────────────────────────────────────────────────────────

function Capabilities() {
  const rows = [
    { n: '01', title: <SerifSpan size="1.08em">Voice</SerifSpan>,                                  d: 'Your tone. Twenty-three languages.' },
    { n: '02', title: <>Always <SerifSpan size="1.08em">awake</SerifSpan></>,                      d: 'Replies under thirty seconds. Any hour.' },
    { n: '03', title: <>Calendar <SerifSpan size="1.08em">discretion</SerifSpan></>,               d: 'Unlocks only on a real match.' },
    { n: '04', title: <>Lead <SerifSpan size="1.08em">discovery</SerifSpan></>,                    d: 'Finds the right people. Sends them your link.' },
    { n: '05', title: <><SerifSpan size="1.08em">Brief</SerifSpan> on arrival</>,                  d: 'Transcript, match, one-line why. Straight to your inbox.' },
    { n: '06', title: <>CRM <SerifSpan size="1.08em">sympatico</SerifSpan></>,                     d: 'Salesforce, HubSpot, Attio, Pipedrive. Webhooks for the rest.' },
  ]
  return (
    <section id="capabilities" style={{ padding: '90px 16px 140px' }}>
      <div className="max-w-[1080px] mx-auto px-4">
        <div className="text-center" style={{ marginBottom: 56 }}>
          <div style={{ marginBottom: 18 }}><PillLabel>Quietly capable</PillLabel></div>
          <h2
            className="mx-auto text-balance"
            style={{
              fontFamily: SANS, fontWeight: 400,
              fontSize: 'clamp(28px, 4vw, 44px)',
              lineHeight: 1.1, letterSpacing: '-0.025em',
              maxWidth: 640, color: C.ink,
            }}
          >
            What the link can do <SerifSpan size="1.06em">while you sleep.</SerifSpan>
          </h2>
        </div>

        <div
          className="max-w-[1000px] mx-auto"
          style={{ borderTop: '1px solid rgba(91,148,255,0.10)' }}
        >
          {rows.map((r) => (
            <div
              key={r.n}
              className="grid items-center transition-all"
              style={{
                gridTemplateColumns: '60px 1fr 1.6fr',
                gap: 24, padding: '22px 20px',
                borderBottom: '1px solid rgba(91,148,255,0.10)',
              }}
              onMouseOver={(e) => { e.currentTarget.style.background = 'rgba(91,148,255,0.03)' }}
              onMouseOut={(e) =>  { e.currentTarget.style.background = 'transparent' }}
            >
              <div style={{
                fontFamily: MONO, fontSize: 11, color: C.blueBright,
                letterSpacing: '0.14em', textTransform: 'uppercase',
              }}>
                {r.n}
              </div>
              <div style={{
                fontFamily: SANS, fontSize: 'clamp(16px, 1.5vw, 18px)',
                fontWeight: 400, letterSpacing: '-0.015em', color: C.ink,
              }}>
                {r.title}
              </div>
              <div style={{ fontSize: 14, color: C.inkDim, lineHeight: 1.55, maxWidth: 440, fontWeight: 300 }}>
                {r.d}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}


// ── Closing ───────────────────────────────────────────────────────────────

function Closing() {
  return (
    <section
      className="relative overflow-hidden flex flex-col items-center justify-center text-center"
      style={{ padding: '110px 16px 130px' }}
    >
      {/* Concentrated soft radial glow behind the CTA — large blur radius,
          low opacity. Reinforces the bottom-center bloom from the
          cinematic transition system. */}
      <div
        aria-hidden
        className="absolute pointer-events-none"
        style={{
          left: '50%', bottom: 60, transform: 'translateX(-50%)',
          width: 'min(720px, 90vw)', height: 360,
          background: 'radial-gradient(circle at 50% 60%, rgba(100,160,255,0.20) 0%, rgba(70,130,255,0.10) 35%, transparent 70%)',
          filter: 'blur(80px)',
          zIndex: 0,
        }}
      />
      <div className="relative max-w-[720px] mx-auto px-4" style={{ zIndex: 3 }}>
        <div style={{ marginBottom: 22 }}><PillLabel>Open invitation</PillLabel></div>
        <h2
          className="text-balance"
          style={{
            fontFamily: SANS, fontWeight: 400,
            fontSize: 'clamp(34px, 5vw, 56px)',
            lineHeight: 1.08, letterSpacing: '-0.028em',
            marginBottom: 18,
            background: 'linear-gradient(180deg, #FFFFFF 0%, #C7D6FB 60%, #8AA4D4 100%)',
            WebkitBackgroundClip: 'text', backgroundClip: 'text',
            color: 'transparent',
          }}
        >
          Be <SerifSpan size="1.06em" gradient>reachable.</SerifSpan>
          <br />
          Get <SerifSpan size="1.06em" gradient>booked.</SerifSpan>
        </h2>
        <p className="mx-auto" style={{ fontSize: 16, color: C.ink2, maxWidth: 380, lineHeight: 1.55, fontWeight: 300, marginBottom: 32 }}>
          Ninety seconds of setup. Free forever.
        </p>
        <div className="flex flex-wrap gap-3 justify-center items-center">
          <BtnGlow  to="/login" large>Request access</BtnGlow>
          <BtnGhost to="#"      large>Watch a demo</BtnGhost>
        </div>
      </div>
    </section>
  )
}


// ── Trusted by (logo strip) ──────────────────────────────────────────────

const TRUSTED = [
  { name: 'Sequoia',      font: 'serif' },
  { name: 'Y Combinator', font: 'sans'  },
  { name: 'a16z',         font: 'sans'  },
  { name: 'Notion',       font: 'sans'  },
  { name: 'Linear',       font: 'sans'  },
]

function TrustedBy() {
  return (
    <section style={{ padding: '40px 16px 24px' }}>
      <div className="max-w-[1000px] mx-auto px-4">
        <p
          className="text-center mb-6"
          style={{
            fontFamily: MONO, fontSize: 11, color: C.inkFaint,
            letterSpacing: '0.22em', fontWeight: 500, textTransform: 'uppercase',
          }}
        >
          Trusted by professionals from
        </p>
        <div className="flex items-center justify-center gap-x-10 md:gap-x-14 gap-y-3 flex-wrap" style={{ opacity: 0.65 }}>
          {TRUSTED.map((l) => (
            <span
              key={l.name}
              style={{
                color: C.ink2, fontSize: 18, fontWeight: 600, letterSpacing: '-0.02em',
                fontFamily: l.font === 'serif' ? SERIF : SANS,
                fontStyle:  l.font === 'serif' ? 'italic' : 'normal',
              }}
            >
              {l.name}
            </span>
          ))}
        </div>
      </div>
    </section>
  )
}


// ── What is ReachMeNow ────────────────────────────────────────────────────

function WhatIs() {
  return (
    <section id="product" style={{ padding: '80px 16px 40px' }}>
      <div className="max-w-[1080px] mx-auto px-4">
        {/* Equal 6/6 split so the vertical divider sits exactly at the
            centre of the row (the 5/7 split made it look 8% off). */}
        <div className="grid grid-cols-1 md:grid-cols-2 items-start gap-8 md:gap-12">
          {/* Left: pill + serif heading */}
          <div>
            <div style={{ marginBottom: 18 }}><PillLabel>Meet ReachMeNow</PillLabel></div>
            <h2
              className="text-balance"
              style={{
                fontFamily: SANS, fontWeight: 400,
                fontSize: 'clamp(28px, 4vw, 44px)',
                lineHeight: 1.1, letterSpacing: '-0.025em',
                color: C.ink,
                background: 'linear-gradient(180deg, #FFFFFF 0%, #C7D6FB 60%, #8AA4D4 100%)',
                WebkitBackgroundClip: 'text', backgroundClip: 'text',
              }}
            >
              What is <SerifSpan size="1.06em" gradient>ReachMeNow?</SerifSpan>
            </h2>
          </div>

          {/* Right: paragraph */}
          <div className="md:pl-12 md:border-l" style={{ borderColor: 'rgba(91,148,255,0.10)' }}>
            <p
              className="text-balance"
              style={{ fontSize: 17, color: C.ink2, lineHeight: 1.65, fontWeight: 300, maxWidth: 520 }}
            >
              A sales agent that lives on your link. Only the right visitors reach your calendar.
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}


// ── Showcase (product screenshot) ─────────────────────────────────────────

function Showcase() {
  // Cinematic "grows in" reveal: when the image stage enters the viewport,
  // it scales from 0.92 → 1, lifts from 28px → 0, and fades from 0 → 1.
  // Halos pulse a touch stronger on first appear and settle.
  const stageRef = useRef(null)
  const [revealed, setRevealed] = useState(false)

  useEffect(() => {
    const el = stageRef.current
    if (!el) return
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            setRevealed(true)
            io.unobserve(e.target)
          }
        })
      },
      { threshold: 0.18, rootMargin: '0px 0px -10% 0px' }
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  return (
    <section id="showcase" className="relative" style={{ padding: '60px 16px 100px' }}>
      <div className="max-w-[1080px] mx-auto px-4 relative">
        {/* Section heading */}
        <div className="text-center" style={{ marginBottom: 48 }}>
          <div style={{ marginBottom: 14 }}><PillLabel>In motion</PillLabel></div>
          <h2
            className="mx-auto text-balance"
            style={{
              fontFamily: SANS, fontWeight: 400,
              fontSize: 'clamp(24px, 3.4vw, 36px)',
              lineHeight: 1.12, letterSpacing: '-0.022em',
              maxWidth: 560, color: C.ink,
            }}
          >
            Watch it qualify a Series B SaaS, <SerifSpan size="1.06em">in real time.</SerifSpan>
          </h2>
        </div>

        {/* Image stage */}
        <div
          ref={stageRef}
          className="relative mx-auto"
          style={{
            maxWidth: 820,
            opacity: revealed ? 1 : 0,
            transform: revealed
              ? 'translateY(0) scale(1)'
              : 'translateY(28px) scale(0.92)',
            transition:
              'opacity 1100ms cubic-bezier(0.2, 0.7, 0.3, 1), ' +
              'transform 1100ms cubic-bezier(0.2, 0.7, 0.3, 1)',
            willChange: 'opacity, transform',
          }}
        >
          {/* Centered cobalt pedestal glow.
              Intensifies on first reveal then settles to the ambient loop. */}
          <div
            aria-hidden
            className="absolute pointer-events-none"
            style={{
              inset: '-14% -10% -20% -10%',
              background:
                'radial-gradient(ellipse 55% 55% at 50% 55%, rgba(61,123,255,0.32), transparent 65%)',
              filter: 'blur(60px)',
              animation: 'v4Atmosphere 18s ease-in-out infinite alternate',
              opacity: revealed ? 1 : 0,
              transition: 'opacity 1500ms cubic-bezier(0.2, 0.7, 0.3, 1)',
              zIndex: 0,
            }}
          />
          {/* Centered cyan crown above */}
          <div
            aria-hidden
            className="absolute pointer-events-none"
            style={{
              top: '-18%', left: '50%', transform: 'translateX(-50%)',
              width: '70%', height: 200,
              background:
                'radial-gradient(ellipse 60% 60% at 50% 50%, rgba(91,212,255,0.22) 0%, rgba(91,212,255,0) 65%)',
              filter: 'blur(50px)',
              opacity: revealed ? 1 : 0,
              transition: 'opacity 1500ms cubic-bezier(0.2, 0.7, 0.3, 1) 100ms',
              zIndex: 0,
            }}
          />

          {/* Depth/glass cards removed — the simulation now blends into the
              page background rather than sitting in a framed window. */}

          {/* Frameless simulation — no bezel, no border. The simulation's
              own warm-cream background sits flush against the page so the
              eye reads it as content, not a windowed card. */}
          <div
            className="relative overflow-hidden"
            style={{
              zIndex: 2,
              borderRadius: 0,
              border: 'none',
              background: 'transparent',
              boxShadow: 'none',
            }}
          >
            <ShowcaseVideo />
          </div>

          {/* Floor reflection beneath the image */}
          <div
            aria-hidden
            className="absolute pointer-events-none"
            style={{
              left: '8%', right: '8%', bottom: -28, height: 36,
              background:
                'radial-gradient(ellipse 60% 100% at 50% 0%, rgba(91,148,255,0.30), transparent 75%)',
              filter: 'blur(14px)',
              zIndex: 1,
            }}
          />
          {/* Soft contact shadow */}
          <div
            aria-hidden
            className="absolute pointer-events-none"
            style={{
              left: 0, right: 0, bottom: -2, height: 64,
              background: 'linear-gradient(180deg, transparent, rgba(2,4,12,0.92))',
              zIndex: 3,
            }}
          />
        </div>

        {/* Caption row */}
        <p
          className="text-center mx-auto mt-10"
          style={{
            fontFamily: MONO, fontSize: 11, color: C.inkFaint,
            letterSpacing: '0.18em', textTransform: 'uppercase', maxWidth: 640,
          }}
        >
          Listens · scores · unlocks the calendar at 4/4
        </p>
      </div>
    </section>
  )
}


// ── Showcase video / live simulation player ──────────────────────────────
//
// While paused, shows a poster image and a cobalt play button.
// On click, mounts an iframe of /sim/chat — the actual SimChat simulation
// auto-runs (it has its own auto-loop on mount). The iframe carries its own
// dark cobalt background, so it sits seamlessly inside this frame.

function ShowcaseVideo() {
  const [playing, setPlaying] = useState(false)

  return (
    <>
      {/* Paused: poster image with the cobalt overlays */}
      {!playing && (
        <>
          <img
            src="/v4-conversation-showcase.png"
            alt="ReachMeNow AI qualifying a Series B SaaS lead end-to-end"
            className="block w-full h-auto"
            draggable={false}
            style={{ display: 'block' }}
          />
          {/* Soft top spotlight */}
          <div
            aria-hidden
            className="absolute pointer-events-none"
            style={{
              top: 0, left: 0, right: 0, height: '55%',
              background:
                'radial-gradient(ellipse 70% 80% at 50% 0%, rgba(167,210,255,0.12), transparent 65%)',
              mixBlendMode: 'screen',
            }}
          />
          {/* Bottom dissolves into cobalt canvas */}
          <div
            aria-hidden
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'linear-gradient(180deg, rgba(2,4,12,0) 68%, rgba(2,4,12,0.45) 100%)',
            }}
          />
          {/* Dim wash so the play button reads against the bright poster */}
          <div
            aria-hidden
            className="absolute inset-0 pointer-events-none"
            style={{ background: 'rgba(2,4,12,0.18)' }}
          />
        </>
      )}

      {/* Playing: the live SimChat simulation, iframed in place. It owns its
          own loop and resets every ~60s. */}
      {playing && (
        <iframe
          src="/sim/chat"
          title="ReachMeNow live qualification simulation"
          className="block w-full"
          style={{
            display: 'block', aspectRatio: '16 / 10',
            border: 0, background: '#02040C',
          }}
        />
      )}

      {/* Play button overlay. Fades out and de-activates when playing. */}
      <button
        onClick={() => setPlaying((p) => !p)}
        aria-label={playing ? 'Stop demo' : 'Play demo'}
        className="absolute inline-flex items-center justify-center"
        style={{
          top: '50%', left: '50%', transform: 'translate(-50%, -50%)',
          width: 88, height: 88, borderRadius: '50%',
          background: 'linear-gradient(135deg, rgba(91,148,255,0.92) 0%, rgba(27,79,224,0.92) 100%)',
          border: '1px solid rgba(255,255,255,0.35)',
          boxShadow:
            '0 0 0 8px rgba(91,148,255,0.18), ' +
            '0 0 60px rgba(91,148,255,0.55), ' +
            '0 18px 40px -10px rgba(30,64,175,0.65), ' +
            'inset 0 1px 0 rgba(255,255,255,0.25)',
          backdropFilter: 'blur(6px)',
          WebkitBackdropFilter: 'blur(6px)',
          color: '#FFFFFF', cursor: 'pointer',
          opacity: playing ? 0 : 1,
          pointerEvents: playing ? 'none' : 'auto',
          transition:
            'opacity 350ms cubic-bezier(0.22, 1, 0.36, 1), ' +
            'transform 350ms cubic-bezier(0.22, 1, 0.36, 1)',
          zIndex: 10,
        }}
        onMouseOver={(e) => { e.currentTarget.style.transform = 'translate(-50%, -50%) scale(1.06)' }}
        onMouseOut={(e)  => { e.currentTarget.style.transform = 'translate(-50%, -50%) scale(1)' }}
      >
        <svg width="30" height="30" viewBox="0 0 24 24" fill="currentColor" style={{ marginLeft: 4 }}>
          <path d="M8 5v14l11-7z" />
        </svg>
      </button>

      {/* Mono caption under the button — fades out when playing */}
      <div
        aria-hidden
        className="absolute"
        style={{
          left: '50%', transform: 'translateX(-50%)',
          top: 'calc(50% + 64px)',
          fontFamily: MONO, fontSize: 11, color: '#FFFFFF',
          letterSpacing: '0.18em', textTransform: 'uppercase',
          opacity: playing ? 0 : 0.88,
          transition: 'opacity 350ms ease',
          textShadow: '0 1px 6px rgba(0,0,0,0.5)',
          pointerEvents: 'none', zIndex: 10, whiteSpace: 'nowrap',
        }}
      >
        Watch how it qualifies
      </div>
    </>
  )
}


// ── By the numbers ────────────────────────────────────────────────────────

const STATS = [
  { value: '86,000+', label: 'Leads qualified', accent: true  },
  { value: '<30 s',   label: 'Avg time to first reply',         italic: true },
  { value: '0',       label: 'People ghosted while you slept' },
]

function ByTheNumbers() {
  return (
    <section id="proof" style={{ padding: '60px 16px 80px' }}>
      <div className="max-w-[1000px] mx-auto px-4">
        <p
          className="text-center"
          style={{
            fontFamily: MONO, fontSize: 11, color: C.blueBright,
            letterSpacing: '0.22em', fontWeight: 600, textTransform: 'uppercase',
            marginBottom: 32,
          }}
        >
          By the numbers
        </p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-y-10 md:gap-y-0">
          {STATS.map((s, i) => (
            <div
              key={s.label}
              className="text-center px-4 md:px-6"
              style={{ borderLeft: i > 0 ? '1px solid rgba(91,148,255,0.10)' : 'none' }}
            >
              <p
                style={{
                  fontFamily: SERIF,
                  fontStyle: s.italic ? 'italic' : 'normal',
                  fontSize: 'clamp(38px, 4.6vw, 58px)',
                  fontWeight: 400, lineHeight: 1.02, letterSpacing: '-0.022em',
                  background: s.accent
                    ? `linear-gradient(180deg, ${C.ice} 0%, ${C.blueBright} 100%)`
                    : 'linear-gradient(180deg, #FFFFFF 0%, #C7D6FB 100%)',
                  WebkitBackgroundClip: 'text', backgroundClip: 'text',
                  color: 'transparent',
                }}
              >
                {s.value}
              </p>
              <p
                className="mt-3 mx-auto"
                style={{
                  fontFamily: MONO, color: C.inkDim, fontSize: 11,
                  letterSpacing: '0.16em', fontWeight: 500, textTransform: 'uppercase',
                  maxWidth: 220,
                }}
              >
                {s.label}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}


// ── FAQ ───────────────────────────────────────────────────────────────────

const FAQS = [
  { q: 'What is ReachMeNow?',
    a: "A personal link with your AI built in. Visitors chat with it, qualify themselves against your criteria, and only the right ones reach your calendar." },
  { q: 'Is it actually free?',
    a: "Yes. The free plan covers a link, 50 chats a month, and unlimited bookings. You only pay when you scale outbound lead discovery or unlock Priority DM features." },
  { q: "How does the AI know who's a good fit?",
    a: "You describe your ideal lead in plain English at setup. Budget, timeline, project type, deal-breakers. ReachMeNow scores every chat against that." },
  { q: 'Does the AI sound like me?',
    a: "It learns your tone from your bio, work history, and writing samples. Not a template. People can't tell it isn't you in the first message." },
  { q: 'What happens when a lead qualifies?',
    a: "They unlock your calendar inside the chat and pick a slot. You get a four-bullet brief in your inbox before the call." },
  { q: 'How long does setup take?',
    a: "Under five minutes. Paste your LinkedIn, set your criteria, connect Google Calendar. Done." },
]

function FAQ() {
  const [open, setOpen] = useState(0)
  return (
    <section id="questions" style={{ padding: '80px 16px 120px' }}>
      <div className="max-w-[1080px] mx-auto px-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-12">
          {/* Left: heading + caption (sticky so it stays in view while scrolling questions) */}
          <div className="md:col-span-5 md:sticky md:top-32 md:self-start">
            <div style={{ marginBottom: 16 }}><PillLabel>Questions</PillLabel></div>
            <h2
              className="text-balance"
              style={{
                fontFamily: SANS, fontWeight: 400,
                fontSize: 'clamp(28px, 4vw, 44px)',
                lineHeight: 1.1, letterSpacing: '-0.025em',
                color: C.ink, marginBottom: 16,
              }}
            >
              Common <SerifSpan size="1.06em">questions.</SerifSpan>
            </h2>
            <p
              style={{ fontSize: 14, color: C.inkDim, lineHeight: 1.6, fontWeight: 300, maxWidth: 320 }}
            >
              The short answers people ask before signing up.
            </p>
            <p
              className="mt-6"
              style={{
                fontFamily: MONO, fontSize: 11, color: C.blueBright,
                letterSpacing: '0.20em', textTransform: 'uppercase',
              }}
            >
              fig 004 · faq
            </p>
          </div>

          {/* Right: question list */}
          <div className="md:col-span-7" style={{ borderTop: '1px solid rgba(91,148,255,0.10)' }}>
            {FAQS.map((item, i) => {
              const isOpen = open === i
              return (
                <div key={item.q} style={{ borderBottom: '1px solid rgba(91,148,255,0.10)' }}>
                  <button
                    onClick={() => setOpen(isOpen ? -1 : i)}
                    className="w-full flex items-center justify-between text-left transition-colors"
                    style={{
                      padding: '20px 0', color: C.ink, fontSize: 16, fontWeight: 400,
                      background: 'transparent', border: 'none', cursor: 'pointer',
                      letterSpacing: '-0.012em',
                    }}
                  >
                    <span>{item.q}</span>
                    <span
                      aria-hidden
                      style={{
                        fontFamily: MONO, fontSize: 18, color: C.blueBright,
                        transition: 'transform 0.3s ease',
                        transform: isOpen ? 'rotate(45deg)' : 'rotate(0deg)',
                      }}
                    >
                      +
                    </span>
                  </button>
                  {isOpen && (
                    <p
                      style={{
                        paddingBottom: 24, paddingRight: 40,
                        color: C.ink2, fontSize: 14, lineHeight: 1.6, fontWeight: 300,
                      }}
                    >
                      {item.a}
                    </p>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}


// ── Footer ────────────────────────────────────────────────────────────────

function FooterV4() {
  return (
    <footer className="relative" style={{ padding: '80px 16px 40px', zIndex: 2 }}>
      <div className="max-w-[1180px] mx-auto px-4">
        <div
          className="flex flex-wrap items-start justify-between gap-8 pb-12"
        >
          <div style={{ maxWidth: 280 }}>
            <div className="inline-flex items-center gap-2.5 mb-3.5" style={{ fontFamily: MONO, fontSize: 13 }}>
              <Mk size={12} />
              reachmenow.app
            </div>
            <div style={{ fontSize: 13, color: C.inkDim, lineHeight: 1.5, fontWeight: 300 }}>
              A personal AI presence. Opens your calendar only to conversations that matter.
            </div>
          </div>
          <div className="flex gap-12">
            <FooterCol title="product"   items={['Features', 'Examples', 'Pricing', 'Changelog']} />
            <FooterCol title="resources" items={['Manifesto', 'Docs', 'FAQ', 'Status']} />
            <FooterCol title="company"   items={['About', 'Careers', 'Contact', 'Privacy']} />
          </div>
        </div>
        <div
          className="flex justify-between mt-8"
          style={{ fontFamily: MONO, fontSize: 11, color: C.inkFaint, letterSpacing: '0.06em', textTransform: 'lowercase' }}
        >
          <span>© 2026 reachmenow.app · ambient intelligence for human connection</span>
          <div className="flex gap-5">
            <a href="#">x</a>
            <a href="#">linkedin</a>
            <a href="#">youtube</a>
          </div>
        </div>
      </div>
    </footer>
  )
}

function FooterCol({ title, items }) {
  return (
    <div>
      <h5 style={{
        fontFamily: MONO, fontSize: 10, letterSpacing: '0.16em',
        color: C.inkFaint, textTransform: 'uppercase',
        marginBottom: 14, fontWeight: 400,
      }}>
        {title}
      </h5>
      <ul className="flex flex-col gap-2 list-none p-0 m-0">
        {items.map((i) => (
          <li key={i}>
            <a
              href="#"
              style={{ fontSize: 13, color: C.ink2, fontWeight: 300, textDecoration: 'none' }}
              onMouseOver={(e) => e.currentTarget.style.color = C.ink}
              onMouseOut={(e) =>  e.currentTarget.style.color = C.ink2}
            >
              {i}
            </a>
          </li>
        ))}
      </ul>
    </div>
  )
}
