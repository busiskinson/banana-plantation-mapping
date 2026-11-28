import './BarChart.css'

/**
 * Horizontal bar chart in plain SVG (no chart library). Values are written next to each bar,
 * so the meaning never depends on colour or bar length alone.
 * @param {{ data: { label: string, value: number }[], unit?: string, title: string }} props
 */
export default function BarChart({ data, unit = '', title }) {
  const max = Math.max(...data.map((d) => d.value), 0) || 1
  const rowH = 32
  const labelW = 150
  const barW = 420
  const height = data.length * rowH + 8
  const fmt = (v) => `${v.toFixed(2)}${unit ? ` ${unit}` : ''}`
  const summary = `${title}: ${data.map((d) => `${d.label} ${fmt(d.value)}`).join(', ')}`

  // On a phone the chart keeps a readable size and scrolls sideways inside this box instead of shrinking.
  return (
    <div className="bar-chart__scroll">
      <svg className="bar-chart" viewBox={`0 0 ${labelW + barW + 90} ${height}`} role="img" aria-label={summary}>
        {data.map((d, i) => {
          const y = i * rowH + 4
          const w = Math.max((d.value / max) * barW, 2)
          return (
            <g key={d.label}>
              <text x={labelW - 8} y={y + rowH / 2} className="bar-chart__label" textAnchor="end" dominantBaseline="middle">
                {d.label}
              </text>
              <rect x={labelW} y={y + 6} width={w} height={rowH - 12} rx="3" className="bar-chart__bar" />
              <text x={labelW + w + 6} y={y + rowH / 2} className="bar-chart__value" dominantBaseline="middle">
                {fmt(d.value)}
              </text>
            </g>
          )
        })}
      </svg>
    </div>
  )
}
