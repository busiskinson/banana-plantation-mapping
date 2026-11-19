import { FlaskConical } from 'lucide-react'
import './DemoDataBadge.css'

/**
 * Visible marker for demonstration (mock) data. Never rely on color alone:
 * it always carries an icon and text.
 * @param {{ variant?: 'inline' | 'banner', className?: string }} props
 */
export default function DemoDataBadge({ variant = 'inline', className = '' }) {
  return (
    <span role="status" className={`demo-badge demo-badge--${variant} ${className}`.trim()}>
      <FlaskConical size={variant === 'banner' ? 16 : 14} aria-hidden="true" />
      <strong>Demonstration data</strong>
      {variant === 'banner' && (
        <span className="demo-badge__note">
          Sample polygons for demonstration only — not actual plantation locations.
        </span>
      )}
    </span>
  )
}
