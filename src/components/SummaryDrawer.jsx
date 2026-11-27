import { GLASS } from './ui.js'
import { COLORS } from '../utils/aqi.js'
import { ChevronIcon, LayersIcon } from './icons.jsx'

function Row({ zone, onSelect, active }) {
  return (
    <li>
      <button
        type="button"
        onClick={() => onSelect(zone.id)}
        className={`flex w-full items-center gap-3 rounded-lg px-2 py-1.5 text-left hover:bg-slate-50 ${active ? 'bg-slate-50' : ''}`}
      >
        <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: zone.category.hex }} />
        <span className="min-w-0 flex-1 truncate text-sm text-slate-900">{zone.name}</span>
        <span className="tabular text-sm font-medium text-slate-900">{zone.aqi}</span>
      </button>
    </li>
  )
}

export default function SummaryDrawer({ open, onToggle, summary, hourLabel, modeLabel, selectedId, onSelect }) {
  if (!open) {
    return (
      <button
        type="button"
        onClick={onToggle}
        className={`${GLASS} absolute left-3 top-[4.75rem] z-20 flex items-center gap-2 rounded-2xl px-3 py-2 text-xs font-medium text-slate-900 sm:left-4 sm:top-24`}
      >
        <LayersIcon width={16} height={16} />
        City overview
        <span className="tabular rounded-md px-1.5 py-0.5 text-white" style={{ background: summary.category.hex }}>
          {summary.mean}
        </span>
      </button>
    )
  }
  const total = summary.counts.good + summary.counts.moderate + summary.counts.poor
  const segs = [
    ['good', 'Clean', '0–50'],
    ['moderate', 'Moderate', '51–100'],
    ['poor', 'High Alert', '101+']
  ]
  return (
    <aside
      className={`${GLASS} absolute left-3 top-[4.75rem] z-20 flex w-[19rem] max-w-[calc(100vw-1.5rem)] flex-col rounded-2xl sm:left-4 sm:top-24`}
      style={{ maxHeight: 'calc(100% - 6.5rem - var(--bar-h))' }}
    >
      <div className="flex items-start justify-between px-4 pt-4">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500">City overview</p>
          <p className="mt-0.5 text-xs text-slate-500">{hourLabel}</p>
        </div>
        <button
          type="button"
          onClick={onToggle}
          aria-label="Collapse overview"
          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
        >
          <ChevronIcon dir="left" width={16} height={16} />
        </button>
      </div>

      <div className="overflow-y-auto px-4 pb-4 pt-3 scrollbar-thin">
        <div className="flex items-end gap-3">
          <span className="tabular text-5xl font-semibold leading-none tracking-tight text-slate-900">{summary.mean}</span>
          <div className="pb-1">
            <p className="text-sm font-medium" style={{ color: summary.category.hex }}>
              {summary.category.label}
            </p>
            <p className="text-xs text-slate-500">Mean US AQI · {modeLabel}</p>
          </div>
        </div>

        <div className="mt-4 flex h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
          {segs.map(([k]) => (
            <div
              key={k}
              style={{ width: `${(summary.counts[k] / total) * 100}%`, background: COLORS[k].hex, marginRight: 2 }}
            />
          ))}
        </div>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {segs.map(([k, label, range]) => (
            <div key={k}>
              <p className="tabular text-sm font-medium text-slate-900">{summary.counts[k]}</p>
              <p className="text-[11px] leading-tight text-slate-500">
                {label}
                <br />
                {range}
              </p>
            </div>
          ))}
        </div>

        <div className="my-4 h-px bg-slate-200" />
        <p className="mb-1 text-[11px] font-medium uppercase tracking-wider text-slate-500">Highest AQI</p>
        <ul>
          {summary.worst.map((z) => (
            <Row key={z.id} zone={z} onSelect={onSelect} active={z.id === selectedId} />
          ))}
        </ul>

        <div className="my-4 h-px bg-slate-200" />
        <p className="mb-1 text-[11px] font-medium uppercase tracking-wider text-slate-500">Cleanest air</p>
        <ul>
          {summary.best.map((z) => (
            <Row key={z.id} zone={z} onSelect={onSelect} active={z.id === selectedId} />
          ))}
        </ul>
      </div>
    </aside>
  )
}
