import { supabase } from './supabase'
import { authedFetch } from './chatbotApi'

/** Fetch a profile row by user id. */
export async function fetchProfile(userId) {
  return supabase.from('profiles').select('*').eq('id', userId).single()
}

/** Update profile fields for a user. */
export async function updateProfile(userId, updates) {
  return supabase
    .from('profiles')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', userId)
}

/**
 * Re-ingest a profile into the chatbot RAG store.
 * Best-effort: logs but does not throw on failure.
 */
export async function ingestProfileToChatbot(userId, profileData) {
  try {
    const res = await authedFetch('/ingest-profile', {
      method: 'POST',
      body: JSON.stringify({ user_id: userId, profile_data: profileData }),
    })
    if (!res.ok) {
      console.error('Chatbot ingestion returned', res.status)
      return false
    }
    return true
  } catch (err) {
    console.error('Chatbot ingestion failed:', err)
    return false
  }
}
