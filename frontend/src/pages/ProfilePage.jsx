import { useState, useEffect } from 'react'
import { useParams } from 'react-router'
import { supabase } from '../lib/supabase'
import { getTemplate, resolveTemplateId } from '../components/templates'
import ChatPanel from '../components/templates/ChatPanel'
import { useSmoothScroll } from '../hooks/useSmoothScroll'

const CHATBOT_API_URL = import.meta.env.VITE_CHATBOT_API_URL || 'http://localhost:8000'

function getVisitorId() {
  let id = localStorage.getItem('chat_visitor_id')
  if (!id) {
    id = `visitor_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`
    localStorage.setItem('chat_visitor_id', id)
  }
  return id
}

export default function ProfilePage() {
  const { username } = useParams()
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [chatOpen, setChatOpen] = useState(false)

  useSmoothScroll({ enabled: !chatOpen })

  const [chatMessage, setChatMessage] = useState('')
  const [chatMessages, setChatMessages] = useState([
    { sender: 'bot', text: "Hey there! I'm an AI assistant. Ask me about my work, projects, or book a session." },
  ])
  const [isChatLoading, setIsChatLoading] = useState(false)
  const visitorId = getVisitorId()

  useEffect(() => {
    const fetchProfile = async () => {
      if (!username) return
      const { data, error } = await supabase.from('profiles').select('*').eq('username', username).single()
      if (error) console.error('Error fetching profile:', error)
      else setProfile(data)
      setLoading(false)
    }
    fetchProfile()
  }, [username])

  const handleSend = async (msgToSend = null) => {
    const msg = msgToSend || chatMessage.trim()
    if (!msg || !profile) return
    if (!msgToSend) setChatMessage('')
    setChatMessages((prev) => [...prev, { sender: 'user', text: msg }])
    setIsChatLoading(true)
    try {
      const res = await fetch(`${CHATBOT_API_URL}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: profile.id, visitor_id: visitorId, message: msg }),
      })
      if (!res.ok) {
        const detail = await res.text().catch(() => '')
        console.error('[chat] HTTP', res.status, detail)
        throw new Error(`chat ${res.status}: ${detail || res.statusText}`)
      }
      const data = await res.json()
      setChatMessages((prev) => [...prev, { sender: 'bot', text: data.response }])
    } catch (err) {
      console.error('[chat] failed', err)
      const isNetwork = err instanceof TypeError
      setChatMessages((prev) => [
        ...prev,
        {
          sender: 'bot',
          text: isNetwork
            ? `I can't reach the chat backend at ${CHATBOT_API_URL}. Check that it's running and CORS allows this origin.`
            : `Chat backend returned an error: ${err.message}. Open the browser console for details.`,
        },
      ])
    } finally {
      setIsChatLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: '#0D1117' }}>
        <div className="w-8 h-8 border-2 border-[#C0FF3D] border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }
  if (!profile) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: '#0D1117' }}>
        <p className="text-[#A8B5C5]">Profile not found</p>
      </div>
    )
  }

  const p = profile
  const displayName = p.display_name || p.username || 'User'
  const bio         = p.bio || ''
  const avatarUrl   = p.avatar_url || ''
  const skills      = p.skills || []
  const templateId  = resolveTemplateId(p.template)
  const Template    = getTemplate(templateId)

  return (
    <>
      <Template
        profile={p}
        displayName={displayName}
        avatarUrl={avatarUrl}
        bio={bio}
        skills={skills}
        onOpenChat={() => setChatOpen(true)}
      />
      <ChatPanel
        isOpen={chatOpen}
        onClose={() => setChatOpen(false)}
        templateId={templateId}
        profile={p}
        displayName={displayName}
        avatarUrl={avatarUrl}
        bio={bio}
        chatMessages={chatMessages}
        chatMessage={chatMessage}
        setChatMessage={setChatMessage}
        isChatLoading={isChatLoading}
        handleSend={handleSend}
      />
    </>
  )
}
