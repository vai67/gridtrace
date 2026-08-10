import { useCallback, useMemo, useState } from 'react'
import type { NetworkGraph } from '@/network/graph'
import { emptyTraceResult, runOutageTrace } from '@/network/trace'
import type { AssetId, Customer, FailureTarget, TraceResult } from '@/network/types'

export interface UseTraceSimulationResult {
  failure: FailureTarget | null
  trace: TraceResult
  simulateFailure: (target: FailureTarget) => void
  toggleValve: (valveId: AssetId) => void
  setValveOpen: (valveId: AssetId, isOpen: boolean) => void
  reset: () => void
}

/**
 * Owns simulation state (the active failure + any valve toggles) and
 * recomputes the outage trace whenever either changes. Valve state lives as
 * mutable data on the NetworkGraph itself (see graph.ts) rather than in
 * React state — `valveVersion` is a cheap way to tell React "the graph
 * changed, recompute" without duplicating valve state in two places.
 */
export function useTraceSimulation(
  graph: NetworkGraph,
  customers: readonly Customer[],
): UseTraceSimulationResult {
  const [failure, setFailure] = useState<FailureTarget | null>(null)
  const [valveVersion, setValveVersion] = useState(0)

  const trace = useMemo<TraceResult>(() => {
    if (!failure && valveVersion === 0) return emptyTraceResult()
    // valveVersion is a synthetic dependency: valve state is mutated in
    // place on `graph`, so it wouldn't otherwise trigger this recompute.
    return runOutageTrace(graph, customers, failure)
  }, [graph, customers, failure, valveVersion])

  const simulateFailure = useCallback((target: FailureTarget) => {
    setFailure(target)
  }, [])

  const toggleValve = useCallback(
    (valveId: AssetId) => {
      const valve = graph.getValve(valveId)
      if (!valve) return
      graph.setValveState(valveId, valve.state === 'open' ? 'closed' : 'open')
      setValveVersion((v) => v + 1)
    },
    [graph],
  )

  // Idempotent, value-driven setter — used by the two-way-bound valve
  // switch in the UI. calcite-switch fires its change event whenever its
  // `checked` property is set, including React re-applying the same value
  // on an unrelated re-render (React always re-applies primitive props to
  // custom elements). A naive "flip current state" handler would then
  // toggle valves on any unrelated re-render. Syncing to the reported
  // value and no-op'ing when it already matches avoids that entirely.
  const setValveOpen = useCallback(
    (valveId: AssetId, isOpen: boolean) => {
      const valve = graph.getValve(valveId)
      if (!valve) return
      const nextState = isOpen ? 'open' : 'closed'
      if (valve.state === nextState) return
      graph.setValveState(valveId, nextState)
      setValveVersion((v) => v + 1)
    },
    [graph],
  )

  const reset = useCallback(() => {
    graph.resetValves()
    setFailure(null)
    setValveVersion(0)
  }, [graph])

  return { failure, trace, simulateFailure, toggleValve, setValveOpen, reset }
}
