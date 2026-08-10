/**
 * Core domain types for the GridTrace network model.
 *
 * The network is modeled as an undirected graph. Distribution mains are
 * typically looped rather than strictly tree-fed, and without pump/PRV/
 * terminal data (the kind an ArcGIS Utility Network tracks) there is no
 * trustworthy basis for asserting flow direction. Outage tracing is a
 * connectivity problem — "what is still reachable from a live source once
 * an edge or valve is removed" — which undirected reachability answers
 * correctly. See README for how this would evolve with a real Utility
 * Network's directional subnetworks.
 */

export type AssetId = string

export type JunctionKind = 'junction' | 'source' | 'hydrant'

export interface Point {
  x: number // longitude
  y: number // latitude
}

/** A node in the graph: a junction, source, or hydrant. */
export interface NetworkNode {
  id: AssetId
  kind: JunctionKind
  location: Point
  label: string
}

/** A customer service connection, attached to a single node via a service line. */
export interface Customer {
  id: AssetId
  nodeId: AssetId
  location: Point
  label: string
  /** Approximate connections served by this tap, for impact weighting. */
  accountCount: number
}

/** A pipe segment connecting two nodes. This is a graph edge. */
export interface Pipe {
  id: AssetId
  fromNodeId: AssetId
  toNodeId: AssetId
  path: Point[]
  lengthMeters: number
  diameterMm: number
  /** True if this pipe has an isolation valve that can be closed. */
  hasValve: boolean
}

export type ValveState = 'open' | 'closed'

/**
 * An isolation valve sits on a pipe. It is modeled separately from the pipe
 * so the UI can target "the valve on pipe X" distinctly from the pipe
 * itself, but its state directly controls whether that pipe's edge is
 * traversable.
 */
export interface Valve {
  id: AssetId
  pipeId: AssetId
  location: Point
  state: ValveState
}

export type FailureTargetKind = 'pipe' | 'node'

export interface FailureTarget {
  kind: FailureTargetKind
  id: AssetId
}

export interface NetworkDataset {
  nodes: NetworkNode[]
  pipes: Pipe[]
  valves: Valve[]
  customers: Customer[]
}

/** Result of running an outage trace against the current graph + valve state. */
export interface TraceResult {
  /** The asset that initiated the simulated failure. */
  failure: FailureTarget | null
  /** Nodes unreachable from any active source. */
  affectedNodeIds: Set<AssetId>
  /** Pipes with at least one affected endpoint, or removed outright as the failure. */
  affectedPipeIds: Set<AssetId>
  /** Customers attached to an affected node. */
  affectedCustomerIds: Set<AssetId>
  /** Valves bordering the outage boundary — the ones an operator would touch. */
  boundaryValveIds: Set<AssetId>
  metrics: ImpactMetrics
}

export interface ImpactMetrics {
  affectedCustomerCount: number
  affectedAccountCount: number
  affectedPipeCount: number
  affectedLengthMeters: number
  boundaryValveCount: number
}
