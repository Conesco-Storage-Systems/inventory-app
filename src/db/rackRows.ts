import { v4 as uuidv4 } from 'uuid'
import { db } from './db'
import { deleteRackRowPhotos } from './rackRowPhotos'
import { removeRowFromGroups } from './rowGroups'
import type { RackRow } from '../models/types'

// Sorted oldest-first so Row 1 always sits at the top and the rows read
// top-to-bottom in the order they were added, instead of IndexedDB's
// arbitrary (effectively random) primary-key order.
export async function listRackRows(standingCountId: string) {
  return db.rackRows.where('standingCountId').equals(standingCountId).sortBy('createdAt')
}

// "Add Row" creates one immediately, with just an auto-numbered name — no
// dialog. Starting point and bay-by-bay detail are filled in afterward,
// directly on the row's own card.
export async function addRackRow(standingCountId: string, name: string): Promise<string> {
  const id = uuidv4()
  const now = Date.now()
  await db.rackRows.add({
    id,
    standingCountId,
    name,
    startingPoint: '',
    segments: [],
    transitionOverrides: [],
    createdAt: now,
    updatedAt: now,
  })
  return id
}

// "Duplicate" copies an existing row's starting point and full bay-by-bay
// makeup into a brand new row — for runs of many identical rows (e.g. 30
// rows of the same configuration) without re-building each one by hand.
export async function duplicateRackRow(row: RackRow, name: string): Promise<string> {
  const id = uuidv4()
  const now = Date.now()
  await db.rackRows.add({
    id,
    standingCountId: row.standingCountId,
    name,
    startingPoint: row.startingPoint,
    segments: row.segments.map((segment) => ({ ...segment })),
    transitionOverrides: [...row.transitionOverrides],
    createdAt: now,
    updatedAt: now,
  })
  return id
}

export async function updateRackRowStartingPoint(id: string, startingPoint: string): Promise<void> {
  await db.rackRows.update(id, {
    startingPoint,
    updatedAt: Date.now(),
  })
}

type RackRowFields = Pick<RackRow, 'name' | 'segments' | 'transitionOverrides'>

export async function updateRackRowSegments(id: string, fields: RackRowFields): Promise<void> {
  await db.rackRows.update(id, {
    ...fields,
    updatedAt: Date.now(),
  })
}

export async function deleteRackRow(id: string): Promise<void> {
  await deleteRackRowPhotos(id)
  await removeRowFromGroups(id)
  await db.rackRows.delete(id)
}
