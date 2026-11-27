const PM25 = [
  [0, 12, 0, 50],
  [12.1, 35.4, 51, 100],
  [35.5, 55.4, 101, 150],
  [55.5, 150.4, 151, 200],
  [150.5, 250.4, 201, 300],
  [250.5, 350.4, 301, 400],
  [350.5, 500.4, 401, 500]
]

const PM10 = [
  [0, 54, 0, 50],
  [55, 154, 51, 100],
  [155, 254, 101, 150],
  [255, 354, 151, 200],
  [355, 424, 201, 300],
  [425, 504, 301, 400],
  [505, 604, 401, 500]
]

function interpolate(table, c) {
  if (!Number.isFinite(c) || c < 0) return 0
  for (const [cl, ch, il, ih] of table) {
    if (c <= ch + 0.0999) {
      const cc = Math.max(c, cl)
      return Math.round(((ih - il) / (ch - cl)) * (cc - cl) + il)
    }
  }
  return 500
}

export const pm25ToAqi = (c) => interpolate(PM25, c)
export const pm10ToAqi = (c) => interpolate(PM10, c)

export const COLORS = {
  good: { hex: '#10B981', rgb: [16, 185, 129] },
  moderate: { hex: '#F59E0B', rgb: [245, 158, 11] },
  poor: { hex: '#EF4444', rgb: [239, 68, 68] }
}

export function categorize(aqi) {
  if (aqi <= 50) {
    return { key: 'good', label: 'Clean', range: '0–50', ...COLORS.good, text: 'text-emerald-600', soft: 'bg-emerald-50', ring: 'ring-emerald-200' }
  }
  if (aqi <= 100) {
    return { key: 'moderate', label: 'Moderate', range: '51–100', ...COLORS.moderate, text: 'text-amber-600', soft: 'bg-amber-50', ring: 'ring-amber-200' }
  }
  return { key: 'poor', label: 'High Alert', range: '101+', ...COLORS.poor, text: 'text-red-600', soft: 'bg-red-50', ring: 'ring-red-200' }
}

export const POLLUTANTS = [
  { key: 'pm25', label: 'PM2.5', unit: 'µg/m³' },
  { key: 'pm10', label: 'PM10', unit: 'µg/m³' },
  { key: 'no2', label: 'NO₂', unit: 'µg/m³' },
  { key: 'so2', label: 'SO₂', unit: 'µg/m³' },
  { key: 'co', label: 'CO', unit: 'µg/m³' },
  { key: 'o3', label: 'O₃', unit: 'µg/m³' }
]
