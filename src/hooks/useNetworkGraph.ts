import { useMemo } from 'react'
import { NetworkGraph } from '@/network/graph'
import { generateNetwork } from '@/data/generateNetwork'
import type { NetworkDataset } from '@/network/types'

export interface UseNetworkGraphResult {
  graph: NetworkGraph
  dataset: NetworkDataset
}

/**
 * Loads the network once per app lifetime. This is where a future data
 * source swap (e.g. fetching an ArcGIS Utility Network's feature services
 * instead of the synthetic generator) would plug in, without touching
 * anything downstream that consumes `graph`.
 */
export function useNetworkGraph(): UseNetworkGraphResult {
  return useMemo(() => {
    const dataset = generateNetwork()
    const graph = new NetworkGraph(dataset)
    return { graph, dataset }
  }, [])
}
