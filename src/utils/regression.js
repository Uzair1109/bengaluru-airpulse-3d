export const FEATURES = [
  { key: 'temperature', label: 'Temperature', symbol: 'T', unit: '°C', greek: 'β₁' },
  { key: 'humidity', label: 'Humidity', symbol: 'RH', unit: '%', greek: 'β₂' },
  { key: 'windSpeed', label: 'Wind Speed', symbol: 'W', unit: 'km/h', greek: 'β₃' },
  { key: 'pressure', label: 'Pressure', symbol: 'P', unit: 'hPa', greek: 'β₄' }
]

export const TRAIN_HOURS = 72

function invert(matrix) {
  const n = matrix.length
  const a = matrix.map((row, i) => {
    const r = row.slice()
    for (let j = 0; j < n; j += 1) r.push(i === j ? 1 : 0)
    return r
  })
  for (let col = 0; col < n; col += 1) {
    let pivot = col
    for (let r = col + 1; r < n; r += 1) {
      if (Math.abs(a[r][col]) > Math.abs(a[pivot][col])) pivot = r
    }
    if (Math.abs(a[pivot][col]) < 1e-12) return null
    if (pivot !== col) {
      const tmp = a[col]
      a[col] = a[pivot]
      a[pivot] = tmp
    }
    const pv = a[col][col]
    for (let j = 0; j < 2 * n; j += 1) a[col][j] /= pv
    for (let r = 0; r < n; r += 1) {
      if (r === col) continue
      const f = a[r][col]
      if (f === 0) continue
      for (let j = 0; j < 2 * n; j += 1) a[r][j] -= f * a[col][j]
    }
  }
  return a.map((row) => row.slice(n))
}

function multiply(inv, vec) {
  return inv.map((row) => row.reduce((s, v, j) => s + v * vec[j], 0))
}

export function fitOLS(rows, y) {
  const n = y.length
  const p = FEATURES.length
  if (n < p + 3) return null

  const means = new Array(p).fill(0)
  const sds = new Array(p).fill(0)
  for (let j = 0; j < p; j += 1) {
    let s = 0
    for (let i = 0; i < n; i += 1) s += rows[i][j]
    means[j] = s / n
    let v = 0
    for (let i = 0; i < n; i += 1) v += (rows[i][j] - means[j]) ** 2
    sds[j] = Math.sqrt(v / n)
  }
  const active = []
  for (let j = 0; j < p; j += 1) if (sds[j] > 1e-9) active.push(j)
  const q = active.length

  const meanY = y.reduce((s, v) => s + v, 0) / n
  const sdY = Math.sqrt(y.reduce((s, v) => s + (v - meanY) ** 2, 0) / n)

  const X = rows.map((r) => [1, ...active.map((j) => (r[j] - means[j]) / sds[j])])
  const k = q + 1
  const xtx = Array.from({ length: k }, () => new Array(k).fill(0))
  const xty = new Array(k).fill(0)
  for (let i = 0; i < n; i += 1) {
    for (let a = 0; a < k; a += 1) {
      xty[a] += X[i][a] * y[i]
      for (let b = 0; b < k; b += 1) xtx[a][b] += X[i][a] * X[i][b]
    }
  }

  let inv = invert(xtx)
  let ridge = 0
  if (!inv) {
    ridge = 1e-6 * n
    const reg = xtx.map((r, i) => r.map((v, j) => (i === j && i > 0 ? v + ridge : v)))
    inv = invert(reg)
    if (!inv) return null
  }

  const g = multiply(inv, xty)
  const gamma = new Array(p).fill(0)
  active.forEach((j, idx) => {
    gamma[j] = g[idx + 1]
  })
  const beta = gamma.map((gv, j) => (sds[j] > 1e-9 ? gv / sds[j] : 0))
  const beta0 = g[0] - beta.reduce((s, b, j) => s + b * means[j], 0)

  const fitted = new Array(n)
  const residuals = new Array(n)
  let sse = 0
  let sst = 0
  let sae = 0
  for (let i = 0; i < n; i += 1) {
    let yh = beta0
    for (let j = 0; j < p; j += 1) yh += beta[j] * rows[i][j]
    fitted[i] = yh
    residuals[i] = y[i] - yh
    sse += residuals[i] ** 2
    sae += Math.abs(residuals[i])
    sst += (y[i] - meanY) ** 2
  }

  const df = n - q - 1
  const r2 = sst > 1e-12 ? 1 - sse / sst : 0
  const adjR2 = df > 0 ? 1 - (1 - r2) * ((n - 1) / df) : r2
  const s2 = df > 0 ? sse / df : 0

  const coefficients = FEATURES.map((f, j) => {
    const idx = active.indexOf(j)
    if (idx < 0) {
      return { ...f, beta: 0, stdBeta: 0, se: null, t: null, dropped: true }
    }
    const varGamma = s2 * inv[idx + 1][idx + 1]
    const se = Math.sqrt(Math.max(varGamma, 0)) / sds[j]
    return {
      ...f,
      beta: beta[j],
      stdBeta: sdY > 1e-12 ? gamma[j] / sdY : 0,
      se,
      t: se > 0 ? beta[j] / se : null,
      dropped: false
    }
  })

  const c = new Array(k).fill(0)
  c[0] = 1
  active.forEach((j, idx) => {
    c[idx + 1] = -means[j] / sds[j]
  })
  let varB0 = 0
  for (let a = 0; a < k; a += 1) for (let b = 0; b < k; b += 1) varB0 += c[a] * inv[a][b] * c[b]
  const seIntercept = Math.sqrt(Math.max(s2 * varB0, 0))

  return {
    beta0,
    seIntercept,
    coefficients,
    r2,
    adjR2,
    mae: sae / n,
    rmse: Math.sqrt(sse / n),
    n,
    df,
    q,
    sse,
    sst,
    fitted,
    residuals,
    observed: y.slice(),
    means,
    sds,
    meanY,
    sdY,
    standardizedIntercept: g[0],
    ridge
  }
}

export function predict(model, weather) {
  if (!model) return NaN
  let y = model.beta0
  for (const c of model.coefficients) y += c.beta * weather[c.key]
  return y
}

export function buildDesign(wx, indices) {
  const rows = []
  const keep = []
  for (const i of indices) {
    const r = [wx.temperature[i], wx.humidity[i], wx.windSpeed[i], wx.pressure[i]]
    if (r.every(Number.isFinite)) {
      rows.push(r)
      keep.push(i)
    }
  }
  return { rows, keep }
}

export function fitSeries(wx, pm25, nowIdx, hours = TRAIN_HOURS) {
  const start = nowIdx - hours + 1
  const indices = []
  for (let i = start; i <= nowIdx; i += 1) if (Number.isFinite(pm25[i])) indices.push(i)
  const { rows, keep } = buildDesign(wx, indices)
  const y = keep.map((i) => pm25[i])
  const model = fitOLS(rows, y)
  if (!model) return null
  model.indices = keep
  return model
}
