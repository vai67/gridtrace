import type {
  Customer,
  NetworkDataset,
  NetworkNode,
  Pipe,
  Point,
  Valve,
} from '@/network/types'

/**
 * A hand-laid-out synthetic network rather than a randomly generated one.
 *
 * Randomly generated graphs tend to produce topologies that don't look like
 * real distribution systems (no loops, arbitrary long edges). This dataset
 * instead models a small, plausible service area: one supply source feeding
 * a looped trunk main (so single-segment breaks don't necessarily cause an
 * outage), with dead-end branches carrying customer taps — which is where
 * isolation actually matters.
 */

const BASE: Point = { x: -83.01, y: 40.0 }
const DX = 0.0016 // degrees longitude per grid column
const DY = 0.0013 // degrees latitude per grid row

function gridPoint(col: number, row: number): Point {
  return {
    x: Number((BASE.x + col * DX).toFixed(6)),
    y: Number((BASE.y - row * DY).toFixed(6)),
  }
}

/** Equirectangular approximation — accurate enough at this scale (~1km). */
function distanceMeters(a: Point, b: Point): number {
  const metersPerDegLon = 85000
  const metersPerDegLat = 111000
  const dx = (a.x - b.x) * metersPerDegLon
  const dy = (a.y - b.y) * metersPerDegLat
  return Math.sqrt(dx * dx + dy * dy)
}

interface NodeSeed {
  id: string
  kind: NetworkNode['kind']
  label: string
  col: number
  row: number
}

const nodeSeeds: NodeSeed[] = [
  { id: 'N-SRC', kind: 'source', label: 'Meadowbrook Pump Station', col: 0, row: 1.5 },
  { id: 'N-J1', kind: 'junction', label: 'Junction 1 (5th & Main)', col: 1, row: 1.5 },
  { id: 'N-J2', kind: 'junction', label: 'Junction 2 (5th & Oak)', col: 2, row: 0.7 },
  { id: 'N-J3', kind: 'junction', label: 'Junction 3 (5th & Birch)', col: 3, row: 1.5 },
  { id: 'N-J4', kind: 'junction', label: 'Junction 4 (3rd & Birch)', col: 2.2, row: 2.3 },
  { id: 'N-J5', kind: 'junction', label: 'Junction 5 (3rd & Main)', col: 1, row: 2.3 },
  { id: 'N-J6', kind: 'junction', label: 'Junction 6 (Oak Terrace)', col: 2, row: -0.3 },
  { id: 'N-J12', kind: 'junction', label: 'Junction 7 (Oak Terrace End)', col: 2, row: -1.3 },
  { id: 'N-J7', kind: 'junction', label: 'Junction 8 (Birch & Elm)', col: 4.2, row: 0.9 },
  { id: 'N-J8', kind: 'junction', label: 'Junction 9 (Elm Court)', col: 5.4, row: 0.9 },
  { id: 'N-J9', kind: 'junction', label: 'Junction 10 (Willow Ave)', col: 3, row: 3.3 },
  { id: 'N-J10', kind: 'junction', label: 'Junction 11 (Creekside)', col: -0.2, row: 2.6 },
  { id: 'N-J11', kind: 'junction', label: 'Junction 12 (Creekside End)', col: -0.2, row: 3.6 },
  { id: 'N-HYD1', kind: 'hydrant', label: 'Hydrant — Birch & Elm', col: 4.2, row: 1.6 },
]

interface PipeSeed {
  id: string
  from: string
  to: string
  diameterMm: number
  hasValve: boolean
}

// Loop segments (J1-J2-J3-J4-J5-J1) keep the trunk main looped so a single
// break doesn't automatically cause an outage. Branches off the loop are
// dead ends, which is where isolating a break actually matters.
const pipeSeeds: PipeSeed[] = [
  { id: 'P-1', from: 'N-SRC', to: 'N-J1', diameterMm: 300, hasValve: true },
  { id: 'P-2', from: 'N-J1', to: 'N-J2', diameterMm: 250, hasValve: true },
  { id: 'P-3', from: 'N-J2', to: 'N-J3', diameterMm: 250, hasValve: true },
  { id: 'P-4', from: 'N-J3', to: 'N-J4', diameterMm: 250, hasValve: true },
  { id: 'P-5', from: 'N-J4', to: 'N-J5', diameterMm: 250, hasValve: true },
  { id: 'P-6', from: 'N-J5', to: 'N-J1', diameterMm: 250, hasValve: true },
  { id: 'P-7', from: 'N-J2', to: 'N-J6', diameterMm: 150, hasValve: true },
  { id: 'P-8', from: 'N-J6', to: 'N-J12', diameterMm: 100, hasValve: false },
  { id: 'P-9', from: 'N-J3', to: 'N-J7', diameterMm: 150, hasValve: true },
  { id: 'P-10', from: 'N-J7', to: 'N-J8', diameterMm: 100, hasValve: false },
  { id: 'P-11', from: 'N-J4', to: 'N-J9', diameterMm: 150, hasValve: true },
  { id: 'P-12', from: 'N-J9', to: 'N-J7', diameterMm: 100, hasValve: true },
  { id: 'P-13', from: 'N-J5', to: 'N-J10', diameterMm: 150, hasValve: true },
  { id: 'P-14', from: 'N-J10', to: 'N-J11', diameterMm: 100, hasValve: false },
  { id: 'P-15', from: 'N-J1', to: 'N-J10', diameterMm: 150, hasValve: false },
  { id: 'P-16', from: 'N-J7', to: 'N-HYD1', diameterMm: 100, hasValve: false },
]

interface CustomerSeed {
  id: string
  nodeId: string
  accountCount: number
  offsetCol: number
  offsetRow: number
}

const customerSeeds: CustomerSeed[] = [
  { id: 'C-1', nodeId: 'N-J6', accountCount: 3, offsetCol: -0.3, offsetRow: -0.15 },
  { id: 'C-2', nodeId: 'N-J6', accountCount: 2, offsetCol: 0.3, offsetRow: -0.1 },
  { id: 'C-3', nodeId: 'N-J12', accountCount: 4, offsetCol: 0.2, offsetRow: -0.2 },
  { id: 'C-4', nodeId: 'N-J12', accountCount: 3, offsetCol: -0.25, offsetRow: 0.1 },
  { id: 'C-5', nodeId: 'N-J8', accountCount: 5, offsetCol: 0.25, offsetRow: -0.15 },
  { id: 'C-6', nodeId: 'N-J8', accountCount: 2, offsetCol: 0.2, offsetRow: 0.2 },
  { id: 'C-7', nodeId: 'N-J7', accountCount: 6, offsetCol: -0.1, offsetRow: 0.25 },
  { id: 'C-8', nodeId: 'N-J9', accountCount: 4, offsetCol: 0.2, offsetRow: 0.15 },
  { id: 'C-9', nodeId: 'N-J9', accountCount: 3, offsetCol: -0.2, offsetRow: 0.2 },
  { id: 'C-10', nodeId: 'N-J11', accountCount: 5, offsetCol: -0.15, offsetRow: 0.15 },
  { id: 'C-11', nodeId: 'N-J11', accountCount: 2, offsetCol: 0.2, offsetRow: 0.1 },
  { id: 'C-12', nodeId: 'N-J10', accountCount: 3, offsetCol: -0.2, offsetRow: -0.1 },
  { id: 'C-13', nodeId: 'N-J2', accountCount: 8, offsetCol: 0.15, offsetRow: -0.2 },
  { id: 'C-14', nodeId: 'N-J3', accountCount: 6, offsetCol: 0.2, offsetRow: -0.15 },
  { id: 'C-15', nodeId: 'N-J4', accountCount: 7, offsetCol: -0.2, offsetRow: 0.15 },
  { id: 'C-16', nodeId: 'N-J5', accountCount: 5, offsetCol: -0.25, offsetRow: -0.1 },
  { id: 'C-17', nodeId: 'N-J1', accountCount: 4, offsetCol: -0.15, offsetRow: 0.2 },
  { id: 'C-18', nodeId: 'N-J1', accountCount: 3, offsetCol: 0.15, offsetRow: 0.2 },
]

export function generateNetwork(): NetworkDataset {
  const nodes: NetworkNode[] = nodeSeeds.map((seed) => ({
    id: seed.id,
    kind: seed.kind,
    label: seed.label,
    location: gridPoint(seed.col, seed.row),
  }))

  const nodesById = new Map(nodes.map((n) => [n.id, n]))

  const pipes: Pipe[] = pipeSeeds.map((seed) => {
    const fromNode = nodesById.get(seed.from)
    const toNode = nodesById.get(seed.to)
    if (!fromNode || !toNode) {
      throw new Error(`Pipe seed ${seed.id} references an unknown node`)
    }
    return {
      id: seed.id,
      fromNodeId: seed.from,
      toNodeId: seed.to,
      path: [fromNode.location, toNode.location],
      lengthMeters: Math.round(distanceMeters(fromNode.location, toNode.location)),
      diameterMm: seed.diameterMm,
      hasValve: seed.hasValve,
    }
  })

  const valves: Valve[] = pipeSeeds
    .filter((seed) => seed.hasValve)
    .map((seed) => {
      const pipe = pipes.find((p) => p.id === seed.id) as Pipe
      const midpoint: Point = {
        x: (pipe.path[0].x + pipe.path[1].x) / 2,
        y: (pipe.path[0].y + pipe.path[1].y) / 2,
      }
      return {
        id: `V-${seed.id}`,
        pipeId: seed.id,
        location: midpoint,
        state: 'open',
      }
    })

  const customers: Customer[] = customerSeeds.map((seed) => {
    const node = nodesById.get(seed.nodeId)
    if (!node) {
      throw new Error(`Customer seed ${seed.id} references an unknown node`)
    }
    return {
      id: seed.id,
      nodeId: seed.nodeId,
      label: `Customer ${seed.id.replace('C-', '#')}`,
      accountCount: seed.accountCount,
      location: gridPoint(
        (node.location.x - BASE.x) / DX + seed.offsetCol,
        (BASE.y - node.location.y) / DY + seed.offsetRow,
      ),
    }
  })

  return { nodes, pipes, valves, customers }
}
