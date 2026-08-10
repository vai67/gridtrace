import type { ImpactMetrics } from '@/network/types'

interface ImpactStatsProps {
  metrics: ImpactMetrics
}

interface StatDef {
  label: string
  value: string
}

function formatLength(meters: number): string {
  if (meters >= 1000) return `${(meters / 1000).toFixed(2)} km`
  return `${meters} m`
}

export function ImpactStats({ metrics }: ImpactStatsProps) {
  const stats: StatDef[] = [
    { label: 'Affected customers', value: metrics.affectedCustomerCount.toLocaleString() },
    { label: 'Affected accounts', value: metrics.affectedAccountCount.toLocaleString() },
    { label: 'Affected pipes', value: metrics.affectedPipeCount.toLocaleString() },
    { label: 'Affected network length', value: formatLength(metrics.affectedLengthMeters) },
    { label: 'Isolation valves involved', value: metrics.boundaryValveCount.toLocaleString() },
  ]

  return (
    <calcite-panel heading="Impact">
      <div className="stats-grid">
        {stats.map((stat) => (
          <div key={stat.label} className="stat-card">
            <div className="stat-card__value">{stat.value}</div>
            <div className="stat-card__label">{stat.label}</div>
          </div>
        ))}
      </div>
    </calcite-panel>
  )
}
