import { useMemo, useState } from 'react'
import { GLASS } from './ui.js'
import { CloseIcon, RefreshIcon, SearchIcon, SigmaIcon, TargetIcon } from './icons.jsx'

function Status({ source, fetchedAt, loading, error }) {
  const minutes = fetchedAt ? Math.max(0, Math.round((Date.now() - fetchedAt) / 60000)) : 0
  let label = 'Live · Open-Meteo'
  let dot = 'bg-emerald-500'
  if (source === 'cache') {
    label = `Cached · ${minutes} min ago`
    dot = 'bg-amber-500'
  } else if (source === 'offline') {
    label = 'Offline sample data'
    dot = 'bg-slate-400'
  }
  return (
    <div
      className={`${GLASS} hidden items-center gap-2 rounded-2xl px-3 py-2 text-xs text-slate-500 sm:flex`}
      title={error ? `Last refresh failed: ${error}` : label}
    >
      <span className={`h-2 w-2 rounded-full ${loading ? 'animate-pulse bg-sky-500' : dot}`} />
      <span className="whitespace-nowrap">{loading ? 'Updating…' : label}</span>
    </div>
  )
}

export default function Header({ areas, onPick, status, onRefresh, onInspector, onRecenter }) {
  const [query, setQuery] = useState('')
  const [focused, setFocused] = useState(false)

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return []
    return areas.filter((a) => a.name.toLowerCase().includes(q) || a.typeLabel.toLowerCase().includes(q)).slice(0, 8)
  }, [areas, query])

  const pick = (id) => {
    onPick(id)
    setQuery('')
    setFocused(false)
  }

  return (
    <header className="pointer-events-none absolute inset-x-3 top-3 z-30 flex items-start gap-2 sm:inset-x-4 sm:top-4">
      <div className="pointer-events-auto relative flex-1 sm:max-w-md">
        <div className={`${GLASS} flex items-center gap-3 rounded-2xl px-3 py-2`}>
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-900">
            <span className="relative block h-4 w-4 rounded-full border-2 border-emerald-400">
              <span className="absolute inset-1 rounded-full bg-amber-400" />
            </span>
          </div>
          <div className="min-w-0 leading-tight">
            <h1 className="truncate text-sm font-semibold tracking-tight text-slate-900">Bengaluru AirPulse 3D</h1>
            <p className="truncate text-[11px] text-slate-500">Air quality · OLS forecast</p>
          </div>
          <div className="mx-1 hidden h-6 w-px bg-slate-200 sm:block" />
          <label className="relative flex min-w-0 flex-1 items-center gap-2 text-slate-500">
            <SearchIcon width={16} height={16} />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onFocus={() => setFocused(true)}
              onBlur={() => setTimeout(() => setFocused(false), 120)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && matches[0]) pick(matches[0].id)
                if (e.key === 'Escape') setQuery('')
              }}
              placeholder="Search neighbourhood"
              aria-label="Search neighbourhood"
              className="w-full min-w-0 bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-400"
            />
            {query && (
              <button type="button" onClick={() => setQuery('')} aria-label="Clear search" className="text-slate-400 hover:text-slate-700">
                <CloseIcon width={14} height={14} />
              </button>
            )}
          </label>
        </div>
        {focused && query && (
          <ul className={`${GLASS} absolute left-0 right-0 top-full mt-2 max-h-72 overflow-y-auto rounded-2xl py-1 scrollbar-thin`}>
            {matches.length === 0 && <li className="px-4 py-3 text-sm text-slate-500">No matching neighbourhood</li>}
            {matches.map((a) => (
              <li key={a.id}>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => pick(a.id)}
                  className="flex w-full items-center justify-between gap-3 px-4 py-2 text-left hover:bg-slate-50"
                >
                  <span className="text-sm text-slate-900">{a.name}</span>
                  <span className="text-xs text-slate-500">{a.typeLabel}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="pointer-events-auto ml-auto flex items-center gap-2">
        <Status {...status} />
        <div className={`${GLASS} flex items-center rounded-2xl p-1`}>
          <button
            type="button"
            onClick={onRecenter}
            title="Recentre on Bengaluru"
            aria-label="Recentre on Bengaluru"
            className="rounded-xl p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            <TargetIcon />
          </button>
          <button
            type="button"
            onClick={onRefresh}
            title="Refresh data"
            aria-label="Refresh data"
            className="rounded-xl p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            <RefreshIcon className={status.loading ? 'animate-spin' : ''} />
          </button>
          <button
            type="button"
            onClick={onInspector}
            className="ml-1 flex items-center gap-2 rounded-xl bg-slate-900 px-3 py-2 text-xs font-medium text-white hover:bg-slate-800"
          >
            <SigmaIcon width={16} height={16} />
            <span className="hidden md:inline">OLS Model Inspector</span>
            <span className="md:hidden">OLS</span>
          </button>
        </div>
      </div>
    </header>
  )
}
