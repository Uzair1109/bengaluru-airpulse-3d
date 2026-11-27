import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react'
import * as maplibregl from 'maplibre-gl'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url'
import { MapLibreOverlay } from '@deck.gl/maplibre'
import { ScatterplotLayer, TextLayer } from '@deck.gl/layers'
import { BENGALURU, NEIGHBORHOODS } from '../data/neighborhoods.js'

maplibregl.setWorkerUrl(workerUrl)

const STYLE_URL = 'https://tiles.openfreemap.org/styles/positron'

const BLANK_STYLE = {
  version: 8,
  sources: {},
  layers: [{ id: 'background', type: 'background', paint: { 'background-color': '#F8FAFC' } }]
}

const UNDER = { depthCompare: 'always', depthWriteEnabled: false }

function tuneStyle(map) {
  const layers = map.getStyle().layers || []
  const buildingLayer = layers.find((l) => l['source-layer'] === 'building')
  const source = buildingLayer ? buildingLayer.source : 'openmaptiles'
  const firstSymbol = layers.find((l) => l.type === 'symbol')

  for (const l of layers) {
    try {
      const sl = l['source-layer']
      if (l.type === 'background') {
        map.setPaintProperty(l.id, 'background-color', '#F8FAFC')
      } else if (sl === 'building' && l.type === 'fill') {
        map.setLayoutProperty(l.id, 'visibility', 'none')
      } else if (sl === 'water' && l.type === 'fill') {
        map.setPaintProperty(l.id, 'fill-color', '#E6EDF5')
      } else if ((sl === 'landuse' || sl === 'landcover') && l.type === 'fill') {
        if (/park|wood|grass|forest|green|garden/.test(l.id)) {
          map.setPaintProperty(l.id, 'fill-color', '#EAF3EE')
        } else {
          map.setPaintProperty(l.id, 'fill-opacity', 0.35)
        }
      } else if (sl === 'transportation' && l.type === 'line') {
        map.setPaintProperty(l.id, 'line-color', /casing/.test(l.id) ? '#E8EDF3' : '#D3DBE6')
      }
    } catch {
      continue
    }
  }

  if (!map.getSource(source) || map.getLayer('building-3d')) return false

  const height = ['coalesce', ['get', 'render_height'], 6]
  const minHeight = ['coalesce', ['get', 'render_min_height'], 0]
  map.addLayer(
    {
      id: 'building-3d',
      type: 'fill-extrusion',
      source,
      'source-layer': 'building',
      minzoom: 12.5,
      paint: {
        'fill-extrusion-color': [
          'interpolate',
          ['linear'],
          height,
          0,
          '#FFFFFF',
          30,
          '#FAFBFD',
          90,
          '#EEF2F7',
          200,
          '#E2E8F0'
        ],
        'fill-extrusion-height': ['interpolate', ['linear'], ['zoom'], 12.5, 0, 14.2, height],
        'fill-extrusion-base': ['interpolate', ['linear'], ['zoom'], 12.5, 0, 14.2, minHeight],
        'fill-extrusion-opacity': 0.97,
        'fill-extrusion-vertical-gradient': true
      }
    },
    firstSymbol ? firstSymbol.id : undefined
  )
  return true
}

function buildLayers({ zones, selectedId, hoveredId, zoom, beforeId, call }) {
  const common = {
    data: zones,
    getPosition: (d) => [d.lng, d.lat],
    radiusUnits: 'meters',
    billboard: false,
    parameters: UNDER,
    ...(beforeId ? { beforeId } : {})
  }
  const glow = new ScatterplotLayer({
    ...common,
    id: 'zone-glow',
    pickable: true,
    stroked: false,
    filled: true,
    getRadius: (d) => d.radius,
    getFillColor: (d) => [...d.color, 46],
    transitions: { getFillColor: 500 },
    onHover: (info) => call('hover', info),
    onClick: (info) => call('click', info)
  })
  const core = new ScatterplotLayer({
    ...common,
    id: 'zone-core',
    pickable: false,
    stroked: false,
    filled: true,
    getRadius: (d) => d.radius * 0.58,
    getFillColor: (d) => [...d.color, 78],
    transitions: { getFillColor: 500 }
  })
  const ring = new ScatterplotLayer({
    ...common,
    id: 'zone-ring',
    pickable: false,
    stroked: true,
    filled: false,
    lineWidthUnits: 'pixels',
    getRadius: (d) => d.radius,
    getLineColor: (d) => (d.id === selectedId ? [15, 23, 42, 255] : [...d.color, d.category.key === 'poor' ? 255 : 200]),
    getLineWidth: (d) => (d.id === selectedId ? 2.6 : d.id === hoveredId ? 2.2 : d.category.key === 'poor' ? 1.8 : 1.1),
    transitions: { getLineColor: 500 },
    updateTriggers: { getLineColor: [selectedId], getLineWidth: [selectedId, hoveredId] }
  })
  const values = new TextLayer({
    id: 'zone-values',
    data: zones,
    getPosition: (d) => [d.lng, d.lat],
    getText: (d) => String(d.aqi),
    getSize: 13,
    sizeUnits: 'pixels',
    getColor: [15, 23, 42, 255],
    fontFamily: 'Inter, system-ui, sans-serif',
    fontWeight: 700,
    outlineWidth: 3,
    outlineColor: [255, 255, 255, 235],
    fontSettings: { sdf: true },
    getTextAnchor: 'middle',
    getAlignmentBaseline: 'center',
    billboard: true,
    pickable: false,
    parameters: UNDER
  })
  const names = new TextLayer({
    id: 'zone-names',
    data: zones,
    visible: zoom >= 12,
    getPosition: (d) => [d.lng, d.lat],
    getText: (d) => d.name,
    getSize: 10.5,
    sizeUnits: 'pixels',
    getColor: [71, 85, 105, 255],
    fontFamily: 'Inter, system-ui, sans-serif',
    fontWeight: 500,
    outlineWidth: 3,
    outlineColor: [255, 255, 255, 235],
    fontSettings: { sdf: true },
    getPixelOffset: [0, 17],
    getTextAnchor: 'middle',
    getAlignmentBaseline: 'center',
    billboard: true,
    pickable: false,
    parameters: UNDER
  })
  return [glow, core, ring, values, names]
}

const MapView = forwardRef(function MapView({ zones, selectedId, hoveredId, onHover, onSelect }, ref) {
  const containerRef = useRef(null)
  const mapRef = useRef(null)
  const overlayRef = useRef(null)
  const beforeIdRef = useRef(undefined)
  const handlersRef = useRef({ onHover, onSelect })
  const [ready, setReady] = useState(false)
  const [zoom, setZoom] = useState(BENGALURU.zoom)
  const [basemapOffline, setBasemapOffline] = useState(false)
  const [fatal, setFatal] = useState(null)

  handlersRef.current = { onHover, onSelect }

  useImperativeHandle(ref, () => ({
    recenter() {
      const map = mapRef.current
      if (!map) return
      map.flyTo({
        center: BENGALURU.center,
        zoom: BENGALURU.zoom,
        pitch: BENGALURU.pitch,
        bearing: BENGALURU.bearing,
        duration: 1600,
        essential: true
      })
    }
  }))

  useEffect(() => {
    let map
    let overlay
    let attached = false
    let fellBack = false
    let timer
    try {
      map = new maplibregl.Map({
        container: containerRef.current,
        style: STYLE_URL,
        center: BENGALURU.center,
        zoom: BENGALURU.zoom,
        pitch: BENGALURU.pitch,
        bearing: BENGALURU.bearing,
        minZoom: BENGALURU.minZoom,
        maxZoom: 18.5,
        maxPitch: 75,
        maxBounds: BENGALURU.maxBounds,
        renderWorldCopies: false,
        attributionControl: false
      })
    } catch (e) {
      setFatal(e instanceof Error ? e.message : 'WebGL is not available')
      return undefined
    }
    mapRef.current = map
    map.addControl(new maplibregl.AttributionControl({ compact: true }), 'bottom-right')
    map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'bottom-right')

    const attach = () => {
      if (attached) return
      attached = true
      clearTimeout(timer)
      try {
        if (tuneStyle(map)) beforeIdRef.current = 'building-3d'
      } catch {
        beforeIdRef.current = undefined
      }
      overlay = new MapLibreOverlay({ interleaved: true, layers: [] })
      map.addControl(overlay)
      overlayRef.current = overlay
      setReady(true)
    }

    const fallbackToBlank = () => {
      if (attached || fellBack) return
      fellBack = true
      setBasemapOffline(true)
      map.setStyle(BLANK_STYLE)
      const poll = () => {
        if (map.isStyleLoaded()) attach()
        else setTimeout(poll, 120)
      }
      poll()
    }

    map.on('load', attach)
    map.on('error', () => {
      if (!attached && !map.isStyleLoaded()) fallbackToBlank()
    })
    map.on('zoomend', () => setZoom(map.getZoom()))
    timer = setTimeout(fallbackToBlank, 10000)

    return () => {
      clearTimeout(timer)
      try {
        if (overlay) overlay.finalize()
      } catch {
        overlayRef.current = null
      }
      overlayRef.current = null
      mapRef.current = null
      map.remove()
      setReady(false)
    }
  }, [])

  useEffect(() => {
    if (!ready || !overlayRef.current) return
    const call = (type, info) => {
      const map = mapRef.current
      if (type === 'hover') {
        if (map) map.getCanvas().style.cursor = info.object ? 'pointer' : ''
        handlersRef.current.onHover(info.object ? { id: info.object.id, x: info.x, y: info.y } : null)
      } else {
        handlersRef.current.onSelect(info.object ? info.object.id : null)
      }
    }
    overlayRef.current.setProps({
      layers: buildLayers({ zones, selectedId, hoveredId, zoom, beforeId: beforeIdRef.current, call })
    })
  }, [ready, zones, selectedId, hoveredId, zoom])

  useEffect(() => {
    const map = mapRef.current
    if (!ready || !map || !selectedId) return
    const area = NEIGHBORHOODS.find((a) => a.id === selectedId)
    if (!area) return
    map.flyTo({
      center: [area.lng, area.lat],
      zoom: 14.4,
      pitch: 60,
      bearing: -18,
      speed: 0.9,
      curve: 1.5,
      essential: true
    })
  }, [ready, selectedId])

  if (fatal) {
    return (
      <div className="absolute inset-0 grid place-items-center bg-slate-50 p-6 text-center">
        <div className="max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <p className="text-sm font-semibold text-slate-900">The 3D map could not start</p>
          <p className="mt-2 text-sm text-slate-500">
            This browser reports that WebGL is unavailable. Enable hardware acceleration or try a current version of
            Chrome, Edge, Firefox or Safari.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="absolute inset-0">
      <div ref={containerRef} className="absolute inset-0" />
      {basemapOffline && (
        <div className="pointer-events-none absolute left-1/2 top-20 z-10 -translate-x-1/2 rounded-full border border-slate-200 bg-white/90 px-3 py-1 text-xs text-slate-500 shadow-sm">
          Basemap tiles unreachable. Air quality zones still render.
        </div>
      )}
    </div>
  )
})

export default MapView
