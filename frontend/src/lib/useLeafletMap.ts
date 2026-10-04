import { useEffect, useRef } from 'react'
import L from 'leaflet'
import { setWorkerUrl } from 'maplibre-gl'
// MapLibre does its tile parsing in a web worker it spawns from a URL inside
// its own package — a URL the bundler never emits, so left alone the worker
// 404s and the basemap stays blank. `?worker&url` has Vite bundle that worker
// file (with its imports) as a real worker chunk and hand back its URL.
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
// Side-effect import: registers L.maplibreGL(), the Leaflet layer that renders
// a MapLibre vector basemap underneath ordinary Leaflet overlays.
import '@maplibre/maplibre-gl-leaflet'

setWorkerUrl(maplibreWorkerUrl)

/*
  Shared dark basemap for every map on the site: OpenFreeMap's dark style,
  rendered as vector tiles by MapLibre inside a Leaflet layer. Keyless on
  purpose — CARTO's raster basemaps (the previous provider) now watermark
  every tile with "API KEY REQUIRED" unless you hold a platform account, and
  this project runs entirely on keyless public sources. Polylines, markers and
  popups stay plain Leaflet; only the base layer is vector.
*/
const STYLE_URL = 'https://tiles.openfreemap.org/styles/dark'

interface Options {
  /* Passed once, when the map is first created. */
  mapOptions?: L.MapOptions
  /* Re-run `draw` (on a fresh layer) whenever any of these change. */
  deps: unknown[]
  /* Draw this section's contents onto a cleared layer; may fit bounds via `map`. */
  draw: (layer: L.LayerGroup, map: L.Map) => void
}

/*
  Owns the Leaflet lifecycle shared by every map section: create the map once,
  add the tile layer, and on each dependency change swap in a fresh LayerGroup
  for `draw` to render into. Returns the ref to attach to the map container.

  A ResizeObserver keeps Leaflet's cached container size correct: Leaflet
  measures the container only at creation, so if it isn't laid out yet (reveal
  animation / flex sizing) the map renders at the wrong size. The observer calls
  invalidateSize() when the container's size actually settles — and on any later
  resize — instead of guessing with a fixed timeout.
*/
export function useLeafletMap({ mapOptions, deps, draw }: Options) {
  const mapEl = useRef<HTMLDivElement | null>(null)
  const mapRef = useRef<L.Map | null>(null)
  const layerRef = useRef<L.LayerGroup | null>(null)
  const observerRef = useRef<ResizeObserver | null>(null)

  useEffect(() => {
    if (!mapEl.current) return
    if (!mapRef.current) {
      const map = L.map(mapEl.current, { maxZoom: 16, ...mapOptions })
      // Attribution comes from the style itself (OpenFreeMap / OpenMapTiles /
      // OpenStreetMap); the layer passes it through to Leaflet's control.
      L.maplibreGL({ style: STYLE_URL }).addTo(map)
      mapRef.current = map
      // Fires once after the container is laid out, then on every resize.
      observerRef.current = new ResizeObserver(() => map.invalidateSize())
      observerRef.current.observe(mapEl.current)
    }
    const map = mapRef.current
    layerRef.current?.remove()
    const layer = L.layerGroup().addTo(map)
    layerRef.current = layer

    draw(layer, map)
    // deps is a stable-length array supplied by the caller; mapOptions/draw are
    // read fresh each run and intentionally excluded.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)

  // tear the map down only on unmount
  useEffect(
    () => () => {
      observerRef.current?.disconnect()
      observerRef.current = null
      mapRef.current?.remove()
      mapRef.current = null
    },
    [],
  )

  return mapEl
}
