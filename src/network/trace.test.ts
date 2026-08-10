import { describe, expect, it } from 'vitest'
import { NetworkGraph } from './graph'
import { emptyTraceResult, runOutageTrace } from './trace'
import {
  buildConnectedFixture,
  buildFixtureWithDisconnectedNode,
} from './testFixtures'

describe('runOutageTrace', () => {
  it('reports no outage on a fully connected network with no failure', () => {
    const dataset = buildConnectedFixture()
    const graph = new NetworkGraph(dataset)

    const result = runOutageTrace(graph, dataset.customers, null)

    expect(result.affectedNodeIds.size).toBe(0)
    expect(result.affectedPipeIds.size).toBe(0)
    expect(result.affectedCustomerIds.size).toBe(0)
    expect(result.metrics.affectedCustomerCount).toBe(0)
  })

  it('isolates only downstream assets when a leaf pipe fails', () => {
    const dataset = buildConnectedFixture()
    const graph = new NetworkGraph(dataset)

    // p3 is B -> C. Failing it should only cut off C, not D or the rest of
    // the trunk, since C has no other path back to the source.
    const result = runOutageTrace(graph, dataset.customers, {
      kind: 'pipe',
      id: 'p3',
    })

    expect(result.affectedNodeIds).toEqual(new Set(['C']))
    expect(result.affectedCustomerIds).toEqual(new Set(['cust-c']))
    expect(result.affectedPipeIds.has('p3')).toBe(true)
    expect(result.affectedPipeIds.has('p4')).toBe(false)
    expect(result.metrics.affectedAccountCount).toBe(2)
  })

  it('stops propagation at a closed valve without any pipe failure', () => {
    const dataset = buildConnectedFixture()
    const graph = new NetworkGraph(dataset)

    // Closing v2 (on p2, A -> B) should cut off everything downstream of B
    // — B, C, D — even though nothing physically "failed".
    graph.setValveState('v2', 'closed')
    const result = runOutageTrace(graph, dataset.customers, null)

    expect(result.affectedNodeIds).toEqual(new Set(['B', 'C', 'D']))
    expect(result.affectedCustomerIds).toEqual(new Set(['cust-c', 'cust-d']))
    expect(result.affectedPipeIds).toEqual(new Set(['p2', 'p3', 'p4']))
  })

  it('reports a pre-existing disconnected node as affected even with no failure', () => {
    const dataset = buildFixtureWithDisconnectedNode()
    const graph = new NetworkGraph(dataset)

    const result = runOutageTrace(graph, dataset.customers, null)

    expect(result.affectedNodeIds).toEqual(new Set(['E']))
    expect(result.affectedCustomerIds).toEqual(new Set(['cust-e']))
  })

  it('does not let a sibling branch affect an unrelated branch', () => {
    const dataset = buildConnectedFixture()
    const graph = new NetworkGraph(dataset)

    // Closing the valve into D's branch should not touch C's branch.
    graph.setValveState('v4', 'closed')
    const result = runOutageTrace(graph, dataset.customers, null)

    expect(result.affectedNodeIds).toEqual(new Set(['D']))
    expect(result.affectedCustomerIds).toEqual(new Set(['cust-d']))
    expect(result.affectedNodeIds.has('C')).toBe(false)
  })

  it('identifies the boundary valve bordering an outage', () => {
    const dataset = buildConnectedFixture()
    const graph = new NetworkGraph(dataset)

    const result = runOutageTrace(graph, dataset.customers, {
      kind: 'node',
      id: 'B',
    })

    // v2 sits on the pipe (A -> B) straddling the outage boundary.
    expect(result.boundaryValveIds.has('v2')).toBe(true)
    // v4 sits entirely inside the outage region (B -> D, both affected once
    // B itself is the failure), so it does not border the outage.
    expect(result.boundaryValveIds.has('v4')).toBe(false)
  })

  it('recomputes cleanly after a reset restores all valves to open', () => {
    const dataset = buildConnectedFixture()
    const graph = new NetworkGraph(dataset)

    graph.setValveState('v2', 'closed')
    graph.setValveState('v4', 'closed')
    const outageResult = runOutageTrace(graph, dataset.customers, null)
    expect(outageResult.affectedNodeIds.size).toBeGreaterThan(0)

    graph.resetValves()
    const resetResult = runOutageTrace(graph, dataset.customers, null)

    expect(resetResult.affectedNodeIds.size).toBe(0)
    expect(graph.getValve('v2')?.state).toBe('open')
    expect(graph.getValve('v4')?.state).toBe('open')
  })

  it('returns a clean empty result via emptyTraceResult', () => {
    const result = emptyTraceResult()
    expect(result.failure).toBeNull()
    expect(result.metrics.affectedPipeCount).toBe(0)
  })
})
