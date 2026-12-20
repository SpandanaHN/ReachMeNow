import { useEffect } from 'react'
import Lenis from 'lenis'

/**
 * Drop-in momentum smooth-scroll for any page that scrolls on the window.
 * Pass `{ enabled: false }` to bail (eg. for dashboard pages that scroll
 * inside an internal container rather than on <html>).
 */
export function useSmoothScroll(options = {}) {
  const { enabled = true, duration = 1.2, touchMultiplier = 1.2 } = options

  useEffect(() => {
    if (!enabled) return
    if (typeof window === 'undefined') return

    const lenis = new Lenis({
      duration,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier,
    })

    let raf
    const loop = (time) => {
      lenis.raf(time)
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)

    return () => {
      if (raf) cancelAnimationFrame(raf)
      lenis.destroy()
    }
  }, [enabled, duration, touchMultiplier])
}
