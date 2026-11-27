const istFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Kolkata',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  hourCycle: 'h23'
})

export function istParts(date = new Date()) {
  const parts = {}
  for (const p of istFormatter.formatToParts(date)) parts[p.type] = p.value
  return {
    year: Number(parts.year),
    month: Number(parts.month),
    day: Number(parts.day),
    hour: Number(parts.hour)
  }
}

const pad = (n) => String(n).padStart(2, '0')

export function istNowKey(date = new Date()) {
  const p = istParts(date)
  return `${p.year}-${pad(p.month)}-${pad(p.day)}T${pad(p.hour)}:00`
}

export function buildTimeAxis(pastDays = 3, totalDays = 8, date = new Date()) {
  const p = istParts(date)
  const start = Date.UTC(p.year, p.month - 1, p.day) - pastDays * 86400000
  const times = []
  for (let i = 0; i < totalDays * 24; i += 1) {
    const d = new Date(start + i * 3600000)
    times.push(
      `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}T${pad(d.getUTCHours())}:00`
    )
  }
  return times
}

function parseKey(key) {
  const [d, t] = key.split('T')
  const [y, m, dd] = d.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, dd, Number(t.slice(0, 2))))
}

const dayFmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', weekday: 'short', day: '2-digit', month: 'short' })

export function formatHour(key) {
  if (!key) return ''
  const d = parseKey(key)
  return `${dayFmt.format(d)} · ${pad(d.getUTCHours())}:00 IST`
}

export function formatClock(key) {
  return key ? key.slice(11, 16) : ''
}

export function formatShort(key) {
  if (!key) return ''
  const d = parseKey(key)
  return `${dayFmt.format(d).replace(',', '')} ${pad(d.getUTCHours())}h`
}
