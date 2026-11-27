import { NEIGHBORHOODS } from '../data/neighborhoods.js'
import { categorize, pm25ToAqi } from './aqi.js'
import { fitSeries, predict } from './regression.js'

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))

export function fitAllModels(data, nowIdx) {
  const areas = {}
  for (const a of NEIGHBORHOODS) {
    const d = data.areas[a.id]
    areas[a.id] = fitSeries(d.wx, d.aq.pm25, nowIdx)
  }
  const len = data.times.length
  const mean = (get) => {
    const out = new Array(len)
    for (let i = 0; i < len; i += 1) {
      let s = 0
      for (const a of NEIGHBORHOODS) s += get(data.areas[a.id])[i]
      out[i] = s / NEIGHBORHOODS.length
    }
    return out
  }
  const cityWx = {
    temperature: mean((d) => d.wx.temperature),
    humidity: mean((d) => d.wx.humidity),
    windSpeed: mean((d) => d.wx.windSpeed),
    pressure: mean((d) => d.wx.pressure)
  }
  const cityPm = mean((d) => d.aq.pm25)
  return { areas, city: fitSeries(cityWx, cityPm, nowIdx), cityWx, cityPm }
}

export function cityWeatherAt(models, idx) {
  return {
    temperature: models.cityWx.temperature[idx],
    humidity: models.cityWx.humidity[idx],
    windSpeed: models.cityWx.windSpeed[idx],
    pressure: models.cityWx.pressure[idx]
  }
}

export function computeFrame({ data, models, nowIdx, hour, sim, mode }) {
  const idx = nowIdx + hour
  const useModel = sim.active || mode === 'model'
  return NEIGHBORHOODS.map((area) => {
    const d = data.areas[area.id]
    const base = {
      temperature: d.wx.temperature[idx],
      humidity: d.wx.humidity[idx],
      windSpeed: d.wx.windSpeed[idx],
      windDir: d.wx.windDir[idx],
      pressure: d.wx.pressure[idx],
      precip: d.wx.precip[idx]
    }
    const weather = sim.active
      ? { ...base, temperature: sim.temperature, humidity: sim.humidity, windSpeed: sim.windSpeed }
      : base
    const ref = {
      usAqi: d.aq.usAqi[idx],
      pm25: d.aq.pm25[idx],
      pm10: d.aq.pm10[idx],
      no2: d.aq.no2[idx],
      so2: d.aq.so2[idx],
      co: d.aq.co[idx],
      o3: d.aq.o3[idx]
    }
    const model = models.areas[area.id]
    let pm25 = ref.pm25
    let aqi = ref.usAqi
    if (useModel && model) {
      pm25 = clamp(predict(model, weather), 3, 500)
      aqi = pm25ToAqi(pm25)
    }
    const category = categorize(aqi)
    return {
      ...area,
      aqi,
      pm25,
      pm10: ref.pm10,
      no2: ref.no2,
      so2: ref.so2,
      co: ref.co,
      o3: ref.o3,
      ref,
      weather,
      category,
      color: category.rgb,
      predicted: useModel && Boolean(model)
    }
  })
}

export function summarize(zones) {
  const counts = { good: 0, moderate: 0, poor: 0 }
  let sum = 0
  for (const z of zones) {
    counts[z.category.key] += 1
    sum += z.aqi
  }
  const mean = Math.round(sum / zones.length)
  const sorted = zones.slice().sort((a, b) => b.aqi - a.aqi)
  return {
    mean,
    category: categorize(mean),
    counts,
    worst: sorted.slice(0, 6),
    best: sorted.slice(-3).reverse()
  }
}

export function trainingRanges(data, nowIdx, hours = 72) {
  const fields = { temperature: 'temperature', humidity: 'humidity', windSpeed: 'windSpeed' }
  const out = {}
  for (const f of Object.keys(fields)) {
    let lo = Infinity
    let hi = -Infinity
    for (const a of NEIGHBORHOODS) {
      const arr = data.areas[a.id].wx[f]
      for (let i = nowIdx - hours + 1; i <= nowIdx; i += 1) {
        if (arr[i] < lo) lo = arr[i]
        if (arr[i] > hi) hi = arr[i]
      }
    }
    out[f] = [lo, hi]
  }
  return out
}
