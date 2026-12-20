import { useRef } from 'react'
import { ArrowUpRight } from 'lucide-react'
import BrandMark from './BrandMark'

const NAV_SECTIONS = [
  { title: 'Product', links: ['Features', 'Pricing', 'Integrations', 'Updates'] },
  { title: 'Company', links: ['About', 'Blog', 'Careers', 'Press'] },
  { title: 'Support', links: ['Help Center', 'Contact', 'Status', 'Community'] },
  { title: 'Legal',   links: ['Privacy', 'Terms', 'Security'] },
]

const SOCIAL = [
  { label: 'X (Twitter)', href: '#' },
  { label: 'LinkedIn',    href: '#' },
  { label: 'GitHub',      href: '#' },
  { label: 'Discord',     href: '#' },
]

export default function Footer() {
  const footerRef = useRef(null)
  const spotlightRef = useRef(null)

  const handleMouseMove = (e) => {
    const el = footerRef.current
    const spot = spotlightRef.current
    if (!el || !spot) return
    const rect = el.getBoundingClientRect()
    spot.style.setProperty('--mx', `${e.clientX - rect.left}px`)
    spot.style.setProperty('--my', `${e.clientY - rect.top}px`)
  }

  const showSpot = () => {
    if (spotlightRef.current) spotlightRef.current.style.opacity = '1'
  }
  const hideSpot = () => {
    if (spotlightRef.current) spotlightRef.current.style.opacity = '0'
  }

  return (
    <footer
      ref={footerRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={showSpot}
      onMouseLeave={hideSpot}
      className="relative bg-black text-white overflow-hidden"
    >
      {/* ── Blend: page bg fades into pure black ── */}
      <div className="absolute top-0 inset-x-0 h-40 pointer-events-none bg-gradient-to-b from-[#FAF8F3] dark:from-dark-bg to-black" />

      {/* ── Mouse-follow lavender spotlight (hidden by default) ── */}
      <div
        ref={spotlightRef}
        className="absolute inset-0 pointer-events-none opacity-0 transition-opacity duration-500 ease-out"
        style={{
          background:
            'radial-gradient(circle 220px at var(--mx, 50%) var(--my, 50%), rgba(255, 106, 0, 0.32) 0%, rgba(255, 106, 0, 0.12) 35%, transparent 70%)',
        }}
      />

      {/* SVG noise grain: keeps the matte black surface from feeling flat */}
      <div
        className="absolute inset-0 pointer-events-none mix-blend-overlay opacity-[0.06]"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' /%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' /%3E%3C/svg%3E\")",
        }}
      />

      {/* ── Content ── */}
      <div className="relative max-w-7xl mx-auto px-6 sm:px-10 pt-24 pb-10">

        {/* Social row */}
        <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-3 mb-10">
          {SOCIAL.map((s) => (
            <a
              key={s.label}
              href={s.href}
              className="group inline-flex items-center gap-1.5 text-xs text-white/55 hover:text-[#5B92FF] transition-colors"
            >
              {s.label}
              <ArrowUpRight
                size={12}
                className="opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all"
              />
            </a>
          ))}
        </div>

        {/* Thin divider */}
        <div
          className="h-px mb-14"
          style={{
            background:
              'linear-gradient(90deg, transparent, rgba(255,255,255,0.08) 50%, transparent)',
          }}
        />

        {/* Nav grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-y-10 mb-14 relative">
          {NAV_SECTIONS.map((section, i) => (
            <div
              key={section.title}
              className={`px-6 ${i > 0 ? 'md:border-l md:border-white/[0.06]' : ''}`}
            >
              <h4 className="text-[10px] uppercase tracking-[0.2em] text-white/45 font-medium mb-5">
                {section.title}
              </h4>
              <ul className="space-y-3">
                {section.links.map((link) => (
                  <li key={link}>
                    <a
                      href="#"
                      className="text-sm text-white/55 hover:text-white transition-colors footer-link"
                    >
                      {link}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Bottom strip */}
        <div className="pt-8 border-t border-white/[0.06] flex flex-col sm:flex-row items-center justify-between gap-4">
          <BrandMark size="sm" tone="light" />
          <p className="text-[11px] text-white/35">
            © {new Date().getFullYear()} ReachMeNow. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  )
}
