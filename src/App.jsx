import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { NEIGHBORHOODS } from './data/neighborhoods.js'
import { useAirData } from './hooks/useAirData.js'
import { nowIndex } from './utils/dataset.js'
import { cityWeatherAt, computeFrame, fitAllModels, summarize, trainingRanges } from './utils/frame.js'
import { formatHour } from './utils/time.js'
import MapView from './components/MapView.jsx'
import Header from './components/Header.jsx'
import SummaryDrawer from './components/SummaryDrawer.jsx'
import AreaDetail from './components/AreaDetail.jsx'
import BottomBar from './components/BottomBar.jsx'
import OlsInspector from './components/OlsInspector.jsx'
import ErrorBoundary from './components/ErrorBoundary.jsx'
import { GLASS } from './components/ui.js'

const round = (v, step) => Math.round(v / step) * step

export default function App() {
  const { data, loading, error, refresh, nowKey } = useAirData()
  const mapRef = useRef(null)
  const wide = typeof window !== 'undefined' && window.innerWidth >= 1024

  const [hour, setHour] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [mode, setMode] = useState('model')
  const [sim, setSim] = useState({ active: false, temperature: 25, humidity: 60, windSpeed: 8 })
  const [simOpen, setSimOpen] = useState(wide)
  const [drawerOpen, setDrawerOpen] = useState(wide)
  const [inspectorOpen, setInspectorOpen] = useState(false)
  const [selectedId, setSelectedId] = useState(null)
  const [hover, setHover] = useState(null)

  const nowIdx = useMemo(() => nowIndex(data.times, nowKey), [data, nowKey])
  const models = useMemo(() => fitAllModels(data, nowIdx), [data, nowIdx])
  const zones = useMemo(
    () => computeFrame({ data, models, nowIdx, hour, sim, mode }),
    [data, models, nowIdx, hour, sim, mode]
  )
  const summary = useMemo(() => summarize(zones), [zones])
  const ranges = useMemo(() => trainingRanges(data, nowIdx), [data, nowIdx])
  const zoneById = useMemo(() => Object.fromEntries(zones.map((z) => [z.id, z])), [zones])
  const forecast = useMemo(() => cityWeatherAt(models, nowIdx + hour), [models, nowIdx, hour])

  const hourKey = data.times[nowIdx + hour]
  const hourLabel = formatHour(hourKey)
  const nowHour = Number(nowKey.slice(11, 13))
  const effectiveMode = sim.active ? 'model' : mode
  const modeLabel = effectiveMode === 'model' ? 'OLS prediction' : 'Open-Meteo'

  const simValues = sim.active
    ? sim
    : {
        temperature: round(forecast.temperature, 0.5),
        humidity: Math.round(forecast.humidity),
        windSpeed: round(forecast.windSpeed, 0.5)
      }

  const updateSim = useCallback(
    (patch) =>
      setSim((s) => ({
        active: true,
        temperature: s.active ? s.temperature : round(forecast.temperature, 0.5),
        humidity: s.active ? s.humidity : Math.round(forecast.humidity),
        windSpeed: s.active ? s.windSpeed : round(forecast.windSpeed, 0.5),
        ...patch
      })),
    [forecast]
  )

  const select = useCallback((id) => {
    setSelectedId(id)
    if (id && window.innerWidth < 1024) setDrawerOpen(false)
  }, [])

  useEffect(() => {
    if (!playing) return undefined
    const timer = setInterval(() => {
      setHour((h) => {
        if (h >= 72) {
          setPlaying(false)
          return 72
        }
        return h + 1
      })
    }, 450)
    return () => clearInterval(timer)
  }, [playing])

  const togglePlay = () => {
    if (!playing && hour >= 72) setHour(0)
    setPlaying((p) => !p)
  }

  const selected = selectedId ? zoneById[selectedId] : null
  const hovered = hover && hover.id !== selectedId ? zoneById[hover.id] : null

  const cardStyle = useMemo(() => {
    if (!hover) return null
    const w = typeof window !== 'undefined' ? window.innerWidth : 1200
    const h = typeof window !== 'undefined' ? window.innerHeight : 800
    const left = hover.x + 300 > w ? hover.x - 296 : hover.x + 16
    const top = Math.min(Math.max(8, hover.y - 20), h - 340)
    return { left, top }
  }, [hover])

  return (
    <ErrorBoundary>
      <div className="relative h-full w-full overflow-hidden bg-slate-50">
        <MapView
          ref={mapRef}
          zones={zones}
          selectedId={selectedId}
          hoveredId={hover ? hover.id : null}
          onHover={setHover}
          onSelect={select}
        />

        <Header
          areas={NEIGHBORHOODS}
          onPick={select}
          status={{ source: data.source, fetchedAt: data.fetchedAt, loading, error }}
          onRefresh={refresh}
          onInspector={() => setInspectorOpen(true)}
          onRecenter={() => {
            setSelectedId(null)
            mapRef.current && mapRef.current.recenter()
          }}
        />

        <SummaryDrawer
          open={drawerOpen}
          onToggle={() => setDrawerOpen((o) => !o)}
          summary={summary}
          hourLabel={hourLabel}
          modeLabel={modeLabel}
          selectedId={selectedId}
          onSelect={select}
        />

        {selected && (
          <div
            className={`${GLASS} absolute right-3 top-[4.75rem] z-20 w-[min(21rem,calc(100vw-1.5rem))] overflow-y-auto rounded-2xl sm:right-4 sm:top-24`}
            style={{ maxHeight: 'calc(100% - 6.5rem - var(--bar-h))' }}
          >
            <AreaDetail zone={selected} hourLabel={hourLabel} simActive={sim.active} onClose={() => setSelectedId(null)} />
          </div>
        )}

        {hovered && cardStyle && (
          <div
            className={`${GLASS} pointer-events-none absolute z-30 hidden w-72 rounded-2xl md:block`}
            style={cardStyle}
          >
            <AreaDetail zone={hovered} hourLabel={hourLabel} simActive={sim.active} compact />
          </div>
        )}

        <BottomBar
          hour={hour}
          onHour={setHour}
          playing={playing}
          onPlay={togglePlay}
          hourLabel={hourLabel}
          nowHour={nowHour}
          mode={mode}
          onMode={setMode}
          sim={sim}
          simValues={simValues}
          forecast={forecast}
          ranges={ranges}
          simOpen={simOpen}
          onSimOpen={setSimOpen}
          onSim={updateSim}
          onPreset={(p) =>
            setSim({ active: true, temperature: p.temperature, humidity: p.humidity, windSpeed: p.windSpeed })
          }
          onReset={() => setSim((s) => ({ ...s, active: false }))}
        />

        {inspectorOpen && (
          <OlsInspector
            models={models}
            data={data}
            zones={zones}
            selectedId={selectedId}
            hourLabel={hourLabel}
            simActive={sim.active}
            onClose={() => setInspectorOpen(false)}
          />
        )}
      </div>
    </ErrorBoundary>
  )
}
