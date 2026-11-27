import { useRef, useState } from 'react'

const W = 720
const H = 220
const M = { l: 46, r: 12, t: 10, b: 26 }

function scaleLinear(d0, d1, r0, r1) {
  const k = (r1 - r0) / (d1 - d0 || 1)
  return (v) => r0 + (v - d0) * k
}

function niceTicks(min, max, count = 4) {
  const span = max - min || 1
  const step0 = span / count
  const mag = 10 ** Math.floor(Math.log10(step0))
  const norm = step0 / mag
  const step = (norm >= 5 ? 5 : norm >= 2 ? 2 : 1) * mag
  const start = Math.ceil(min / step) * step
  const out = []
  for (let v = start; v <= max + 1e-9; v += step) out.push(Math.abs(v) < 1e-9 ? 0 : v)
  return out
}

function Frame({ children, onMove, onLeave, svgRef, label }) {
  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${W} ${H}`}
      className="w-full"
      role="img"
      aria-label={label}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      style={{ touchAction: 'pan-y' }}
    >
      {children}
    </svg>
  )
}

function useHover(count) {
  const svgRef = useRef(null)
  const [idx, setIdx] = useState(null)
  const onMove = (e) => {
    const box = svgRef.current.getBoundingClientRect()
    const x = ((e.clientX - box.left) / box.width) * W
    const f = (x - M.l) / (W - M.l - M.r)
    setIdx(Math.min(count - 1, Math.max(0, Math.round(f * (count - 1)))))
  }
  return { svgRef, idx, onMove, onLeave: () => setIdx(null) }
}

function Axes({ yTicks, y, labels, x, unit }) {
  const step = Math.max(1, Math.round(labels.length / 6))
  return (
    <g>
      {yTicks.map((t) => (
        <g key={t}>
          <line x1={M.l} x2={W - M.r} y1={y(t)} y2={y(t)} stroke="#E2E8F0" strokeWidth="1" />
          <text x={M.l - 8} y={y(t) + 3.5} textAnchor="end" fontSize="10.5" fill="#64748B">
            {Number.isInteger(t) ? t : t.toFixed(1)}
          </text>
        </g>
      ))}
      {labels.map((l, i) =>
        i % step === 0 ? (
          <text key={i} x={x(i)} y={H - 8} textAnchor="middle" fontSize="10.5" fill="#64748B">
            {l}
          </text>
        ) : null
      )}
      {unit && (
        <text x={M.l} y={8} fontSize="10.5" fill="#64748B">
          {unit}
        </text>
      )}
    </g>
  )
}

function Tooltip({ idx, count, children }) {
  const left = ((M.l + (idx / (count - 1)) * (W - M.l - M.r)) / W) * 100
  return (
    <div
      className="pointer-events-none absolute top-1 z-10 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] shadow-sm"
      style={{ left: `${left}%`, transform: `translateX(${left > 60 ? '-105%' : '5%'})` }}
    >
      {children}
    </div>
  )
}

export function FitChart({ labels, observed, fitted, unit }) {
  const n = observed.length
  const h = useHover(n)
  const all = observed.concat(fitted)
  const lo = Math.min(...all)
  const hi = Math.max(...all)
  const pad = (hi - lo) * 0.08 || 1
  const ticks = niceTicks(lo - pad, hi + pad)
  const y = scaleLinear(Math.min(lo - pad, ticks[0]), Math.max(hi + pad, ticks[ticks.length - 1]), H - M.b, M.t + 10)
  const x = scaleLinear(0, n - 1, M.l, W - M.r)
  const path = (vals) => vals.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ')
  return (
    <div className="relative">
      <Frame svgRef={h.svgRef} onMove={h.onMove} onLeave={h.onLeave} label="Observed versus OLS fitted PM2.5 over the last 72 hours">
        <Axes yTicks={ticks} y={y} labels={labels} x={x} unit={unit} />
        <path d={path(observed)} fill="none" stroke="#0F172A" strokeWidth="1.6" strokeLinejoin="round" />
        <path d={path(fitted)} fill="none" stroke="#2563EB" strokeWidth="1.6" strokeLinejoin="round" strokeDasharray="5 3" />
        {h.idx !== null && (
          <g>
            <line x1={x(h.idx)} x2={x(h.idx)} y1={M.t} y2={H - M.b} stroke="#94A3B8" strokeWidth="1" />
            <circle cx={x(h.idx)} cy={y(observed[h.idx])} r="4" fill="#0F172A" stroke="#fff" strokeWidth="2" />
            <circle cx={x(h.idx)} cy={y(fitted[h.idx])} r="4" fill="#2563EB" stroke="#fff" strokeWidth="2" />
          </g>
        )}
      </Frame>
      {h.idx !== null && (
        <Tooltip idx={h.idx} count={n}>
          <p className="font-medium text-slate-900">{labels[h.idx]}</p>
          <p className="tabular text-slate-500">Observed {observed[h.idx].toFixed(1)}</p>
          <p className="tabular text-slate-500">Fitted {fitted[h.idx].toFixed(1)}</p>
        </Tooltip>
      )}
    </div>
  )
}

export function ResidualChart({ labels, residuals, unit }) {
  const n = residuals.length
  const h = useHover(n)
  const m = Math.max(...residuals.map((r) => Math.abs(r))) * 1.1 || 1
  const ticks = niceTicks(-m, m)
  const y = scaleLinear(Math.min(-m, ticks[0]), Math.max(m, ticks[ticks.length - 1]), H - M.b, M.t + 10)
  const x = scaleLinear(0, n - 1, M.l, W - M.r)
  const bw = Math.max(1.5, ((W - M.l - M.r) / n) * 0.62)
  return (
    <div className="relative">
      <Frame svgRef={h.svgRef} onMove={h.onMove} onLeave={h.onLeave} label="OLS residuals over the last 72 hours">
        <Axes yTicks={ticks} y={y} labels={labels} x={x} unit={unit} />
        <line x1={M.l} x2={W - M.r} y1={y(0)} y2={y(0)} stroke="#64748B" strokeWidth="1" />
        {residuals.map((r, i) => {
          const top = Math.min(y(0), y(r))
          const height = Math.abs(y(r) - y(0))
          return (
            <rect
              key={i}
              x={x(i) - bw / 2}
              y={top}
              width={bw}
              height={Math.max(height, 0.5)}
              rx="1.5"
              fill={h.idx === i ? '#0F172A' : '#2563EB'}
              opacity={h.idx === null || h.idx === i ? 0.85 : 0.5}
            />
          )
        })}
      </Frame>
      {h.idx !== null && (
        <Tooltip idx={h.idx} count={n}>
          <p className="font-medium text-slate-900">{labels[h.idx]}</p>
          <p className="tabular text-slate-500">Residual {residuals[h.idx].toFixed(2)}</p>
        </Tooltip>
      )}
    </div>
  )
}
