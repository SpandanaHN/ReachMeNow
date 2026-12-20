import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { getTemplate, resolveTemplateId, getTheme, TEMPLATE_CATALOG } from '../components/templates'
import ChatPanel from '../components/templates/ChatPanel'
import { DUMMY_PROFILE } from '../lib/dummyProfile'
import { useSmoothScroll } from '../hooks/useSmoothScroll'

export default function PreviewPage() {
  const [params, setParams] = useSearchParams()
  const templateId = resolveTemplateId(params.get('template') || DUMMY_PROFILE.template)
  const Template = getTemplate(templateId)
  const theme = getTheme(templateId)

  const [chatOpen, setChatOpen] = useState(false)
  useSmoothScroll({ enabled: !chatOpen })

  const [chatMessage, setChatMessage] = useState('')
  const [chatMessages, setChatMessages] = useState([
    { sender: 'bot', text: "Hey there! I'm an AI assistant. Ask me about my work, projects, or book a session." },
  ])
  const [isChatLoading, setIsChatLoading] = useState(false)

  const handleSend = async (msgToSend = null) => {
    const msg = msgToSend || chatMessage.trim()
    if (!msg) return
    if (!msgToSend) setChatMessage('')
    setChatMessages((prev) => [...prev, { sender: 'user', text: msg }])
    setIsChatLoading(true)
    setTimeout(() => {
      setChatMessages((prev) => [
        ...prev,
        { sender: 'bot', text: "That's an interesting question! I'd love to chat more about that in a real session." },
      ])
      setIsChatLoading(false)
    }, 1200)
  }

  const setTemplate = (id) => {
    const next = new URLSearchParams(params)
    next.set('template', id)
    setParams(next, { replace: true })
  }

  return (
    <div>
      <div
        className="fixed top-0 left-0 right-0 z-[100] h-14 flex items-center justify-between px-4"
        style={{
          background: 'rgba(15, 23, 42, 0.94)',
          backdropFilter: 'blur(20px)',
          borderBottom: '1px solid rgba(255, 255, 255, 0.06)',
        }}
      >
        <div className="flex items-center gap-3 min-w-0">
          <a href="/templates" className="text-xs text-white/65 hover:text-white transition-colors">
            ← Back
          </a>
          <div className="h-4 w-px bg-white/10" />
          <span className="text-xs font-semibold text-white/65 tracking-wider uppercase truncate">
            Preview · {theme.name}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {TEMPLATE_CATALOG.map((t) => (
            <button
              key={t.id}
              onClick={() => setTemplate(t.id)}
              className="px-3 py-1.5 rounded-lg text-xs font-medium transition-all border"
              style={{
                color: t.id === templateId ? '#fff' : 'rgba(255,255,255,0.65)',
                background: t.id === templateId ? theme.accent : 'transparent',
                borderColor: t.id === templateId ? theme.accent : 'rgba(255,255,255,0.10)',
              }}
            >
              {t.name}
            </button>
          ))}
          <div className="h-4 w-px bg-white/10 mx-1" />
          <button
            onClick={() => setChatOpen((o) => !o)}
            className="px-3 py-1.5 rounded-lg text-xs font-medium transition-all border"
            style={{
              color: chatOpen ? '#fff' : 'rgba(255,255,255,0.65)',
              background: chatOpen ? theme.accent : 'transparent',
              borderColor: chatOpen ? theme.accent : 'rgba(255,255,255,0.10)',
            }}
          >
            {chatOpen ? 'Close chat' : 'Open chat'}
          </button>
        </div>
      </div>

      <div className="h-14" />

      <Template
        profile={{ ...DUMMY_PROFILE, template: templateId }}
        displayName={DUMMY_PROFILE.display_name}
        avatarUrl={DUMMY_PROFILE.avatar_url}
        bio={DUMMY_PROFILE.bio}
        skills={DUMMY_PROFILE.skills}
        onOpenChat={() => setChatOpen(true)}
      />

      <ChatPanel
        isOpen={chatOpen}
        onClose={() => setChatOpen(false)}
        templateId={templateId}
        profile={{ ...DUMMY_PROFILE, template: templateId }}
        displayName={DUMMY_PROFILE.display_name}
        avatarUrl={DUMMY_PROFILE.avatar_url}
        bio={DUMMY_PROFILE.bio}
        chatMessages={chatMessages}
        chatMessage={chatMessage}
        setChatMessage={setChatMessage}
        isChatLoading={isChatLoading}
        handleSend={handleSend}
      />
    </div>
  )
}
