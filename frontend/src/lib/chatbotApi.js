/**
 * Authed fetch wrapper for the chatbot backend.
 *
 * Most of the chatbot API is now gated behind a Supabase JWT (see
 * chatbot/auth.py). Every operator-side call must include the user's
 * access_token in the Authorization header — this helper pulls it from
 * the active Supabase session and attaches it transparently.
 *
 * Visitor-facing endpoints (eg. POST /chat from a public profile page)
 * intentionally don't need auth — use plain fetch() for those.
 */
import { supabase } from './supabase'

export const CHATBOT_API_URL = import.meta.env.VITE_CHATBOT_API_URL || 'http://localhost:8000'

/**
 * Returns the current Supabase access_token or null if unsigned-in.
 * Cached inside the call site that uses it — Supabase's auth client
 * already caches the session so this is cheap.
 */
async function getAccessToken() {
  const { data } = await supabase.auth.getSession()
  return data?.session?.access_token || null
}

/**
 * fetch() wrapper that auto-attaches the operator's bearer token.
 *
 * Accepts the same args as fetch. Returns the Response directly so
 * callers stay in control of parsing / error handling.
 *
 * Throws synchronously (before the network call) when there's no
 * active Supabase session — this is a programmer error, you shouldn't
 * call an operator-only endpoint without being signed in.
 */
export async function authedFetch(path, options = {}) {
  const token = await getAccessToken()
  if (!token) {
    const err = new Error('Not signed in. Please log in and try again.')
    err.code = 'no_session'
    throw err
  }
  const url = path.startsWith('http') ? path : `${CHATBOT_API_URL}${path}`
  const headers = {
    ...(options.headers || {}),
    Authorization: `Bearer ${token}`,
  }
  // Default to JSON for non-multipart bodies so callers don't have to
  // repeat themselves on every POST. FormData callers will pass their
  // own headers (or none) and we won't clobber that.
  const body = options.body
  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData
  if (body && !isFormData && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json'
  }
  return fetch(url, { ...options, headers })
}
