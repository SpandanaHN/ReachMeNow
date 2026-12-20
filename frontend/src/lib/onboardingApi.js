import { authedFetch } from './chatbotApi'

/** Extracted-profile shape returned by all three /onboarding/extract endpoints. */
async function _unwrap(res) {
  if (!res.ok) {
    let detail = `(${res.status})`
    try {
      const j = await res.json()
      detail = j.detail || JSON.stringify(j)
    } catch {
      try { detail = await res.text() } catch { /* ignore */ }
    }
    throw new Error(detail)
  }
  const json = await res.json()
  return json.profile
}

/**
 * Magic-input via pasted text.
 * @param {{ source: string, sourceType?: 'linkedin'|'resume'|'description' }} args
 */
export async function extractOnboardingProfile({ source, sourceType = 'description' }) {
  const res = await authedFetch('/onboarding/extract', {
    method: 'POST',
    body: JSON.stringify({ source, source_type: sourceType }),
  })
  return _unwrap(res)
}

/**
 * Magic-input via PDF / DOCX / TXT upload.
 * @param {File} file
 */
export async function extractOnboardingProfileFromFile(file) {
  const form = new FormData()
  form.append('file', file)
  const res = await authedFetch('/onboarding/extract/file', {
    method: 'POST',
    body: form,
  })
  return _unwrap(res)
}

/**
 * Magic-input via URL. Best-effort: works for personal sites / portfolios / GitHub.
 * LinkedIn typically returns a login wall; error message will tell the user
 * to paste their About section instead.
 * @param {string} url
 */
export async function extractOnboardingProfileFromUrl(url) {
  const res = await authedFetch('/onboarding/extract/url', {
    method: 'POST',
    body: JSON.stringify({ url }),
  })
  return _unwrap(res)
}
