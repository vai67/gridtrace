import type { Customer, NetworkDataset } from './types'

/**
 * Minimal fixture: SRC -> A -> B, with B branching to C and D.
 *
 *        SRC
 *         |  (p1, valve)
 *         A
 *         |  (p2, valve)
 *         B
 *        / \
 *   (p3) /   \ (p4, valve)
 *      C       D
 *
 * No cycles — deliberately simpler than the app's real looped network so
 * "closed valve stops propagation" and "branching" are easy to reason about
 * in isolation.
 */
export function buildConnectedFixture(): NetworkDataset {
  return {
    nodes: [
      { id: 'SRC', kind: 'source', label: 'Source', location: { x: 0, y: 0 } },
      { id: 'A', kind: 'junction', label: 'A', location: { x: 0, y: -1 } },
      { id: 'B', kind: 'junction', label: 'B', location: { x: 0, y: -2 } },
      { id: 'C', kind: 'junction', label: 'C', location: { x: -1, y: -3 } },
      { id: 'D', kind: 'junction', label: 'D', location: { x: 1, y: -3 } },
    ],
    pipes: [
      { id: 'p1', fromNodeId: 'SRC', toNodeId: 'A', path: [], lengthMeters: 100, diameterMm: 300, hasValve: true },
      { id: 'p2', fromNodeId: 'A', toNodeId: 'B', path: [], lengthMeters: 100, diameterMm: 250, hasValve: true },
      { id: 'p3', fromNodeId: 'B', toNodeId: 'C', path: [], lengthMeters: 80, diameterMm: 150, hasValve: false },
      { id: 'p4', fromNodeId: 'B', toNodeId: 'D', path: [], lengthMeters: 80, diameterMm: 150, hasValve: true },
    ],
    valves: [
      { id: 'v1', pipeId: 'p1', location: { x: 0, y: -0.5 }, state: 'open' },
      { id: 'v2', pipeId: 'p2', location: { x: 0, y: -1.5 }, state: 'open' },
      { id: 'v4', pipeId: 'p4', location: { x: 0.5, y: -2.5 }, state: 'open' },
    ],
    customers: [
      { id: 'cust-c', nodeId: 'C', label: 'Customer C', accountCount: 2, location: { x: -1, y: -3.2 } },
      { id: 'cust-d', nodeId: 'D', label: 'Customer D', accountCount: 3, location: { x: 1, y: -3.2 } },
    ],
  }
}

/** Same as the connected fixture, plus a node/customer with no pipe at all. */
export function buildFixtureWithDisconnectedNode(): NetworkDataset {
  const base = buildConnectedFixture()
  const isolatedNode: NetworkDataset['nodes'][number] = {
    id: 'E',
    kind: 'junction',
    label: 'E (isolated)',
    location: { x: 3, y: -3 },
  }
  const isolatedCustomer: Customer = {
    id: 'cust-e',
    nodeId: 'E',
    label: 'Customer E',
    accountCount: 1,
    location: { x: 3, y: -3.2 },
  }
  return {
    ...base,
    nodes: [...base.nodes, isolatedNode],
    customers: [...base.customers, isolatedCustomer],
  }
}
