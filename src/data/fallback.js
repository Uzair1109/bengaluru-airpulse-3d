import { NEIGHBORHOODS } from './neighborhoods.js'
import { pm25ToAqi, pm10ToAqi } from '../utils/aqi.js'
import { buildTimeAxis } from '../utils/time.js'

function mulberry32(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function hashString(s) {
  let h = 2166136261
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

function normal(rng) {
  const u = Math.max(rng(), 1e-9)
  const v = rng()
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)
}

function bump(h, mu, s) {
  const d = Math.min(Math.abs(h - mu), 24 - Math.abs(h - mu))
  return Math.exp(-(d * d) / (2 * s * s))
}

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))
const r1 = (v) => Math.round(v * 10) / 10

const MICRO = {
  central: { t: 0.7, w: -1.2 },
  residential: { t: 0.1, w: -0.3 },
  tech: { t: 0.4, w: 0.2 },
  traffic: { t: 0.8, w: -0.8 },
  industrial: { t: 0.5, w: 0.3 },
  green: { t: -0.9, w: 1.6 }
}

export function buildFallback(date = new Date()) {
  const times = buildTimeAxis(3, 8, date)
  const total = times.length
  const days = total / 24
  const globalRng = mulberry32(20240611)
  const dayShift = Array.from({ length: days }, () => ({
    t: normal(globalRng) * 1.4,
    h: normal(globalRng) * 6,
    w: normal(globalRng) * 2,
    p: normal(globalRng) * 1.6
  }))
  const cityNoise = Array.from({ length: total }, () => ({
    t: normal(globalRng),
    h: normal(globalRng),
    w: normal(globalRng),
    p: normal(globalRng),
    rain: globalRng()
  }))

  const areas = {}
  for (const area of NEIGHBORHOODS) {
    const rng = mulberry32(hashString(area.id))
    const micro = MICRO[area.type]
    const aq = { usAqi: [], pm25: [], pm10: [], no2: [], so2: [], co: [], o3: [] }
    const wx = { temperature: [], humidity: [], windSpeed: [], windDir: [], pressure: [], precip: [] }
    let ar = 0
    let wind = 9
    for (let i = 0; i < total; i += 1) {
      const h = i % 24
      const d = dayShift[Math.floor(i / 24)]
      const cn = cityNoise[i]
      const T = 23 + d.t + 4.8 * Math.sin((2 * Math.PI * (h - 9)) / 24) + micro.t + cn.t * 0.35 + normal(rng) * 0.25
      const RH = clamp(72 - 3.5 * (T - 23) + d.h + cn.h * 2 + normal(rng) * 1.5, 24, 98)
      wind = 0.55 * wind + 0.45 * (9 + d.w + 4.3 * Math.sin((2 * Math.PI * (h - 10)) / 24) + micro.w + cn.w * 1.3)
      const W = Math.max(0.8, wind + normal(rng) * 0.7)
      const P = 912.5 + d.p + 1.5 * Math.sin((2 * Math.PI * (h - 4)) / 12) + cn.p * 0.15
      const WD = (65 + cn.w * 28 + normal(rng) * 10 + 360) % 360
      const rainy = cn.rain > 0.985 && h >= 14 && h <= 22
      const precip = rainy ? r1(0.2 + rng() * 1.4) : 0

      const rush = 1 + 0.4 * bump(h, 9, 1.8) + 0.52 * bump(h, 20, 2.2) - 0.2 * bump(h, 14.5, 3)
      const night = 1 + 0.16 * bump(h, 3, 3)
      const met =
        Math.exp(-0.085 * (W - 9)) * (1 + 0.0065 * (RH - 65)) * (1 - 0.014 * (T - 23)) * (1 + 0.012 * (P - 912.5))
      ar = ar * 0.88 + normal(rng) * 0.06
      let pm25 = area.base * area.bias * rush * night * met * (1 + ar)
      if (rainy) pm25 *= 0.7
      pm25 = Math.max(3, pm25)
      const pm10 = pm25 * 1.55 + 10 + normal(rng) * 2.5
      const no2 = Math.max(2, (10 + 0.55 * pm25) * (0.9 + 0.2 * bump(h, 9, 2) + 0.25 * bump(h, 20, 2.4)) + normal(rng))
      const so2 = Math.max(0.5, 3 + 0.06 * pm25 + (area.type === 'industrial' ? 4 : 0) + normal(rng) * 0.4)
      const co = Math.max(120, 190 + 7.5 * pm25 + normal(rng) * 12)
      const o3 = Math.max(4, 38 + 40 * bump(h, 14.5, 3.2) - 0.35 * pm25 + normal(rng) * 2.5)
      const usAqi = Math.max(pm25ToAqi(pm25), pm10ToAqi(pm10))

      aq.usAqi.push(Math.round(usAqi))
      aq.pm25.push(r1(pm25))
      aq.pm10.push(r1(pm10))
      aq.no2.push(r1(no2))
      aq.so2.push(r1(so2))
      aq.co.push(Math.round(co))
      aq.o3.push(r1(o3))
      wx.temperature.push(r1(T))
      wx.humidity.push(Math.round(RH))
      wx.windSpeed.push(r1(W))
      wx.windDir.push(Math.round(WD))
      wx.pressure.push(r1(P))
      wx.precip.push(precip)
    }
    areas[area.id] = { aq, wx }
  }
  return { times, areas, fetchedAt: Date.now(), source: 'offline' }
}
