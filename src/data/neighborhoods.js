export const ZONE_TYPES = {
  central: { label: 'Central', radius: 1350, base: 27 },
  residential: { label: 'Residential', radius: 1650, base: 22 },
  tech: { label: 'Tech Corridor', radius: 1900, base: 28 },
  traffic: { label: 'Traffic Hub', radius: 1450, base: 36 },
  industrial: { label: 'Industrial', radius: 2100, base: 44 },
  green: { label: 'Green / Outskirts', radius: 2400, base: 10.5 }
}

const raw = [
  ['MG Road', 'Central', 12.9756, 77.6068, 'central', 1.05],
  ['Shivajinagar', 'Central', 12.9857, 77.6057, 'central', 1.1],
  ['Majestic', 'Central', 12.9767, 77.5713, 'traffic', 1.12],
  ['Cubbon Park', 'Central', 12.9763, 77.5929, 'green', 1.25],
  ['Richmond Town', 'Central', 12.9645, 77.6023, 'central', 0.98],
  ['Basavanagudi', 'Central', 12.9422, 77.5736, 'residential', 1.0],
  ['Malleshwaram', 'Central', 13.0035, 77.5647, 'residential', 1.05],
  ['Rajajinagar', 'Central', 12.9916, 77.5521, 'residential', 1.08],
  ['Sadashivanagar', 'Central', 13.0068, 77.5813, 'residential', 0.85],
  ['Frazer Town', 'Central', 13.0006, 77.6139, 'residential', 1.04],
  ['Ulsoor', 'Central', 12.9826, 77.62, 'central', 1.0],
  ['Vasanth Nagar', 'Central', 12.989, 77.592, 'central', 0.97],

  ['Jayanagar', 'South', 12.9308, 77.5838, 'residential', 0.98],
  ['JP Nagar', 'South', 12.9063, 77.5857, 'residential', 0.95],
  ['BTM Layout', 'South', 12.9166, 77.6101, 'residential', 1.06],
  ['Koramangala', 'South', 12.9352, 77.6245, 'tech', 1.02],
  ['HSR Layout', 'South', 12.9116, 77.6474, 'residential', 1.0],
  ['Bannerghatta Road', 'South', 12.893, 77.597, 'traffic', 0.98],
  ['Banashankari', 'South', 12.9255, 77.5468, 'residential', 1.0],
  ['Uttarahalli', 'South', 12.904, 77.54, 'residential', 0.92],
  ['Kanakapura Road', 'South', 12.877, 77.56, 'green', 1.35],
  ['Harohalli', 'South', 12.667, 77.467, 'industrial', 0.72],
  ['Electronic City', 'South', 12.8452, 77.6602, 'tech', 1.12],
  ['Bommanahalli', 'South', 12.9081, 77.6238, 'traffic', 1.04],
  ['Silk Board Junction', 'South', 12.9177, 77.6233, 'traffic', 1.22],
  ['Hulimavu', 'South', 12.875, 77.6, 'residential', 0.9],

  ['Indiranagar', 'East', 12.9784, 77.6408, 'residential', 1.12],
  ['Domlur', 'East', 12.961, 77.6387, 'residential', 1.06],
  ['Marathahalli', 'East', 12.9591, 77.6974, 'traffic', 1.1],
  ['Whitefield', 'East', 12.9698, 77.75, 'tech', 1.02],
  ['KR Puram', 'East', 13.0035, 77.695, 'traffic', 1.12],
  ['Mahadevapura', 'East', 12.991, 77.697, 'tech', 1.08],
  ['Bellandur', 'East', 12.9304, 77.6784, 'tech', 1.05],
  ['Sarjapur Road', 'East', 12.91, 77.685, 'residential', 1.0],
  ['Varthur', 'East', 12.939, 77.741, 'green', 1.45],
  ['Hoodi', 'East', 12.992, 77.716, 'tech', 1.0],
  ['CV Raman Nagar', 'East', 12.985, 77.664, 'residential', 0.97],

  ['Hebbal', 'North', 13.0358, 77.597, 'traffic', 1.05],
  ['Yelahanka', 'North', 13.1007, 77.5963, 'green', 1.3],
  ['Sahakarnagar', 'North', 13.062, 77.59, 'residential', 0.9],
  ['RT Nagar', 'North', 13.021, 77.595, 'residential', 1.0],
  ['Jakkur', 'North', 13.078, 77.607, 'green', 1.2],
  ['Mathikere', 'North', 13.033, 77.564, 'residential', 0.95],
  ['Yeshwanthpur', 'North', 13.023, 77.551, 'traffic', 1.12],
  ['Vidyaranyapura', 'North', 13.078, 77.556, 'residential', 0.9],

  ['Peenya Industrial Area', 'West', 13.0285, 77.5197, 'industrial', 1.1],
  ['Vijayanagar', 'West', 12.9719, 77.53, 'residential', 1.0],
  ['Nagarbhavi', 'West', 12.96, 77.51, 'residential', 0.95],
  ['Kengeri', 'West', 12.917, 77.483, 'green', 1.4],
  ['Rajarajeshwari Nagar', 'West', 12.927, 77.519, 'residential', 0.92]
]

const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

export const NEIGHBORHOODS = raw.map(([name, region, lat, lng, type, bias]) => ({
  id: slug(name),
  name,
  region,
  lat,
  lng,
  type,
  typeLabel: ZONE_TYPES[type].label,
  radius: ZONE_TYPES[type].radius,
  base: ZONE_TYPES[type].base,
  bias
}))

export const REGIONS = ['Central', 'South', 'East', 'North', 'West']

export const BENGALURU = {
  center: [77.5946, 12.9716],
  zoom: 11.2,
  pitch: 52,
  bearing: -12,
  minZoom: 10,
  maxBounds: [
    [77.32, 12.62],
    [77.9, 13.25]
  ]
}
