import { useCallback, useEffect, useRef, useState } from 'react'
import { buildFallback } from '../data/fallback.js'
import { fetchLive } from '../utils/api.js'
import { loadCache, saveCache } from '../utils/cache.js'
import { compactDataset, isUsable } from '../utils/dataset.js'
import { istNowKey } from '../utils/time.js'

const FRESH_MS = 30 * 60 * 1000

function initial() {
  const nowKey = istNowKey()
  const cached = loadCache()
  if (cached && isUsable(cached, nowKey)) return { ...cached, source: 'cache' }
  return buildFallback()
}

export function useAirData() {
  const [data, setData] = useState(initial)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [nowKey, setNowKey] = useState(istNowKey)
  const busy = useRef(false)

  const refresh = useCallback(async () => {
    if (busy.current) return
    busy.current = true
    setLoading(true)
    setError(null)
    try {
      const live = await fetchLive()
      if (!isUsable(live)) throw new Error('Live data window incomplete')
      const compact = compactDataset(live)
      saveCache(compact)
      setData(compact)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Network error')
    } finally {
      busy.current = false
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const age = Date.now() - (data.fetchedAt || 0)
    if (data.source !== 'live' && (data.source !== 'cache' || age > FRESH_MS)) refresh()
    else if (data.source === 'cache' && age > FRESH_MS) refresh()
  }, [])

  useEffect(() => {
    const clock = setInterval(() => setNowKey(istNowKey()), 60000)
    const poll = setInterval(refresh, FRESH_MS)
    return () => {
      clearInterval(clock)
      clearInterval(poll)
    }
  }, [refresh])

  useEffect(() => {
    if (!isUsable(data, nowKey)) {
      if (data.source === 'offline') setData(buildFallback())
      refresh()
    }
  }, [nowKey])

  return { data, loading, error, refresh, nowKey }
}
