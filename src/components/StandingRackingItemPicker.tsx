import { useState } from 'react'
import { describeStandingRackingItem } from '../db/standingRackingItems'
import type { StandingRackingItem } from '../models/types'

export function describeStandingRackingItemLabel(item: StandingRackingItem): string {
  const summary = describeStandingRackingItem(item)
  return summary ? `${item.label} (${summary})` : item.label
}

interface StandingRackingItemPickerProps {
  items: StandingRackingItem[]
  selectedId: string
  onSelect: (id: string) => void
  addLabel: string
}

// "Add Upright"/"Add Beam"/etc. — clicking it opens a menu of every item of
// that type added to this count so far, picking one closes the menu and
// shows what's selected (with Change/Remove to revisit it), instead of a
// cramped native <select> full of long spec strings.
export default function StandingRackingItemPicker({
  items,
  selectedId,
  onSelect,
  addLabel,
}: StandingRackingItemPickerProps) {
  const [open, setOpen] = useState(false)
  const selected = items.find((item) => item.id === selectedId)

  if (open) {
    return (
      <div className="standing-item-picker-menu">
        <ul className="location-list location-list--compact">
          {items.map((item) => (
            <li key={item.id} className="location-list-row">
              <button
                type="button"
                className="standing-item-picker-option"
                onClick={() => {
                  onSelect(item.id)
                  setOpen(false)
                }}
              >
                {describeStandingRackingItemLabel(item)}
              </button>
            </li>
          ))}
        </ul>
        <button type="button" onClick={() => setOpen(false)}>
          Cancel
        </button>
      </div>
    )
  }

  if (selected) {
    return (
      <div className="standing-item-picker-selected">
        <span>{describeStandingRackingItemLabel(selected)}</span>
        <button type="button" onClick={() => setOpen(true)}>
          Change
        </button>
        <button type="button" onClick={() => onSelect('')}>
          Remove
        </button>
      </div>
    )
  }

  return (
    <button type="button" onClick={() => setOpen(true)} disabled={items.length === 0}>
      {addLabel}
    </button>
  )
}
