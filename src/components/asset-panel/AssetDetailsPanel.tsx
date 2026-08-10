import type { SelectedAssetDetails } from '@/hooks/useSelectedAsset'
import type { AssetId, FailureTarget } from '@/network/types'

interface AssetDetailsPanelProps {
  details: SelectedAssetDetails | null
  onSimulateFailure: (target: FailureTarget) => void
  onToggleValve: (valveId: AssetId) => void
}

function StatusBadge({ isAffected, isFailure }: { isAffected: boolean; isFailure: boolean }) {
  if (isFailure) {
    return <span className="status-pill status-pill--failure">Failure point</span>
  }
  if (isAffected) {
    return <span className="status-pill status-pill--affected">Affected</span>
  }
  return <span className="status-pill status-pill--normal">In service</span>
}

export function AssetDetailsPanel({
  details,
  onSimulateFailure,
  onToggleValve,
}: AssetDetailsPanelProps) {
  return (
    <calcite-panel heading="Asset details">
      {!details && (
        <div className="asset-panel__empty">
          Click a pipe, junction, valve, or customer on the map to see details
          here.
        </div>
      )}

      {details?.kind === 'pipe' && (
        <div className="asset-panel__body">
          <h3>{`Pipe ${details.pipe.id}`}</h3>
          <StatusBadge isAffected={details.isAffected} isFailure={details.isFailure} />
          <dl className="asset-panel__facts">
            <dt>Diameter</dt>
            <dd>{details.pipe.diameterMm} mm</dd>
            <dt>Length</dt>
            <dd>{details.pipe.lengthMeters} m</dd>
            <dt>Isolation valve</dt>
            <dd>{details.valve ? `Present (${details.valve.state})` : 'None on this pipe'}</dd>
          </dl>
          <calcite-button
            width="full"
            kind="danger"
            iconStart="exclamation-mark-triangle"
            disabled={details.isFailure}
            onClick={() => onSimulateFailure({ kind: 'pipe', id: details.pipe.id })}
          >
            Simulate break here
          </calcite-button>
        </div>
      )}

      {details?.kind === 'node' && (
        <div className="asset-panel__body">
          <h3>{details.node.label}</h3>
          <StatusBadge isAffected={details.isAffected} isFailure={details.isFailure} />
          <dl className="asset-panel__facts">
            <dt>Type</dt>
            <dd>{details.node.kind}</dd>
            <dt>Customers attached</dt>
            <dd>{details.customers.length}</dd>
          </dl>
          <calcite-button
            width="full"
            kind="danger"
            iconStart="exclamation-mark-triangle"
            disabled={details.isFailure}
            onClick={() => onSimulateFailure({ kind: 'node', id: details.node.id })}
          >
            Simulate failure here
          </calcite-button>
        </div>
      )}

      {details?.kind === 'valve' && (
        <div className="asset-panel__body">
          <h3>{`Valve on ${details.pipe?.id ?? details.valve.pipeId}`}</h3>
          <span
            className={`status-pill ${details.valve.state === 'open' ? 'status-pill--normal' : 'status-pill--affected'}`}
          >
            {details.valve.state === 'open' ? 'Open' : 'Closed'}
          </span>
          <calcite-button
            width="full"
            kind="neutral"
            appearance="outline"
            iconStart={details.valve.state === 'open' ? 'lock' : 'unlock'}
            onClick={() => onToggleValve(details.valve.id)}
          >
            {details.valve.state === 'open' ? 'Close valve' : 'Open valve'}
          </calcite-button>
        </div>
      )}

      {details?.kind === 'customer' && (
        <div className="asset-panel__body">
          <h3>{details.customer.label}</h3>
          <StatusBadge isAffected={details.isAffected} isFailure={false} />
          <dl className="asset-panel__facts">
            <dt>Accounts served</dt>
            <dd>{details.customer.accountCount}</dd>
          </dl>
        </div>
      )}
    </calcite-panel>
  )
}
