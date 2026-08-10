import { useEffect, useMemo, useRef, useState } from 'react'
import EsriMap from '@arcgis/core/Map'
import type MapViewType from '@arcgis/core/views/MapView'
import '@arcgis/map-components/components/arcgis-map'
import type { ArcgisMap } from '@arcgis/map-components/components/arcgis-map/customElement'
import type { NetworkGraph } from '@/network/graph'
import type { Customer, FailureTarget, TraceResult } from '@/network/types'
import { buildNetworkLayers, populateCustomers, applyTraceSymbology, type NetworkLayers } from './layers'
import { resolveAssetHit, type AssetHit } from './selection'
import { centroid } from '@/utils/geometry'

interface MapViewProps {
  graph: NetworkGraph
  customers: readonly Customer[]
  trace: TraceResult
  failure: FailureTarget | null
  onAssetSelected: (hit: AssetHit) => void
  onViewReady?: () => void
}

/**
 * Owns the ArcGIS map + view lifecycle imperatively (layers, symbology,
 * click handling) and exposes nothing but a click callback to React. All
 * network/trace logic stays in `network/`; this component only translates
 * state into what's drawn on screen.
 */
export function NetworkMapView({
  graph,
  customers,
  trace,
  failure,
  onAssetSelected,
  onViewReady,
}: MapViewProps) {
  const mapElementRef = useRef<ArcgisMap | null>(null)
  const layersRef = useRef<NetworkLayers | null>(null)
  const viewRef = useRef<MapViewType | null>(null)
  const [map, setMap] = useState<EsriMap | null>(null)

  const initialCenter = useMemo(() => {
    const center = centroid(graph.nodes.map((n) => n.location))
    return [center.x, center.y] as [number, number]
  }, [graph])

  // Built in an effect rather than useMemo: this constructs real Esri
  // resources (a Map instance, GraphicsLayers) as a side effect, and
  // useMemo isn't safe for that under Strict Mode's double-invocation —
  // it can leave a ref pointing at layers added to a Map instance that
  // was actually discarded. An effect with cleanup is the correct place
  // for imperative resource setup; React's dev double-invoke here runs
  // mount -> cleanup -> mount, which this handles correctly since state
  // always ends up pointing at the most recent (kept) instance.
  useEffect(() => {
    const instance = new EsriMap({ basemap: 'streets-vector' })
    const layers = buildNetworkLayers(graph)
    populateCustomers(layers, customers)
    instance.addMany([layers.customers, layers.pipes, layers.nodes, layers.valves])
    layersRef.current = layers
    setMap(instance)

    return () => {
      layersRef.current = null
      instance.destroy()
    }
  }, [graph, customers])

  useEffect(() => {
    if (layersRef.current) {
      applyTraceSymbology(layersRef.current, graph, trace, failure)
    }
  }, [graph, trace, failure, map])

  useEffect(() => {
    const el = mapElementRef.current
    if (!el) return

    const handleReady = () => {
      viewRef.current = el.view
      el.view.popupEnabled = false
      el.view.center = initialCenter
      el.view.zoom = 16
      onViewReady?.()
    }

    const handleClick = async (event: { detail: Parameters<typeof resolveAssetHit>[1] }) => {
      const view = viewRef.current
      if (!view) return
      const hit = await resolveAssetHit(view, event.detail)
      if (hit) onAssetSelected(hit)
    }

    el.addEventListener('arcgisViewReadyChange', handleReady)
    el.addEventListener('arcgisViewClick', handleClick)

    return () => {
      el.removeEventListener('arcgisViewReadyChange', handleReady)
      el.removeEventListener('arcgisViewClick', handleClick)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <arcgis-map
      ref={mapElementRef}
      map={map ?? undefined}
      style={{ width: '100%', height: '100%' }}
    />
  )
}
