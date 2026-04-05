const TOKEN_KEY = 'taskmanager_token'

function baseUrl() {
  const env = import.meta.env.VITE_API_URL
  if (env) return env.replace(/\/$/, '')
  return ''
}

export function getToken() {
  return localStorage.getItem(TOKEN_KEY)
}

export function setToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token)
  else localStorage.removeItem(TOKEN_KEY)
}

/**
 * @param {string} path — e.g. '/api/auth/login'
 * @param {RequestInit & { json?: object }} [options]
 */
export async function api(path, options = {}) {
  const { json, headers: extraHeaders, ...rest } = options
  const url = `${baseUrl()}${path.startsWith('/') ? path : `/${path}`}`
  const headers = new Headers(extraHeaders)
  const token = getToken()
  if (token) headers.set('Authorization', `Bearer ${token}`)
  if (json !== undefined) {
    headers.set('Content-Type', 'application/json')
    headers.set('Accept', 'application/json')
  } else if (!headers.has('Accept')) {
    headers.set('Accept', 'application/json')
  }
  const body = json !== undefined ? JSON.stringify(json) : options.body
  const res = await fetch(url, { ...rest, headers, body })
  const text = await res.text()
  let data = null
  if (text) {
    try {
      data = JSON.parse(text)
    } catch {
      data = { message: text || res.statusText }
    }
  }
  if (!res.ok) {
    const message =
      data?.message ||
      (typeof data?.errors === 'object'
        ? Object.values(data.errors).flat().join(' ')
        : res.statusText)
    const err = new Error(message || 'Request failed')
    err.status = res.status
    err.data = data
    throw err
  }
  return data
}
