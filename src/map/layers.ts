import Graphic from '@arcgis/core/Graphic'
import GraphicsLayer from '@arcgis/core/layers/GraphicsLayer'
import Point from '@arcgis/core/geometry/Point'
import Polyline from '@arcgis/core/geometry/Polyline'
import type { NetworkGraph } from '@/network/graph'
import type { AssetId, FailureTarget, TraceResult } from '@/network/types'
import {
  customerSymbol,
  nodeSymbol,
  pipeSymbol,
  valveSymbol,
  type AssetVisualState,
} from './symbology'

/** Discriminates the four graphic layers by the asset kind they hold. */
export type MapAssetKind = 'pipe' | 'node' | 'valve' | 'customer'

export interface AssetGraphicAttributes {
  assetKind: MapAssetKind
  assetId: AssetId
  [key: string]: unknown
}

export interface NetworkLayers {
  pipes: GraphicsLayer
  customers: GraphicsLayer
  nodes: GraphicsLayer
  valves: GraphicsLayer
}

/**
 * Builds one GraphicsLayer per asset kind. Layer order (bottom to top:
 * customers, pipes, nodes, valves) puts point assets above the lines they
 * sit on so they stay individually clickable at a glance.
 */
export function buildNetworkLayers(graph: NetworkGraph): NetworkLayers {
  const pipes = new GraphicsLayer({ title: 'Pipes', graphics: [] })
  const customers = new GraphicsLayer({ title: 'Customers', graphics: [] })
  const nodes = new GraphicsLayer({ title: 'Junctions & Sources', graphics: [] })
  const valves = new GraphicsLayer({ title: 'Valves', graphics: [] })

  for (const pipe of graph.pipes) {
    pipes.add(
      new Graphic({
        geometry: new Polyline({ paths: [pipe.path.map((p) => [p.x, p.y])] }),
        symbol: pipeSymbol('normal'),
        attributes: { assetKind: 'pipe', assetId: pipe.id } satisfies AssetGraphicAttributes,
      }),
    )
  }

  for (const node of graph.nodes) {
    nodes.add(
      new Graphic({
        geometry: new Point({ x: node.location.x, y: node.location.y }),
        symbol: nodeSymbol(node.kind, 'normal'),
        attributes: { assetKind: 'node', assetId: node.id } satisfies AssetGraphicAttributes,
      }),
    )
  }

  for (const valve of graph.valves) {
    valves.add(
      new Graphic({
        geometry: new Point({ x: valve.location.x, y: valve.location.y }),
        symbol: valveSymbol(valve.state === 'open', 'normal'),
        attributes: { assetKind: 'valve', assetId: valve.id } satisfies AssetGraphicAttributes,
      }),
    )
  }

  return { pipes, customers, nodes, valves }
}

export function populateCustomers(
  layers: NetworkLayers,
  customers: readonly { id: AssetId; location: { x: number; y: number } }[],
): void {
  for (const customer of customers) {
    layers.customers.add(
      new Graphic({
        geometry: new Point({ x: customer.location.x, y: customer.location.y }),
        symbol: customerSymbol('normal'),
        attributes: {
          assetKind: 'customer',
          assetId: customer.id,
        } satisfies AssetGraphicAttributes,
      }),
    )
  }
}

function visualState(
  isAffected: boolean,
  isFailure: boolean,
): AssetVisualState {
  if (isFailure) return 'failed'
  if (isAffected) return 'affected'
  return 'normal'
}

/**
 * Repaints every graphic's symbol from the current trace result and valve
 * state. The dataset is small enough that a full repaint per recompute is
 * simpler and fast enough — no need for incremental diffing here.
 */
export function applyTraceSymbology(
  layers: NetworkLayers,
  graph: NetworkGraph,
  trace: TraceResult,
  failure: FailureTarget | null,
): void {
  layers.pipes.graphics.forEach((graphic) => {
    const pipeId = graphic.attributes.assetId as AssetId
    const isFailure = failure?.kind === 'pipe' && failure.id === pipeId
    const isAffected = trace.affectedPipeIds.has(pipeId)
    graphic.symbol = pipeSymbol(visualState(isAffected, isFailure))
  })

  layers.nodes.graphics.forEach((graphic) => {
    const nodeId = graphic.attributes.assetId as AssetId
    const node = graph.getNode(nodeId)
    if (!node) return
    const isFailure = failure?.kind === 'node' && failure.id === nodeId
    const isAffected = trace.affectedNodeIds.has(nodeId)
    graphic.symbol = nodeSymbol(node.kind, visualState(isAffected, isFailure))
  })

  layers.customers.graphics.forEach((graphic) => {
    const customerId = graphic.attributes.assetId as AssetId
    const isAffected = trace.affectedCustomerIds.has(customerId)
    graphic.symbol = customerSymbol(visualState(isAffected, false))
  })

  layers.valves.graphics.forEach((graphic) => {
    const valveId = graphic.attributes.assetId as AssetId
    const valve = graph.getValve(valveId)
    if (!valve) return
    graphic.symbol = valveSymbol(valve.state === 'open', 'normal')
  })
}
