import { v4 as uuidv4 } from 'uuid'
import { db } from './db'
import type { RowGroup, RowGroupJunction } from '../models/types'

export async function listRowGroups(standingCountId: string): Promise<RowGroup[]> {
  return db.rowGroups.where('standingCountId').equals(standingCountId).toArray()
}

export interface RowGroupFields {
  rowIds: string[]
  junctions: Array<Pick<RowGroupJunction, 'itemId' | 'quantityPerBay'>>
}

export async function createRowGroup(standingCountId: string, fields: RowGroupFields): Promise<string> {
  const id = uuidv4()
  const now = Date.now()
  await db.rowGroups.add({
    id,
    standingCountId,
    rowIds: fields.rowIds,
    junctions: fields.junctions.map((j) => ({ id: uuidv4(), ...j })),
    createdAt: now,
    updatedAt: now,
  })
  return id
}

export async function updateRowGroup(id: string, fields: RowGroupFields): Promise<void> {
  await db.rowGroups.update(id, {
    rowIds: fields.rowIds,
    junctions: fields.junctions.map((j) => ({ id: uuidv4(), ...j })),
    updatedAt: Date.now(),
  })
}

export async function deleteRowGroup(id: string): Promise<void> {
  await db.rowGroups.delete(id)
}

// A row belongs to at most one group, and each junction's hardware is tied
// to a specific adjacent pair of rows — removing one row from the middle of
// a triple group would leave no sane way to reassign its two junctions, so
// rather than guess, the whole group is dropped and the user re-groups
// whatever rows are left.
export async function removeRowFromGroups(rowId: string): Promise<void> {
  const groups = await db.rowGroups.where('rowIds').equals(rowId).toArray()
  if (groups.length > 0) await db.rowGroups.bulkDelete(groups.map((g) => g.id))
}
