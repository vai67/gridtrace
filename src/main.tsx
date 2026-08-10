import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { setAssetPath } from '@esri/calcite-components'
import '@arcgis/core/assets/esri/themes/light/main.css'
import '@esri/calcite-components/main.css'
import './index.css'
import App from './App.tsx'

// Calcite's icon/font assets are served from the CDN, pinned to the exact
// installed package version so the assets always match the components.
setAssetPath('https://js.arcgis.com/calcite-components/5.1.2/assets')

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
