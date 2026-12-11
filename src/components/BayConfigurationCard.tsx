import { useState } from 'react'
import BayConfigurationDialog from './BayConfigurationDialog'
import { describeStandingRackingItemLabel as describeItem } from './StandingRackingItemPicker'
import type { BayConfiguration, StandingRackingItem } from '../models/types'

interface BayConfigurationCardProps {
  standingCountId: string
  config: BayConfiguration
  items: StandingRackingItem[]
  itemsById: Map<string, StandingRackingItem>
}

// A compact, collapsed-by-default box: just the configuration's own label
// (T1, T2...), nothing else. Clicking it expands to the full spec of every
// item it references — full specs are also always an Edit click away.
export default function BayConfigurationCard({ standingCountId, config, items, itemsById }: BayConfigurationCardProps) {
  const [expanded, setExpanded] = useState(false)

  const upright = itemsById.get(config.uprightItemId)
  const uprightLabel = upright?.label ?? '—'

  return (
    <div className="bay-config-card">
      <div className="bay-config-card-header">
        <button type="button" className="bay-config-card-toggle" onClick={() => setExpanded((e) => !e)}>
          <strong>{config.name}</strong>
        </button>
        <BayConfigurationDialog standingCountId={standingCountId} items={items} existing={config} label="Edit" />
      </div>

      {expanded && (
        <div className="bay-config-card-details">
          <p>
            {uprightLabel}: {upright ? describeItem(upright) : '—'}
          </p>
          {config.levels.map((level, index) => {
            const beam = itemsById.get(level.beamItemId)
            const deck = itemsById.get(level.deckItemId)
            return (
              <p key={level.id}>
                Level {index + 1} — {beam?.label ?? '—'}: {beam ? describeItem(beam) : '—'}; {deck?.label ?? '—'}:{' '}
                {deck ? describeItem(deck) : '—'}
              </p>
            )
          })}
          {config.otherItems.length > 0 && (
            <p>
              {config.otherItems
                .map((other) => {
                  const item = itemsById.get(other.itemId)
                  return item ? `${describeItem(item)} × ${other.quantityPerBay}` : null
                })
                .filter(Boolean)
                .join(', ')}
            </p>
          )}
        </div>
      )}
    </div>
  )
}
