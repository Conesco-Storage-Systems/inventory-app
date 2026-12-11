import { useState } from 'react'
import ConfirmDeleteDialog from './ConfirmDeleteDialog'
import RowGroupDialog from './RowGroupDialog'
import { describeStandingRackingItemLabel as describeItem } from './StandingRackingItemPicker'
import { deleteRowGroup } from '../db/rowGroups'
import type { RackRow, RowGroup, StandingRackingItem } from '../models/types'

interface RowGroupCardProps {
  standingCountId: string
  group: RowGroup
  rows: RackRow[]
  items: StandingRackingItem[]
  existingGroups: RowGroup[]
  itemsById: Map<string, StandingRackingItem>
}

export default function RowGroupCard({
  standingCountId,
  group,
  rows,
  items,
  existingGroups,
  itemsById,
}: RowGroupCardProps) {
  const [deleting, setDeleting] = useState(false)
  const rowsById = new Map(rows.map((r) => [r.id, r]))
  const rowNames = group.rowIds.map((id) => rowsById.get(id)?.name ?? '—')

  return (
    <div className="bay-config-card">
      <div className="bay-config-card-header">
        <strong>{rowNames.join(' + ')}</strong>
        <div className="row-card-actions">
          <RowGroupDialog
            standingCountId={standingCountId}
            rows={rows}
            items={items}
            existingGroups={existingGroups}
            existing={group}
            label="Edit"
          />
          <button type="button" className="delete-button" onClick={() => setDeleting(true)}>
            Delete
          </button>
        </div>
      </div>
      <div className="bay-config-card-details">
        {group.junctions.map((junction, index) => {
          const item = itemsById.get(junction.itemId)
          return (
            <p key={junction.id}>
              {rowNames[index]} + {rowNames[index + 1]}: {junction.quantityPerBay} ×{' '}
              {item ? describeItem(item) : '—'} per bay
            </p>
          )
        })}
      </div>

      {deleting && (
        <ConfirmDeleteDialog
          onConfirm={() => deleteRowGroup(group.id)}
          onClose={() => setDeleting(false)}
          message={`Delete this row group (${rowNames.join(' + ')})? The rows themselves won't be deleted.`}
        />
      )}
    </div>
  )
}
