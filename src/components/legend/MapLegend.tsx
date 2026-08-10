import { COLORS } from '@/map/symbology'

function rgb(color: readonly [number, number, number]): string {
  return `rgb(${color[0]}, ${color[1]}, ${color[2]})`
}

interface LegendRow {
  label: string
  color: string
  shape: 'circle' | 'square' | 'diamond' | 'triangle' | 'line' | 'dashed-line'
}

const rows: LegendRow[] = [
  { label: 'Source', color: rgb(COLORS.source), shape: 'diamond' },
  { label: 'Junction', color: rgb(COLORS.normalNode), shape: 'circle' },
  { label: 'Hydrant', color: rgb(COLORS.hydrant), shape: 'triangle' },
  { label: 'Customer', color: rgb(COLORS.normalCustomer), shape: 'circle' },
  { label: 'Valve — open', color: rgb(COLORS.valveOpen), shape: 'square' },
  { label: 'Valve — closed', color: rgb(COLORS.valveClosed), shape: 'square' },
  { label: 'Pipe — normal', color: rgb(COLORS.normalPipe), shape: 'line' },
  { label: 'Pipe / asset — affected', color: rgb(COLORS.affectedPipe), shape: 'dashed-line' },
  { label: 'Failure point', color: rgb(COLORS.failedAsset), shape: 'line' },
]

function LegendSwatch({ color, shape }: { color: string; shape: LegendRow['shape'] }) {
  if (shape === 'line' || shape === 'dashed-line') {
    return (
      <svg width="20" height="12" aria-hidden="true">
        <line
          x1="1"
          y1="6"
          x2="19"
          y2="6"
          stroke={color}
          strokeWidth={3}
          strokeDasharray={shape === 'dashed-line' ? '4 3' : undefined}
        />
      </svg>
    )
  }
  const style = { backgroundColor: color }
  if (shape === 'circle') {
    return <span className="legend-swatch legend-swatch--circle" style={style} aria-hidden="true" />
  }
  if (shape === 'square') {
    return <span className="legend-swatch legend-swatch--square" style={style} aria-hidden="true" />
  }
  if (shape === 'diamond') {
    return <span className="legend-swatch legend-swatch--diamond" style={style} aria-hidden="true" />
  }
  return <span className="legend-swatch legend-swatch--triangle" style={{ borderBottomColor: color }} aria-hidden="true" />
}

export function MapLegend() {
  return (
    <calcite-panel heading="Legend">
      <ul className="legend-list">
        {rows.map((row) => (
          <li key={row.label} className="legend-list__item">
            <LegendSwatch color={row.color} shape={row.shape} />
            <span>{row.label}</span>
          </li>
        ))}
      </ul>
    </calcite-panel>
  )
}
