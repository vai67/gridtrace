import { describe, expect, it } from 'vitest'
import { NetworkGraph } from './graph'
import { buildConnectedFixture } from './testFixtures'

describe('NetworkGraph', () => {
  it('builds a symmetric adjacency list from pipes (undirected)', () => {
    const graph = new NetworkGraph(buildConnectedFixture())

    const fromA = graph.getNeighbors('A').map((entry) => entry.neighborId)
    const fromB = graph.getNeighbors('B').map((entry) => entry.neighborId)

    expect(fromA).toEqual(expect.arrayContaining(['SRC', 'B']))
    expect(fromB).toEqual(expect.arrayContaining(['A', 'C', 'D']))
  })

  it('treats a pipe as open by default and closed only once its valve closes', () => {
    const graph = new NetworkGraph(buildConnectedFixture())

    expect(graph.isPipeOpen('p2')).toBe(true)
    graph.setValveState('v2', 'closed')
    expect(graph.isPipeOpen('p2')).toBe(false)
  })

  it('treats a pipe with no valve as always open', () => {
    const graph = new NetworkGraph(buildConnectedFixture())
    // p3 has hasValve: false and no corresponding Valve record.
    expect(graph.isPipeOpen('p3')).toBe(true)
  })

  it('throws when setting state on an unknown valve', () => {
    const graph = new NetworkGraph(buildConnectedFixture())
    expect(() => graph.setValveState('does-not-exist', 'closed')).toThrow()
  })

  it('resetValves reopens every valve', () => {
    const graph = new NetworkGraph(buildConnectedFixture())
    graph.setValveState('v1', 'closed')
    graph.setValveState('v4', 'closed')

    graph.resetValves()

    expect(graph.valves.every((v) => v.state === 'open')).toBe(true)
  })
})
