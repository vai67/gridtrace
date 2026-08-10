import type {
  AssetId,
  NetworkDataset,
  NetworkNode,
  Pipe,
  Valve,
  ValveState,
} from './types'

interface AdjacencyEntry {
  neighborId: AssetId
  pipeId: AssetId
}

/**
 * Undirected graph over the water network, backed by an adjacency list.
 *
 * This is the piece that should be discussable independent of ArcGIS or
 * React: nodes and pipes in, adjacency out, valve state mutable in place.
 * Trace logic (trace.ts) consumes this but does not live inside it, so the
 * traversal strategy can change without touching the graph representation.
 */
export class NetworkGraph {
  private readonly nodesById = new Map<AssetId, NetworkNode>()
  private readonly pipesById = new Map<AssetId, Pipe>()
  private readonly valvesById = new Map<AssetId, Valve>()
  private readonly valveIdByPipeId = new Map<AssetId, AssetId>()
  private readonly adjacency = new Map<AssetId, AdjacencyEntry[]>()

  constructor(dataset: NetworkDataset) {
    for (const node of dataset.nodes) {
      this.nodesById.set(node.id, node)
      this.adjacency.set(node.id, [])
    }

    for (const pipe of dataset.pipes) {
      this.pipesById.set(pipe.id, pipe)
      this.addEdge(pipe)
    }

    for (const valve of dataset.valves) {
      this.valvesById.set(valve.id, valve)
      this.valveIdByPipeId.set(valve.pipeId, valve.id)
    }
  }

  private addEdge(pipe: Pipe): void {
    const forward = this.adjacency.get(pipe.fromNodeId)
    const backward = this.adjacency.get(pipe.toNodeId)
    if (!forward || !backward) {
      throw new Error(
        `Pipe ${pipe.id} references a node that does not exist in the dataset`,
      )
    }
    forward.push({ neighborId: pipe.toNodeId, pipeId: pipe.id })
    backward.push({ neighborId: pipe.fromNodeId, pipeId: pipe.id })
  }

  getNode(nodeId: AssetId): NetworkNode | undefined {
    return this.nodesById.get(nodeId)
  }

  getPipe(pipeId: AssetId): Pipe | undefined {
    return this.pipesById.get(pipeId)
  }

  getValve(valveId: AssetId): Valve | undefined {
    return this.valvesById.get(valveId)
  }

  getValveForPipe(pipeId: AssetId): Valve | undefined {
    const valveId = this.valveIdByPipeId.get(pipeId)
    return valveId ? this.valvesById.get(valveId) : undefined
  }

  get nodes(): readonly NetworkNode[] {
    return [...this.nodesById.values()]
  }

  get pipes(): readonly Pipe[] {
    return [...this.pipesById.values()]
  }

  get valves(): readonly Valve[] {
    return [...this.valvesById.values()]
  }

  /** Neighbors reachable directly from a node, annotated with the connecting pipe. */
  getNeighbors(nodeId: AssetId): readonly AdjacencyEntry[] {
    return this.adjacency.get(nodeId) ?? []
  }

  setValveState(valveId: AssetId, state: ValveState): void {
    const valve = this.valvesById.get(valveId)
    if (!valve) {
      throw new Error(`Unknown valve: ${valveId}`)
    }
    valve.state = state
  }

  isPipeOpen(pipeId: AssetId): boolean {
    const valve = this.getValveForPipe(pipeId)
    return valve ? valve.state === 'open' : true
  }

  resetValves(): void {
    for (const valve of this.valvesById.values()) {
      valve.state = 'open'
    }
  }
}
