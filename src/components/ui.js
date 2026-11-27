export const GLASS = 'bg-white/90 backdrop-blur-md border border-slate-200/80 shadow-sm'

export function compass(deg) {
  const dirs = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW']
  return dirs[Math.round((((deg % 360) + 360) % 360) / 22.5) % 16]
}

export function fmt(v, digits = 1) {
  if (v === null || v === undefined || !Number.isFinite(v)) return '—'
  return v.toFixed(digits)
}

export function signed(v, digits = 3) {
  if (!Number.isFinite(v)) return '—'
  return `${v < 0 ? '−' : '+'} ${Math.abs(v).toFixed(digits)}`
}

export function plain(v, digits = 3) {
  if (!Number.isFinite(v)) return '—'
  return `${v < 0 ? '−' : ''}${Math.abs(v).toFixed(digits)}`
}
