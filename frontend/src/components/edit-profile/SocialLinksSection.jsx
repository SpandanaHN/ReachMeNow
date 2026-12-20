import { AtSign } from 'lucide-react'
import { EP_C, RAISED_CARD, RAISED_INPUT, RAISED_INPUT_FOCUS } from './SectionCard'

// ── Brand-colored inline SVG icons ────────────────────────────────────────
function WhatsAppIcon({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="#25D366" aria-hidden="true">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/>
    </svg>
  )
}

function InstagramIcon({ className }) {
  // Instagram's brand gradient
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <defs>
        <linearGradient id="igGradient" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%"  stopColor="#FEDA75" />
          <stop offset="25%" stopColor="#FA7E1E" />
          <stop offset="50%" stopColor="#D62976" />
          <stop offset="75%" stopColor="#962FBF" />
          <stop offset="100%" stopColor="#4F5BD5" />
        </linearGradient>
      </defs>
      <path fill="url(#igGradient)" d="M12 2.163c3.204 0 3.584.012 4.85.07 1.366.062 2.633.336 3.608 1.311.975.975 1.249 2.242 1.311 3.608.058 1.266.07 1.646.07 4.85s-.012 3.584-.07 4.85c-.062 1.366-.336 2.633-1.311 3.608-.975.975-2.242 1.249-3.608 1.311-1.266.058-1.646.07-4.85.07s-3.584-.012-4.85-.07c-1.366-.062-2.633-.336-3.608-1.311-.975-.975-1.249-2.242-1.311-3.608C2.175 15.747 2.163 15.367 2.163 12s.012-3.584.07-4.85c.062-1.366.336-2.633 1.311-3.608.975-.975 2.242-1.249 3.608-1.311 1.266-.058 1.646-.07 4.85-.07M12 0C8.741 0 8.332.014 7.052.072 5.196.157 3.581.66 2.296 1.945.96 3.281.457 4.896.372 6.752.014 8.032 0 8.441 0 12c0 3.557.014 3.967.072 5.247.085 1.856.589 3.471 1.873 4.756 1.286 1.286 2.901 1.788 4.756 1.873C8.332 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 1.855-.085 3.47-.587 4.756-1.873 1.285-1.285 1.788-2.9 1.873-4.756.058-1.28.072-1.689.072-5.246s-.014-3.967-.072-5.247c-.085-1.856-.588-3.471-1.873-4.756C20.418.66 18.803.157 16.948.072 15.668.014 15.259 0 12 0Z"/>
      <path fill="url(#igGradient)" d="M12 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324ZM12 16a4 4 0 110-8 4 4 0 010 8Z"/>
      <circle fill="url(#igGradient)" cx="18.406" cy="5.594" r="1.44"/>
    </svg>
  )
}

function XIcon({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="#000000" aria-hidden="true">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117L17.083 19.77z"/>
    </svg>
  )
}

function LinkedInIcon({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="#0A66C2" aria-hidden="true">
      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.063 2.063 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
    </svg>
  )
}

function YouTubeIcon({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="#FF0000" aria-hidden="true">
      <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
    </svg>
  )
}

function GitHubIcon({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="#181717" aria-hidden="true">
      <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"/>
    </svg>
  )
}

function MailIcon({ className }) {
  return <AtSign className={className} strokeWidth={1.8} />
}

const PLATFORMS = [
  { id: 'email',     label: 'Email',       Icon: MailIcon,      placeholder: 'you@example.com' },
  { id: 'whatsapp',  label: 'WhatsApp',    Icon: WhatsAppIcon,  placeholder: '+1 555 123 4567' },
  { id: 'instagram', label: 'Instagram',   Icon: InstagramIcon, placeholder: 'instagram.com/handle' },
  { id: 'linkedin',  label: 'LinkedIn',    Icon: LinkedInIcon,  placeholder: 'linkedin.com/in/…' },
  { id: 'twitter',   label: 'X / Twitter', Icon: XIcon,         placeholder: 'x.com/handle' },
  { id: 'youtube',   label: 'YouTube',     Icon: YouTubeIcon,   placeholder: 'youtube.com/@channel' },
  { id: 'github',    label: 'GitHub',      Icon: GitHubIcon,    placeholder: 'github.com/handle' },
]

export default function SocialLinksSection({ socialLinks, setSocialLinks }) {
  return (
    <section style={{ marginBottom: 24 }}>
      <div className="mb-3">
        <h2 style={{ color: EP_C.ink, fontSize: 15, fontWeight: 600, letterSpacing: '-0.005em' }}>
          Social links
        </h2>
        <p className="mt-0.5" style={{ color: EP_C.sub, fontSize: 12, lineHeight: 1.5 }}>
          The accounts visitors see at the bottom of your public profile.
        </p>
      </div>
      <div
        className="rounded-2xl"
        style={{
          background: EP_C.surface,
          border: `1px solid ${EP_C.hairline}`,
          padding: 20,
          boxShadow: RAISED_CARD,
        }}
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {PLATFORMS.map((p) => {
            const Icon = p.Icon
            return (
              <div key={p.id}>
                <label
                  className="block"
                  style={{
                    color: EP_C.sub, fontSize: 12,
                    fontWeight: 600, letterSpacing: '0.04em',
                    textTransform: 'uppercase', marginBottom: 8,
                  }}
                >
                  {p.label}
                </label>
                <div
                  className="flex items-center rounded-lg transition-all"
                  style={{
                    background: EP_C.surface,
                    border: `1px solid ${EP_C.hairline}`,
                    boxShadow: RAISED_INPUT,
                  }}
                >
                  <span className="pl-3 pr-2 flex items-center" style={{ color: EP_C.subDim }}>
                    <Icon className="w-4 h-4" />
                  </span>
                  <input
                    type="text"
                    value={socialLinks[p.id] || ''}
                    onChange={(e) => setSocialLinks({ ...socialLinks, [p.id]: e.target.value })}
                    placeholder={p.placeholder}
                    className="flex-1 bg-transparent py-2.5 pr-3 outline-none"
                    style={{ color: EP_C.ink, fontSize: 13 }}
                    onFocus={(e) => {
                      const parent = e.currentTarget.parentElement
                      parent.style.borderColor = EP_C.accent
                      parent.style.boxShadow = RAISED_INPUT_FOCUS
                    }}
                    onBlur={(e) => {
                      const parent = e.currentTarget.parentElement
                      parent.style.borderColor = EP_C.hairline
                      parent.style.boxShadow = RAISED_INPUT
                    }}
                  />
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
