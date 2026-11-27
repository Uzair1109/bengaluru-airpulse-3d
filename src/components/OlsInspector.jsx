import { useEffect, useMemo, useState } from 'react'
import { FEATURES, TRAIN_HOURS, predict } from '../utils/regression.js'
import { NEIGHBORHOODS } from '../data/neighborhoods.js'
import { formatShort } from '../utils/time.js'
import { fmt, plain, signed } from './ui.js'
import { CloseIcon } from './icons.jsx'
import { FitChart, ResidualChart } from './Charts.jsx'

function Metric({ label, value, hint }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3">
      <p className="text-[11px] uppercase tracking-wider text-slate-500">{label}</p>
      <p className="tabular mt-1 text-xl font-semibold tracking-tight text-slate-900">{value}</p>
      <p className="mt-0.5 text-[11px] text-slate-500">{hint}</p>
    </div>
  )
}

function Section({ title, children }) {
  return (
    <section className="border-t border-slate-200 px-5 py-5 sm:px-7">
      <h3 className="mb-3 text-[11px] font-medium uppercase tracking-wider text-slate-500">{title}</h3>
      {children}
    </section>
  )
}

export default function OlsInspector({ models, data, zones, selectedId, hourLabel, simActive, onClose }) {
  const [key, setKey] = useState(selectedId || 'city')

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const model = key === 'city' ? models.city : models.areas[key]
  const zone = key === 'city' ? null : zones.find((z) => z.id === key)
  const title = key === 'city' ? 'Citywide mean of 50 areas' : zone ? zone.name : ''

  const labels = useMemo(() => (model ? model.indices.map((i) => formatShort(data.times[i])) : []), [model, data])

  const inputs = useMemo(() => {
    if (zone) return zone.weather
    const avg = (f) => zones.reduce((s, z) => s + z.weather[f], 0) / zones.length
    return {
      temperature: avg('temperature'),
      humidity: avg('humidity'),
      windSpeed: avg('windSpeed'),
      pressure: avg('pressure')
    }
  }, [zone, zones])

  if (!model) return null

  const yhat = predict(model, inputs)
  const eq = [
    `${plain(model.beta0, 2)}`,
    ...model.coefficients.map((c) => `${signed(c.beta, 3)}·${c.symbol}`)
  ]

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/20 backdrop-blur-[2px] sm:items-center sm:p-6"
      onClick={onClose}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="OLS Model and Math Inspector"
        onClick={(e) => e.stopPropagation()}
        className="max-h-[94vh] w-full max-w-4xl overflow-y-auto rounded-t-3xl border border-slate-200 bg-white shadow-xl scrollbar-thin sm:rounded-3xl"
      >
        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-slate-200 bg-white/95 px-5 py-4 backdrop-blur sm:px-7">
          <div>
            <h2 className="text-lg font-semibold tracking-tight text-slate-900">OLS Model &amp; Math Inspector</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Multiple linear regression of PM2.5 on weather, fitted live on the last {TRAIN_HOURS} hours
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close inspector"
            className="rounded-xl p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            <CloseIcon />
          </button>
        </div>

        <div className="px-5 py-5 sm:px-7">
          <label className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
            Model for
            <select
              value={key}
              onChange={(e) => setKey(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-400"
            >
              <option value="city">Citywide mean (50 areas)</option>
              {NEIGHBORHOODS.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </label>

          <div className="mt-4 rounded-2xl bg-slate-50 p-4">
            <p className="text-[11px] uppercase tracking-wider text-slate-500">Fitted equation · {title}</p>
            <p className="mt-2 font-mono text-[13px] leading-relaxed text-slate-900">
              <span className="text-slate-500">ŷ (PM2.5) = </span>
              {eq[0]} {eq.slice(1).join(' ')}
            </p>
            <p className="mt-2 font-mono text-[11px] text-slate-500">
              ŷ = β₀ + β₁·Temperature + β₂·Humidity + β₃·WindSpeed + β₄·Pressure
            </p>
          </div>
        </div>

        <Section title="Goodness of fit">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
            <Metric label="R²" value={fmt(model.r2, 4)} hint="variance explained" />
            <Metric label="Adjusted R²" value={fmt(model.adjR2, 4)} hint={`n=${model.n}, df=${model.df}`} />
            <Metric label="MAE" value={fmt(model.mae, 2)} hint="µg/m³" />
            <Metric label="RMSE" value={fmt(model.rmse, 2)} hint="µg/m³" />
            <Metric label="Mean PM2.5" value={fmt(model.meanY, 1)} hint={`σ ${fmt(model.sdY, 1)} µg/m³`} />
          </div>
        </Section>

        <Section title="Coefficients (raw physical units)">
          <div className="overflow-x-auto scrollbar-thin">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="text-[11px] uppercase tracking-wider text-slate-500">
                  <th className="pb-2 pr-4 font-medium">Term</th>
                  <th className="pb-2 pr-4 text-right font-medium">β</th>
                  <th className="pb-2 pr-4 text-right font-medium">Std β</th>
                  <th className="pb-2 pr-4 text-right font-medium">Std error</th>
                  <th className="pb-2 pr-4 text-right font-medium">t-stat</th>
                  <th className="pb-2 font-medium">Effect on PM2.5</th>
                </tr>
              </thead>
              <tbody className="tabular">
                <tr className="border-t border-slate-100">
                  <td className="py-2 pr-4 text-slate-900">β₀ Intercept</td>
                  <td className="py-2 pr-4 text-right font-mono text-slate-900">{plain(model.beta0, 3)}</td>
                  <td className="py-2 pr-4 text-right text-slate-500">—</td>
                  <td className="py-2 pr-4 text-right font-mono text-slate-500">{fmt(model.seIntercept, 3)}</td>
                  <td className="py-2 pr-4 text-right text-slate-500">—</td>
                  <td className="py-2 text-xs text-slate-500">Baseline at zero for all inputs</td>
                </tr>
                {model.coefficients.map((c) => (
                  <tr key={c.key} className="border-t border-slate-100">
                    <td className="py-2 pr-4 text-slate-900">
                      {c.greek} {c.label} <span className="text-slate-500">({c.unit})</span>
                    </td>
                    <td className="py-2 pr-4 text-right font-mono text-slate-900">{plain(c.beta, 4)}</td>
                    <td className="py-2 pr-4 text-right font-mono text-slate-900">{c.dropped ? '—' : plain(c.stdBeta, 3)}</td>
                    <td className="py-2 pr-4 text-right font-mono text-slate-500">{fmt(c.se, 4)}</td>
                    <td className="py-2 pr-4 text-right font-mono text-slate-500">{fmt(c.t, 2)}</td>
                    <td className="py-2 text-xs text-slate-500">
                      {c.dropped
                        ? 'Constant in window, dropped'
                        : `${c.beta < 0 ? 'Lowers' : 'Raises'} by ${Math.abs(c.beta).toFixed(2)} µg/m³ per +1 ${c.unit}`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>

        <Section title={`Evaluation at ${hourLabel}${simActive ? ' · simulated weather' : ''}`}>
          <div className="grid gap-2 sm:grid-cols-5">
            <div className="rounded-xl border border-slate-200 p-3 sm:col-span-1">
              <p className="text-[11px] text-slate-500">β₀</p>
              <p className="tabular font-mono text-sm text-slate-900">{plain(model.beta0, 2)}</p>
            </div>
            {model.coefficients.map((c) => (
              <div key={c.key} className="rounded-xl border border-slate-200 p-3">
                <p className="text-[11px] text-slate-500">
                  {c.greek}·{c.symbol} = {plain(c.beta, 3)} × {fmt(inputs[c.key], 1)}
                </p>
                <p className="tabular font-mono text-sm text-slate-900">{plain(c.beta * inputs[c.key], 2)}</p>
              </div>
            ))}
          </div>
          <p className="mt-3 text-sm text-slate-900">
            Predicted PM2.5 <span className="tabular font-mono font-semibold">{fmt(yhat, 2)} µg/m³</span>
            <span className="text-slate-500"> (sum of the terms above)</span>
          </p>
        </Section>

        <Section title="Observed vs fitted PM2.5 · last 72 h">
          <div className="mb-2 flex items-center gap-4 text-xs text-slate-500">
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-0.5 w-5 bg-slate-900" /> Observed
            </span>
            <span className="flex items-center gap-1.5">
              <svg width="20" height="4" aria-hidden="true">
                <line x1="0" y1="2" x2="20" y2="2" stroke="#2563EB" strokeWidth="2" strokeDasharray="5 3" />
              </svg>
              OLS fitted
            </span>
          </div>
          <FitChart labels={labels} observed={model.observed} fitted={model.fitted} unit="µg/m³" />
        </Section>

        <Section title="Residuals (y − ŷ)">
          <ResidualChart labels={labels} residuals={model.residuals} unit="µg/m³" />
          <details className="mt-3 rounded-xl border border-slate-200">
            <summary className="cursor-pointer select-none px-4 py-2.5 text-sm text-slate-900">
              Residual table ({model.n} rows)
            </summary>
            <div className="max-h-64 overflow-auto border-t border-slate-200 scrollbar-thin">
              <table className="tabular w-full text-right text-xs">
                <thead className="sticky top-0 bg-white text-[11px] uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-2 text-left font-medium">Hour (IST)</th>
                    <th className="px-4 py-2 font-medium">y observed</th>
                    <th className="px-4 py-2 font-medium">ŷ fitted</th>
                    <th className="px-4 py-2 font-medium">y − ŷ</th>
                  </tr>
                </thead>
                <tbody className="font-mono text-slate-900">
                  {model.residuals.map((r, i) => (
                    <tr key={i} className="border-t border-slate-100">
                      <td className="px-4 py-1.5 text-left font-sans text-slate-500">{labels[i]}</td>
                      <td className="px-4 py-1.5">{model.observed[i].toFixed(2)}</td>
                      <td className="px-4 py-1.5">{model.fitted[i].toFixed(2)}</td>
                      <td className="px-4 py-1.5">{plain(r, 2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </Section>

        <Section title="How the model is solved">
          <ol className="list-decimal space-y-2 pl-5 text-sm leading-relaxed text-slate-900 marker:text-slate-500">
            <li>
              Build the design matrix <span className="whitespace-nowrap font-medium">X</span> (n × 5) with a column of ones and the four
              weather variables, and the response <span className="whitespace-nowrap font-medium">y</span> = hourly PM2.5.
            </li>
            <li>
              Standardise each predictor, <span className="whitespace-nowrap font-medium">z = (x − μ) / σ</span>, so the normal equations are
              well conditioned.
            </li>
            <li>
              Solve <span className="whitespace-nowrap font-medium">γ = (ZᵀZ)⁻¹ Zᵀy</span> by Gauss–Jordan elimination with partial pivoting.
            </li>
            <li>
              Map back to physical units: <span className="whitespace-nowrap font-medium">βⱼ = γⱼ / σⱼ</span> and{' '}
              <span className="whitespace-nowrap font-medium">β₀ = ȳ − Σ βⱼ μⱼ</span>.
            </li>
            <li>
              <span className="whitespace-nowrap font-medium">R² = 1 − SSE/SST</span>, <span className="whitespace-nowrap font-medium">Adj R² = 1 − (1 − R²)(n − 1)/(n − p − 1)</span>,{' '}
              <span className="whitespace-nowrap font-medium">MAE = Σ|eᵢ|/n</span>, <span className="whitespace-nowrap font-medium">RMSE = √(SSE/n)</span>.
            </li>
          </ol>
          <div className="mt-4 overflow-x-auto scrollbar-thin">
            <table className="tabular w-full min-w-[420px] text-right text-xs">
              <thead className="text-[11px] uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="py-1.5 pr-4 text-left font-medium">Predictor</th>
                  <th className="py-1.5 pr-4 font-medium">Mean μ</th>
                  <th className="py-1.5 font-medium">Std dev σ</th>
                </tr>
              </thead>
              <tbody className="font-mono text-slate-900">
                {FEATURES.map((f, j) => (
                  <tr key={f.key} className="border-t border-slate-100">
                    <td className="py-1.5 pr-4 text-left font-sans text-slate-900">
                      {f.label} ({f.unit})
                    </td>
                    <td className="py-1.5 pr-4">{model.means[j].toFixed(3)}</td>
                    <td className="py-1.5">{model.sds[j].toFixed(3)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-4 text-xs leading-relaxed text-slate-500">
            With only {TRAIN_HOURS} hourly samples, and temperature, humidity and wind all following the same daily cycle, the
            predictors are correlated. Coefficients describe association in this window, not physical causation, and
            predictions far outside the observed weather range should be read as indicative.
          </p>
        </Section>
      </div>
    </div>
  )
}
