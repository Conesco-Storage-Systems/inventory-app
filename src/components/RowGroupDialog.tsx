import { useRef, useState } from 'react'
import StandingRackingItemPicker from './StandingRackingItemPicker'
import { createRowGroup, updateRowGroup } from '../db/rowGroups'
import type { RackRow, RowGroup, StandingRackingItem } from '../models/types'

interface Junction {
  itemId: string
  // '' while the field is empty, waiting for a count — never defaulted,
  // same "never auto-default" convention as the rest of this tool.
  quantityPerBay: number | ''
}

function blankJunction(): Junction {
  return { itemId: '', quantityPerBay: '' }
}

interface RowGroupDialogProps {
  standingCountId: string
  rows: RackRow[]
  items: StandingRackingItem[]
  existingGroups: RowGroup[]
  existing?: RowGroup
  // Defaults match the "create" usage. The per-group "edit" usage overrides
  // this to "Edit".
  label?: string
}

export default function RowGroupDialog({
  standingCountId,
  rows,
  items,
  existingGroups,
  existing,
  label = 'Create Row Group',
}: RowGroupDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [selectedRowIds, setSelectedRowIds] = useState<string[]>([])
  const [junctions, setJunctions] = useState<Junction[]>([])
  const [saving, setSaving] = useState(false)

  const hardwareChoices = items.filter((i) => i.itemType === 'misc')
  const rowsById = new Map(rows.map((r) => [r.id, r]))

  // A row already claimed by a different group can't be picked again —
  // but this dialog's own existing group's rows stay selectable while
  // editing it.
  const groupedElsewhere = new Set(
    existingGroups.filter((g) => g.id !== existing?.id).flatMap((g) => g.rowIds),
  )
  const availableRows = rows.filter((row) => !groupedElsewhere.has(row.id))

  function syncJunctions(rowIds: string[], current: Junction[]): Junction[] {
    const needed = Math.max(rowIds.length - 1, 0)
    const next = current.slice(0, needed)
    while (next.length < needed) next.push(blankJunction())
    return next
  }

  function open() {
    const initialRowIds = existing?.rowIds ?? []
    const initialJunctions = (existing?.junctions ?? []).map((j) => ({
      itemId: j.itemId,
      quantityPerBay: j.quantityPerBay,
    }))
    setSelectedRowIds(initialRowIds)
    setJunctions(syncJunctions(initialRowIds, initialJunctions))
    dialogRef.current?.showModal()
  }

  function close() {
    dialogRef.current?.close()
  }

  function toggleRow(rowId: string) {
    setSelectedRowIds((prev) => {
      const next = prev.includes(rowId)
        ? prev.filter((id) => id !== rowId)
        : prev.length < 3
          ? [...prev, rowId]
          : prev
      setJunctions((prevJunctions) => syncJunctions(next, prevJunctions))
      return next
    })
  }

  function updateJunction(index: number, fields: Partial<Junction>) {
    setJunctions((prev) => prev.map((j, i) => (i === index ? { ...j, ...fields } : j)))
  }

  const isComplete =
    selectedRowIds.length >= 2 &&
    selectedRowIds.length <= 3 &&
    junctions.length === selectedRowIds.length - 1 &&
    junctions.every((j) => j.itemId !== '' && j.quantityPerBay !== '' && j.quantityPerBay > 0)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!isComplete) return
    setSaving(true)
    try {
      const fields = {
        rowIds: selectedRowIds,
        junctions: junctions.map((j) => ({
          itemId: j.itemId,
          quantityPerBay: j.quantityPerBay === '' ? 0 : j.quantityPerBay,
        })),
      }
      if (existing) {
        await updateRowGroup(existing.id, fields)
      } else {
        await createRowGroup(standingCountId, fields)
      }
      close()
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <button type="button" onClick={open} disabled={availableRows.length < 2}>
        {label}
      </button>
      <dialog ref={dialogRef} className="location-dialog">
        <form onSubmit={handleSubmit}>
          <h2>{existing ? 'Edit Row Group' : 'Create Row Group'}</h2>
          <p className="placeholder-note">
            Select 2 or 3 rows that sit back-to-back with no walkway between them, in physical order.
          </p>

          <fieldset>
            <legend>Rows</legend>
            <div className="row-group-row-list">
              {availableRows.map((row) => {
                const position = selectedRowIds.indexOf(row.id)
                const selected = position !== -1
                return (
                  <button
                    key={row.id}
                    type="button"
                    className={
                      selected ? 'row-group-row-button row-group-row-button--selected' : 'row-group-row-button'
                    }
                    onClick={() => toggleRow(row.id)}
                    disabled={!selected && selectedRowIds.length >= 3}
                  >
                    {selected && <span className="row-group-row-position">{position + 1}.</span>}
                    {row.name}
                  </button>
                )
              })}
            </div>
          </fieldset>

          {junctions.length > 0 && (
            <fieldset>
              <legend>Hardware Between Rows</legend>
              {junctions.map((junction, index) => {
                const rowA = rowsById.get(selectedRowIds[index])
                const rowB = rowsById.get(selectedRowIds[index + 1])
                return (
                  <div key={index} className="bay-config-level">
                    <p className="bay-config-field-label">
                      Between {rowA?.name ?? '—'} and {rowB?.name ?? '—'}
                    </p>
                    <StandingRackingItemPicker
                      items={hardwareChoices}
                      selectedId={junction.itemId}
                      onSelect={(itemId) => updateJunction(index, { itemId })}
                      addLabel="Add Hardware"
                    />
                    <input
                      type="number"
                      inputMode="numeric"
                      min={1}
                      value={junction.quantityPerBay}
                      placeholder="Qty per bay"
                      onChange={(e) =>
                        updateJunction(index, {
                          quantityPerBay: e.target.value === '' ? '' : Number(e.target.value),
                        })
                      }
                    />
                  </div>
                )
              })}
            </fieldset>
          )}

          <div className="dialog-actions">
            <button type="button" onClick={close} disabled={saving}>
              Cancel
            </button>
            <button type="submit" disabled={saving || !isComplete}>
              Save Group
            </button>
          </div>
        </form>
      </dialog>
    </>
  )
}
