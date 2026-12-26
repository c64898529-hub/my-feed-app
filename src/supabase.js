const CONFIG_KEY = 'my-feed:supabase'
const SESSION_KEY = 'my-feed:session'

export function getConfig() {
  try {
    const saved = localStorage.getItem(CONFIG_KEY)
    if (saved) return JSON.parse(saved)
  } catch {
    localStorage.removeItem(CONFIG_KEY)
  }
  const url = import.meta.env.VITE_SUPABASE_URL
  const key = import.meta.env.VITE_SUPABASE_ANON_KEY
  return url && key ? { url: url.replace(/\/+$/, ''), key } : null
}

export function saveConfig(config) {
  if (config) localStorage.setItem(CONFIG_KEY, JSON.stringify(config))
  else localStorage.removeItem(CONFIG_KEY)
}

export function getSession() {
  try {
    const session = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null')
    if (session?.access_token && session?.user?.id) return session
  } catch {
    localStorage.removeItem(SESSION_KEY)
  }
  return null
}

export function saveSession(session) {
  const normalized = {
    ...session,
    expires_at: session.expires_at || Math.floor(Date.now() / 1000) + (session.expires_in || 3600),
  }
  localStorage.setItem(SESSION_KEY, JSON.stringify(normalized))
  return normalized
}

export function clearSession() {
  localStorage.removeItem(SESSION_KEY)
}

async function decode(response) {
  const text = await response.text()
  let body
  try {
    body = text ? JSON.parse(text) : null
  } catch {
    body = text
  }
  if (!response.ok) {
    const message = body?.msg || body?.message || body?.error_description || body?.error || body?.hint || response.statusText
    throw new Error(typeof message === 'string' ? message : 'Request failed.')
  }
  return body
}

async function refreshSession(config, session) {
  if (!session?.refresh_token) throw new Error('Session expired. Please sign in again.')
  const response = await fetch(`${config.url}/auth/v1/token?grant_type=refresh_token`, {
    method: 'POST',
    headers: { apikey: config.key, 'Content-Type': 'application/json' },
    body: JSON.stringify({ refresh_token: session.refresh_token }),
  })
  const updated = await decode(response)
  return saveSession(updated)
}

export async function api(config, initialSession, method, path, body, extraHeaders = {}) {
  let session = getSession() || initialSession
  if (session?.expires_at && session.expires_at * 1000 < Date.now() + 30_000) {
    session = await refreshSession(config, session)
  }
  const send = async (currentSession) => {
    const headers = { apikey: config.key, ...extraHeaders }
    if (currentSession?.access_token) headers.Authorization = `Bearer ${currentSession.access_token}`
    let requestBody = body
    if (body !== undefined && !(body instanceof Blob)) {
      headers['Content-Type'] ||= 'application/json'
      requestBody = JSON.stringify(body)
    }
    return fetch(`${config.url}${path}`, { method, headers, body: requestBody })
  }
  let response = await send(session)
  if (response.status === 401 && session?.refresh_token) {
    session = await refreshSession(config, session)
    response = await send(session)
  }
  return decode(response)
}
