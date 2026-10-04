import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import 'leaflet/dist/leaflet.css'
// The vector basemap renders into a canvas inside the Leaflet pane; this CSS
// sizes that canvas container (see lib/useLeafletMap.ts for the basemap).
import 'maplibre-gl/dist/maplibre-gl.css'
import './styles.css'
import { App } from './App'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
