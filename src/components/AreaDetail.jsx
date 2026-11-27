import { POLLUTANTS } from '../utils/aqi.js'
import { compass, fmt } from './ui.js'
import { CloseIcon } from './icons.jsx'

function Stat({ label, value, unit }) {
  return (
    <div className="rounded-xl border border-slate-200/80 bg-white px-2.5 py-2">
      <p className="text-[11px] text-slate-500">{label}</p>
      <p className="tabular mt-0.5 text-sm font-semibold text-slate-900">
        {value}
        {unit && <span className="ml-1 text-[10px] font-normal text-slate-500">{unit}</span>}
      </p>
    </div>
  )
}

export default function AreaDetail({ zone, hourLabel, simActive, onClose, compact = false }) {
  const w = zone.weather
  const values = {
    pm25: fmt(zone.pm25, 1),
    pm10: fmt(zone.pm10, 1),
    no2: fmt(zone.no2, 1),
    so2: fmt(zone.so2, 1),
    co: fmt(zone.co, 0),
    o3: fmt(zone.o3, 1)
  }
  return (
    <div className={compact ? 'p-3.5' : 'p-4'}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="truncate text-base font-semibold tracking-tight text-slate-900">{zone.name}</h2>
          <p className="text-xs text-slate-500">
            {zone.typeLabel} · {zone.region} Bengaluru
          </p>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close details"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            <CloseIcon width={16} height={16} />
          </button>
        )}
      </div>

      <div className="mt-3 flex items-end justify-between gap-3">
        <div className="flex items-end gap-2">
          <span className="tabular text-4xl font-semibold leading-none tracking-tight text-slate-900">{zone.aqi}</span>
          <div className="pb-0.5">
            <p className="text-[11px] uppercase tracking-wider text-slate-500">US AQI</p>
            <span
              className="inline-block rounded-md px-1.5 py-0.5 text-[11px] font-medium text-white"
              style={{ background: zone.category.hex }}
            >
              {zone.category.label}
            </span>
          </div>
        </div>
        <p className="max-w-[9rem] text-right text-[11px] leading-tight text-slate-500">{hourLabel}</p>
      </div>

      <div className="mt-3 grid grid-cols-3 gap-1.5">
        {POLLUTANTS.map((p) => (
          <Stat key={p.key} label={p.label} value={values[p.key]} unit={compact ? '' : p.unit} />
        ))}
      </div>

      <div className="my-3 h-px bg-slate-200" />
      <p className="mb-1.5 text-[11px] font-medium uppercase tracking-wider text-slate-500">
        Weather{simActive ? ' · simulated' : ''}
      </p>
      <div className="grid grid-cols-4 gap-1.5">
        <Stat label="Temp" value={fmt(w.temperature, 1)} unit="°C" />
        <Stat label="Humidity" value={fmt(w.humidity, 0)} unit="%" />
        <Stat label="Wind" value={fmt(w.windSpeed, 1)} unit="km/h" />
        <Stat label="Pressure" value={fmt(w.pressure, 0)} unit="hPa" />
      </div>
      <p className="mt-2 text-[11px] text-slate-500">
        Wind from {compass(w.windDir)} · precipitation {fmt(w.precip, 1)} mm
      </p>

      {zone.predicted && (
        <p className="mt-2 rounded-lg bg-slate-50 px-2.5 py-2 text-[11px] leading-relaxed text-slate-500">
          PM2.5 and AQI are OLS-model estimates. Open-Meteo reference: PM2.5 {fmt(zone.ref.pm25, 1)} µg/m³, US AQI{' '}
          {zone.ref.usAqi}.
        </p>
      )}
    </div>
  )
}
