import type { NetworkGraph } from './graph'
import type {
  AssetId,
  Customer,
  FailureTarget,
  ImpactMetrics,
  TraceResult,
} from './types'

/**
 * Multi-source BFS reachability trace.
 *
 * Rather than flood-filling outward from the failure (which conflates "close
 * to the break" with "actually cut off" on a looped network), we BFS from
 * every active source and mark everything reachable as served. Anything left
 * unmarked afterward is the outage — this is the correct question for a
 * looped distribution network, where a single broken segment often does not
 * isolate anything because water can still arrive via the other branch of a
 * loop. A closed valve removes that pipe as a traversable edge for the run;
 * a failed pipe is removed outright; a failed node is removed along with
 * every pipe incident to it (a junction failure takes out its connections).
 */
export function runOutageTrace(
  graph: NetworkGraph,
  customers: readonly Customer[],
  failure: FailureTarget | null,
): TraceResult {
  const failedNodeId = failure?.kind === 'node' ? failure.id : null
  const failedPipeId = failure?.kind === 'pipe' ? failure.id : null

  const isEdgeTraversable = (pipeId: AssetId): boolean => {
    if (pipeId === failedPipeId) return false
    if (!graph.isPipeOpen(pipeId)) return false
    return true
  }

  const sourceIds = graph.nodes
    .filter((node) => node.kind === 'source' && node.id !== failedNodeId)
    .map((node) => node.id)

  const reached = new Set<AssetId>()
  const queue: AssetId[] = [...sourceIds]
  for (const id of sourceIds) reached.add(id)

  while (queue.length > 0) {
    const currentId = queue.shift() as AssetId
    for (const { neighborId, pipeId } of graph.getNeighbors(currentId)) {
      if (neighborId === failedNodeId) continue
      if (!isEdgeTraversable(pipeId)) continue
      if (reached.has(neighborId)) continue
      reached.add(neighborId)
      queue.push(neighborId)
    }
  }

  const affectedNodeIds = new Set<AssetId>()
  for (const node of graph.nodes) {
    if (!reached.has(node.id)) affectedNodeIds.add(node.id)
  }

  const affectedPipeIds = new Set<AssetId>()
  const boundaryValveIds = new Set<AssetId>()

  for (const pipe of graph.pipes) {
    const fromAffected = affectedNodeIds.has(pipe.fromNodeId)
    const toAffected = affectedNodeIds.has(pipe.toNodeId)
    const isFailedPipe = pipe.id === failedPipeId

    if (isFailedPipe || fromAffected || toAffected) {
      affectedPipeIds.add(pipe.id)
    }

    // A boundary valve sits on a pipe that straddles the outage edge: one
    // side affected, the other not. These are exactly the valves an
    // operator would consider closing to shrink or contain the outage.
    if (fromAffected !== toAffected) {
      const valve = graph.getValveForPipe(pipe.id)
      if (valve) boundaryValveIds.add(valve.id)
    }
  }

  const affectedCustomers = customers.filter((customer) =>
    affectedNodeIds.has(customer.nodeId),
  )
  const affectedCustomerIds = new Set(affectedCustomers.map((c) => c.id))

  const metrics = computeImpactMetrics(
    graph,
    affectedCustomers,
    affectedPipeIds,
    boundaryValveIds,
  )

  return {
    failure,
    affectedNodeIds,
    affectedPipeIds,
    affectedCustomerIds,
    boundaryValveIds,
    metrics,
  }
}

function computeImpactMetrics(
  graph: NetworkGraph,
  affectedCustomers: readonly Customer[],
  affectedPipeIds: ReadonlySet<AssetId>,
  boundaryValveIds: ReadonlySet<AssetId>,
): ImpactMetrics {
  let affectedLengthMeters = 0
  for (const pipeId of affectedPipeIds) {
    const pipe = graph.getPipe(pipeId)
    if (pipe) affectedLengthMeters += pipe.lengthMeters
  }

  const affectedAccountCount = affectedCustomers.reduce(
    (sum, customer) => sum + customer.accountCount,
    0,
  )

  return {
    affectedCustomerCount: affectedCustomers.length,
    affectedAccountCount,
    affectedPipeCount: affectedPipeIds.size,
    affectedLengthMeters: Math.round(affectedLengthMeters),
    boundaryValveCount: boundaryValveIds.size,
  }
}

/** An empty trace result, used as the initial/reset state. */
export function emptyTraceResult(): TraceResult {
  return {
    failure: null,
    affectedNodeIds: new Set(),
    affectedPipeIds: new Set(),
    affectedCustomerIds: new Set(),
    boundaryValveIds: new Set(),
    metrics: {
      affectedCustomerCount: 0,
      affectedAccountCount: 0,
      affectedPipeCount: 0,
      affectedLengthMeters: 0,
      boundaryValveCount: 0,
    },
  }
}
