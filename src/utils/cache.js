const KEY = 'airpulse3d:v1'

export function loadCache() {
  try {
    const raw = window.localStorage.getItem(KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed || !parsed.times || !parsed.areas) return null
    return parsed
  } catch {
    return null
  }
}

export function saveCache(data) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(data))
    return true
  } catch {
    try {
      window.localStorage.removeItem(KEY)
    } catch {
      return false
    }
    return false
  }
}
