import { useEffect, useMemo, useRef } from 'react'
import { GLASS } from './ui.js'
import { ChevronIcon, PauseIcon, PlayIcon, SlidersIcon } from './icons.jsx'

const PRESETS = [
  { label: 'Calm Night', temperature: 19, humidity: 86, windSpeed: 2 },
  { label: 'Breezy Afternoon', temperature: 29, humidity: 45, windSpeed: 15 },
  { label: 'High Wind Dispersion', temperature: 26, humidity: 55, windSpeed: 22 }
]

const LIMITS = {
  temperature: { min: 10, max: 42, step: 0.5, label: 'Temperature', unit: '°C' },
  humidity: { min: 10, max: 100, step: 1, label: 'Humidity', unit: '%' },
  windSpeed: { min: 0, max: 30, step: 0.5, label: 'Wind speed', unit: 'km/h' }
}

function SimSlider({ field, value, forecast, range, onChange }) {
  const l = LIMITS[field]
  const outside = range && (value < range[0] - 0.01 || value > range[1] + 0.01)
  return (
    <label className="block">
      <span className="flex items-baseline justify-between">
        <span className="text-xs font-medium text-slate-900">{l.label}</span>
        <span className="tabular text-xs text-slate-900">
          {Number(value).toFixed(field === 'humidity' ? 0 : 1)} {l.unit}
        </span>
      </span>
      <input
        type="range"
        className="ap-range"
        min={l.min}
        max={l.max}
        step={l.step}
        value={value}
        onChange={(e) => onChange({ [field]: Number(e.target.value) })}
        aria-label={l.label}
      />
      <span className="text-[11px] text-slate-500">
        Forecast {Number(forecast).toFixed(field === 'humidity' ? 0 : 1)} {l.unit}
      </span>
      {outside && (
        <span className="mt-0.5 block text-[11px] text-amber-600">
          Outside fitted range {range[0].toFixed(0)}–{range[1].toFixed(0)} {l.unit}: extrapolated
        </span>
      )}
    </label>
  )
}

export default function BottomBar({
  hour,
  onHour,
  playing,
  onPlay,
  hourLabel,
  nowHour,
  mode,
  onMode,
  sim,
  simValues,
  forecast,
  ranges,
  simOpen,
  onSimOpen,
  onSim,
  onPreset,
  onReset
}) {
  const ref = useRef(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return undefined
    const update = () => document.documentElement.style.setProperty('--bar-h', `${el.offsetHeight + 12}px`)
    update()
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const track = useMemo(() => {
    const stops = []
    for (let h = 0; h <= 72; h += 1) {
      const clock = (nowHour + h) % 24
      const night = clock >= 19 || clock < 6
      const color = night ? '#CBD5E1' : '#E8EDF3'
      const a = ((h - 0.5) / 72) * 100
      const b = ((h + 0.5) / 72) * 100
      stops.push(`${color} ${Math.max(0, a).toFixed(2)}% ${Math.min(100, b).toFixed(2)}%`)
    }
    return `linear-gradient(to right, ${stops.join(', ')})`
  }, [nowHour])

  const effective = sim.active ? 'model' : mode

  return (
    <div
      ref={ref}
      className={`${GLASS} absolute bottom-3 left-3 right-3 z-20 mx-auto max-w-3xl rounded-2xl p-3 sm:bottom-4 sm:p-4 lg:left-4 lg:right-4`}
    >
      {simOpen && (
        <div className="mb-3 border-b border-slate-200 pb-3">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500">What-if climate simulator</p>
            <div className="flex flex-wrap items-center gap-1.5">
              {PRESETS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => onPreset(p)}
                  className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-900 hover:bg-slate-50"
                >
                  {p.label}
                </button>
              ))}
              <button
                type="button"
                onClick={onReset}
                disabled={!sim.active}
                className="rounded-full px-2.5 py-1 text-[11px] font-medium text-slate-500 hover:text-slate-900 disabled:opacity-40"
              >
                Reset
              </button>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-x-6 gap-y-2 sm:grid-cols-3">
            <SimSlider field="temperature" value={simValues.temperature} forecast={forecast.temperature} range={ranges.temperature} onChange={onSim} />
            <SimSlider field="humidity" value={simValues.humidity} forecast={forecast.humidity} range={ranges.humidity} onChange={onSim} />
            <SimSlider field="windSpeed" value={simValues.windSpeed} forecast={forecast.windSpeed} range={ranges.windSpeed} onChange={onSim} />
          </div>
          <p className="mt-2 text-[11px] text-slate-500">
            {sim.active
              ? 'Scenario weather is applied city-wide to every area’s fitted OLS equation. Reset to follow the forecast.'
              : 'Move a slider or pick a preset to override the weather and re-run the OLS prediction.'}
          </p>
        </div>
      )}

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onPlay}
          aria-label={playing ? 'Pause timeline' : 'Play timeline'}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-900 text-white hover:bg-slate-800"
        >
          {playing ? <PauseIcon width={14} height={14} /> : <PlayIcon width={14} height={14} />}
        </button>
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-2">
            <p className="truncate text-sm font-medium text-slate-900">{hourLabel}</p>
            <p className="tabular shrink-0 text-xs text-slate-500">{hour === 0 ? 'Now' : `+${hour}h`}</p>
          </div>
          <input
            type="range"
            className="ap-range"
            min={0}
            max={72}
            step={1}
            value={hour}
            onChange={(e) => onHour(Number(e.target.value))}
            aria-label="Forecast hour"
            style={{ '--track': track }}
          />
          <div className="relative -mt-1 h-3 text-[10px] text-slate-500">
            <span className="absolute left-0">Now (0h)</span>
            <span className="absolute left-1/3 -translate-x-1/2">+24h</span>
            <span className="absolute left-2/3 -translate-x-1/2">+48h</span>
            <span className="absolute right-0">+72h</span>
          </div>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-xl bg-slate-100 p-0.5" role="group" aria-label="Data source">
          {[
            ['model', 'OLS prediction'],
            ['forecast', 'Open-Meteo forecast']
          ].map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => onMode(key)}
              disabled={sim.active}
              aria-pressed={effective === key}
              className={`rounded-[10px] px-2.5 py-1 text-[11px] font-medium transition ${
                effective === key ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-900'
              } disabled:cursor-not-allowed`}
            >
              {label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => onSimOpen(!simOpen)}
          aria-expanded={simOpen}
          className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-medium text-slate-900 hover:bg-slate-50"
        >
          <SlidersIcon width={14} height={14} />
          Climate simulator
          {sim.active && <span className="h-1.5 w-1.5 rounded-full bg-sky-500" />}
          <ChevronIcon dir={simOpen ? 'down' : 'up'} width={14} height={14} />
        </button>
      </div>
    </div>
  )
}
