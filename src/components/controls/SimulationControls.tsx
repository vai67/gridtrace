import type { NetworkGraph } from '@/network/graph'
import type { AssetId, FailureTarget, ValveState } from '@/network/types'

interface SimulationControlsProps {
  graph: NetworkGraph
  failure: FailureTarget | null
  onSetValveOpen: (valveId: AssetId, isOpen: boolean) => void
  onReset: () => void
}

function describeFailure(graph: NetworkGraph, failure: FailureTarget): string {
  if (failure.kind === 'pipe') {
    const pipe = graph.getPipe(failure.id)
    if (!pipe) return `Pipe ${failure.id}`
    const from = graph.getNode(pipe.fromNodeId)?.label ?? pipe.fromNodeId
    const to = graph.getNode(pipe.toNodeId)?.label ?? pipe.toNodeId
    return `Pipe break: ${from} → ${to}`
  }
  const node = graph.getNode(failure.id)
  return `Junction failure: ${node?.label ?? failure.id}`
}

export function SimulationControls({
  graph,
  failure,
  onSetValveOpen,
  onReset,
}: SimulationControlsProps) {
  return (
    <calcite-panel heading="Simulation">
      <div className="controls-body">
        {failure ? (
          <calcite-notice open kind="danger" icon="exclamation-mark-triangle">
            <div slot="title">Active failure</div>
            <div slot="message">{describeFailure(graph, failure)}</div>
          </calcite-notice>
        ) : (
          <calcite-notice open kind="info" icon="cursor">
            <div slot="title">No active failure</div>
            <div slot="message">
              Click a pipe or junction on the map to simulate a break.
            </div>
          </calcite-notice>
        )}

        <calcite-button
          width="full"
          appearance="outline"
          kind="neutral"
          iconStart="reset"
          onClick={onReset}
        >
          Reset simulation
        </calcite-button>

        <div className="controls-section-heading">Isolation valves</div>
        <ul className="valve-list">
          {graph.valves.map((valve) => {
            const pipe = graph.getPipe(valve.pipeId)
            const from = pipe ? graph.getNode(pipe.fromNodeId)?.label : undefined
            const to = pipe ? graph.getNode(pipe.toNodeId)?.label : undefined
            return (
              <li key={valve.id} className="valve-list__item">
                <span className="valve-list__label">
                  {from && to ? `${from} ↔ ${to}` : valve.id}
                </span>
                <calcite-switch
                  checked={valve.state === 'open'}
                  oncalciteSwitchChange={(event) => {
                    const target = event.target as unknown as { checked: boolean }
                    onSetValveOpen(valve.id, target.checked)
                  }}
                  scale="s"
                  aria-label={`Toggle valve on pipe ${valve.pipeId}`}
                />
                <ValveStateLabel state={valve.state} />
              </li>
            )
          })}
        </ul>
      </div>
    </calcite-panel>
  )
}

function ValveStateLabel({ state }: { state: ValveState }) {
  return (
    <span className={`valve-state valve-state--${state}`}>
      {state === 'open' ? 'Open' : 'Closed'}
    </span>
  )
}
