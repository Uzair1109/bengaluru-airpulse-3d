import { NEIGHBORHOODS } from '../data/neighborhoods.js'

const AQ_URL = 'https://air-quality-api.open-meteo.com/v1/air-quality'
const WX_URL = 'https://api.open-meteo.com/v1/forecast'

const AQ_VARS = ['us_aqi', 'pm2_5', 'pm10', 'nitrogen_dioxide', 'sulphur_dioxide', 'carbon_monoxide', 'ozone']
const WX_VARS = [
  'temperature_2m',
  'relative_humidity_2m',
  'wind_speed_10m',
  'wind_direction_10m',
  'surface_pressure',
  'precipitation'
]

const BATCH_SIZE = 17
const TIMEOUT_MS = 15000

function chunk(list, size) {
  const out = []
  for (let i = 0; i < list.length; i += size) out.push(list.slice(i, i + size))
  return out
}

async function fetchJson(url) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)
  try {
    const res = await fetch(url, { signal: controller.signal })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    return await res.json()
  } finally {
    clearTimeout(timer)
  }
}

function buildUrl(base, areas, vars) {
  const params = new URLSearchParams({
    latitude: areas.map((a) => a.lat.toFixed(4)).join(','),
    longitude: areas.map((a) => a.lng.toFixed(4)).join(','),
    hourly: vars.join(','),
    past_days: '3',
    forecast_days: '5',
    timezone: 'Asia/Kolkata'
  })
  return `${base}?${params.toString().replace(/%2C/g, ',')}`
}

async function fetchBatch(base, areas, vars) {
  const json = await fetchJson(buildUrl(base, areas, vars))
  const list = Array.isArray(json) ? json : [json]
  if (list.length !== areas.length) throw new Error('Unexpected response size')
  return list
}

function fillSeries(arr, length, fallback) {
  const out = new Array(length)
  let last = null
  for (let i = 0; i < length; i += 1) {
    const v = arr && arr[i]
    if (v !== null && v !== undefined && Number.isFinite(v)) {
      out[i] = v
      last = v
    } else {
      out[i] = last
    }
  }
  let next = null
  for (let i = length - 1; i >= 0; i -= 1) {
    if (out[i] !== null) next = out[i]
    else out[i] = next !== null ? next : fallback
  }
  return out
}

export async function fetchLive(areas = NEIGHBORHOODS) {
  const groups = chunk(areas, BATCH_SIZE)
  const [aqResults, wxResults] = await Promise.all([
    Promise.all(groups.map((g) => fetchBatch(AQ_URL, g, AQ_VARS))),
    Promise.all(groups.map((g) => fetchBatch(WX_URL, g, WX_VARS)))
  ])

  const aqFlat = aqResults.flat()
  const wxFlat = wxResults.flat()
  const times = aqFlat[0]?.hourly?.time
  if (!times || times.length < 168) throw new Error('Incomplete time axis')
  const length = Math.min(times.length, wxFlat[0]?.hourly?.time?.length || 0)
  if (length < 168) throw new Error('Incomplete weather axis')

  const out = {}
  areas.forEach((area, i) => {
    const a = aqFlat[i].hourly
    const w = wxFlat[i].hourly
    out[area.id] = {
      aq: {
        usAqi: fillSeries(a.us_aqi, length, 50),
        pm25: fillSeries(a.pm2_5, length, 20),
        pm10: fillSeries(a.pm10, length, 40),
        no2: fillSeries(a.nitrogen_dioxide, length, 15),
        so2: fillSeries(a.sulphur_dioxide, length, 5),
        co: fillSeries(a.carbon_monoxide, length, 250),
        o3: fillSeries(a.ozone, length, 40)
      },
      wx: {
        temperature: fillSeries(w.temperature_2m, length, 24),
        humidity: fillSeries(w.relative_humidity_2m, length, 60),
        windSpeed: fillSeries(w.wind_speed_10m, length, 8),
        windDir: fillSeries(w.wind_direction_10m, length, 90),
        pressure: fillSeries(w.surface_pressure, length, 912),
        precip: fillSeries(w.precipitation, length, 0)
      }
    }
  })

  return { times: times.slice(0, length), areas: out, fetchedAt: Date.now(), source: 'live' }
}
