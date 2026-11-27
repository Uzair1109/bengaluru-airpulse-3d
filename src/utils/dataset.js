import { istNowKey } from './time.js'
import { TRAIN_HOURS } from './regression.js'
import { NEIGHBORHOODS } from '../data/neighborhoods.js'

export const FORECAST_HOURS = 72

export function nowIndex(times, nowKey = istNowKey()) {
  return times.indexOf(nowKey)
}

export function isUsable(data, nowKey = istNowKey()) {
  if (!data || !data.times || !data.areas) return false
  const idx = nowIndex(data.times, nowKey)
  if (idx < TRAIN_HOURS - 1 || idx + FORECAST_HOURS >= data.times.length) return false
  return NEIGHBORHOODS.every((a) => {
    const d = data.areas[a.id]
    return d && d.aq && d.wx && d.aq.pm25 && d.wx.temperature
  })
}

export function compactDataset(data) {
  const round = (arr, p) => arr.map((v) => Math.round(v * p) / p)
  const areas = {}
  for (const [id, d] of Object.entries(data.areas)) {
    areas[id] = {
      aq: {
        usAqi: d.aq.usAqi.map(Math.round),
        pm25: round(d.aq.pm25, 10),
        pm10: round(d.aq.pm10, 10),
        no2: round(d.aq.no2, 10),
        so2: round(d.aq.so2, 10),
        co: d.aq.co.map(Math.round),
        o3: round(d.aq.o3, 10)
      },
      wx: {
        temperature: round(d.wx.temperature, 10),
        humidity: d.wx.humidity.map(Math.round),
        windSpeed: round(d.wx.windSpeed, 10),
        windDir: d.wx.windDir.map(Math.round),
        pressure: round(d.wx.pressure, 10),
        precip: round(d.wx.precip, 10)
      }
    }
  }
  return { ...data, areas }
}
