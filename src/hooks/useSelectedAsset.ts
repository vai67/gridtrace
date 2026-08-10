import { useMemo, useState } from 'react'
import type { NetworkGraph } from '@/network/graph'
import type { AssetHit } from '@/map/selection'
import type {
  Customer,
  FailureTarget,
  NetworkNode,
  Pipe,
  TraceResult,
  Valve,
} from '@/network/types'

export type SelectedAssetDetails =
  | { kind: 'pipe'; pipe: Pipe; valve: Valve | null; isAffected: boolean; isFailure: boolean }
  | { kind: 'node'; node: NetworkNode; customers: Customer[]; isAffected: boolean; isFailure: boolean }
  | { kind: 'valve'; valve: Valve; pipe: Pipe | null }
  | { kind: 'customer'; customer: Customer; isAffected: boolean }

export interface UseSelectedAssetResult {
  selectedHit: AssetHit | null
  details: SelectedAssetDetails | null
  select: (hit: AssetHit | null) => void
}

export function useSelectedAsset(
  graph: NetworkGraph,
  customers: readonly Customer[],
  trace: TraceResult,
  failure: FailureTarget | null,
): UseSelectedAssetResult {
  const [selectedHit, setSelectedHit] = useState<AssetHit | null>(null)

  const details = useMemo<SelectedAssetDetails | null>(() => {
    if (!selectedHit) return null

    switch (selectedHit.kind) {
      case 'pipe': {
        const pipe = graph.getPipe(selectedHit.id)
        if (!pipe) return null
        return {
          kind: 'pipe',
          pipe,
          valve: graph.getValveForPipe(pipe.id) ?? null,
          isAffected: trace.affectedPipeIds.has(pipe.id),
          isFailure: failure?.kind === 'pipe' && failure.id === pipe.id,
        }
      }
      case 'node': {
        const node = graph.getNode(selectedHit.id)
        if (!node) return null
        return {
          kind: 'node',
          node,
          customers: customers.filter((c) => c.nodeId === node.id),
          isAffected: trace.affectedNodeIds.has(node.id),
          isFailure: failure?.kind === 'node' && failure.id === node.id,
        }
      }
      case 'valve': {
        const valve = graph.getValve(selectedHit.id)
        if (!valve) return null
        return {
          kind: 'valve',
          valve,
          pipe: graph.getPipe(valve.pipeId) ?? null,
        }
      }
      case 'customer': {
        const customer = customers.find((c) => c.id === selectedHit.id)
        if (!customer) return null
        return {
          kind: 'customer',
          customer,
          isAffected: trace.affectedCustomerIds.has(customer.id),
        }
      }
      default:
        return null
    }
  }, [selectedHit, graph, customers, trace, failure])

  return { selectedHit, details, select: setSelectedHit }
}
