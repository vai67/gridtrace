import '@esri/calcite-components/components/calcite-shell'
import '@esri/calcite-components/components/calcite-shell-panel'
import '@esri/calcite-components/components/calcite-panel'
import '@esri/calcite-components/components/calcite-button'
import '@esri/calcite-components/components/calcite-notice'
import '@esri/calcite-components/components/calcite-switch'

import { useCallback } from 'react'
import { AppHeader } from '@/components/layout/AppHeader'
import { SimulationControls } from '@/components/controls/SimulationControls'
import { ImpactStats } from '@/components/stats/ImpactStats'
import { MapLegend } from '@/components/legend/MapLegend'
import { AssetDetailsPanel } from '@/components/asset-panel/AssetDetailsPanel'
import { NetworkMapView } from '@/map/MapView'
import { useNetworkGraph } from '@/hooks/useNetworkGraph'
import { useTraceSimulation } from '@/hooks/useTraceSimulation'
import { useSelectedAsset } from '@/hooks/useSelectedAsset'
import type { AssetHit } from '@/map/selection'
import './App.css'

export default function App() {
  const { graph, dataset } = useNetworkGraph()
  const { failure, trace, simulateFailure, toggleValve, setValveOpen, reset } =
    useTraceSimulation(graph, dataset.customers)
  const { details, select } = useSelectedAsset(
    graph,
    dataset.customers,
    trace,
    failure,
  )

  const handleAssetSelected = useCallback(
    (hit: AssetHit) => select(hit),
    [select],
  )

  return (
    <calcite-shell content-behind>
      <div slot="header">
        <AppHeader />
      </div>

      <calcite-shell-panel slot="panel-start" position="start" widthScale="l">
        <SimulationControls
          graph={graph}
          failure={failure}
          onSetValveOpen={setValveOpen}
          onReset={reset}
        />
        <MapLegend />
      </calcite-shell-panel>

      <div className="map-container">
        <NetworkMapView
          graph={graph}
          customers={dataset.customers}
          trace={trace}
          failure={failure}
          onAssetSelected={handleAssetSelected}
        />
      </div>

      <calcite-shell-panel slot="panel-end" position="end" widthScale="l">
        <ImpactStats metrics={trace.metrics} />
        <AssetDetailsPanel
          details={details}
          onSimulateFailure={simulateFailure}
          onToggleValve={toggleValve}
        />
      </calcite-shell-panel>
    </calcite-shell>
  )
}
