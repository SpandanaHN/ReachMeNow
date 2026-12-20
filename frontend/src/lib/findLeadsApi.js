import { authedFetch } from './chatbotApi'

export async function startFindLeadsSearch({ userId, objective, entityType, matchLimit = 5 }) {
  const res = await authedFetch('/find-leads/search', {
    method: 'POST',
    body: JSON.stringify({
      user_id: userId,
      objective,
      entity_type: entityType || null,
      match_limit: matchLimit,
    }),
  })
  if (!res.ok) throw new Error(`Search failed: ${res.status} ${await res.text()}`)
  return res.json()
}

export async function pollFindLeadsStatus(findallId) {
  const res = await authedFetch(`/find-leads/status/${findallId}`)
  if (!res.ok) throw new Error(`Status fetch failed: ${res.status}`)
  return res.json()
}

export async function getFindLeadsHistory(userId) {
  const res = await authedFetch(`/find-leads/history/${userId}`)
  if (!res.ok) throw new Error(`History fetch failed: ${res.status}`)
  return res.json()
}

export async function enrichCandidate({ findallId, candidateIndex }) {
  const res = await authedFetch('/find-leads/enrich', {
    method: 'POST',
    body: JSON.stringify({ findall_id: findallId, candidate_index: candidateIndex }),
  })
  if (!res.ok) throw new Error(`Enrich start failed: ${res.status} ${await res.text()}`)
  return res.json()
}

export async function pollEnrichStatus({ findallId, taskRunId }) {
  const res = await authedFetch(`/find-leads/enrich/status/${findallId}/${taskRunId}`)
  if (!res.ok) throw new Error(`Enrich poll failed: ${res.status}`)
  return res.json()
}

export async function getEnrichQuota(userId) {
  const res = await authedFetch(`/find-leads/enrich/quota/${userId}`)
  if (!res.ok) throw new Error(`Quota fetch failed: ${res.status}`)
  return res.json()
}
