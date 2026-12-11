import { v4 as uuidv4 } from 'uuid'
import { db } from './db'
import { savePhotos } from './items'
import { enqueuePendingDelete } from './pendingDeletes'
import type { ItemType, StandingRackingItem } from '../models/types'

export async function listStandingRackingItems(standingCountId: string): Promise<StandingRackingItem[]> {
  const rows = await db.standingRackingItems.where('standingCountId').equals(standingCountId).toArray()
  return rows.sort((a, b) => a.createdAt - b.createdAt)
}

const LABEL_PREFIX: Record<ItemType, string> = {
  beam: 'B',
  upright: 'U',
  wireDeck: 'D',
  misc: 'O',
}

// Sequential per item type per count — "next B" only counts existing beams
// for this count, same count-and-increment approach as the existing
// `Row ${rackRows.length + 1}` naming in StandingRackingDetail.tsx.
async function nextLabel(standingCountId: string, itemType: ItemType): Promise<string> {
  const count = await db.standingRackingItems.where({ standingCountId, itemType }).count()
  return `${LABEL_PREFIX[itemType]}${count + 1}`
}

export type NewStandingRackingItemInput = Omit<
  StandingRackingItem,
  'id' | 'label' | 'createdAt' | 'updatedAt' | 'photoIds'
> & {
  photoFiles: File[]
}

export async function addStandingRackingItem(input: NewStandingRackingItemInput): Promise<string> {
  const id = uuidv4()
  const now = Date.now()
  const label = await nextLabel(input.standingCountId, input.itemType)
  const photoIds = await savePhotos(input.itemType, id, input.photoFiles)
  const { photoFiles: _photoFiles, ...fields } = input

  await db.standingRackingItems.add({
    ...fields,
    id,
    label,
    photoIds,
    createdAt: now,
    updatedAt: now,
  })
  return id
}

// Joins a group of dimensions into one "4x96x1-5/8" chunk, in order,
// skipping whichever of the fields wasn't filled in (so a beam missing its
// step, say, still reads cleanly as "4x96" rather than "4x96x").
function dimsGroup(values: string[]): string {
  return values.filter(Boolean).join('x')
}

// Every remaining data-collection point for this item — used anywhere an
// item needs to be told apart from another of the same type (the items
// list, Bay Configuration dropdowns), so nothing collected on it gets lost
// to a cherry-picked summary. No field-name headers (just the values, in a
// fixed order per type, with a short label only where the value alone
// wouldn't read clearly — "FP", "H", "ga", "condition"); skips whatever
// field wasn't filled in rather than showing it blank.
export function describeStandingRackingItem(item: StandingRackingItem): string {
  if (item.itemType === 'beam') {
    return [item.style, dimsGroup([item.width, item.length, item.step]), item.color, item.condition && `${item.condition} condition`]
      .filter(Boolean)
      .join(', ')
  }

  if (item.itemType === 'upright') {
    const hasFootplate = item.footplateLength || item.footplateWidth || item.footplateThickness
    const footplate = hasFootplate
      ? [dimsGroup([item.footplateLength, item.footplateWidth]), 'FP', item.footplateThickness && `${item.footplateThickness} thick`]
          .filter(Boolean)
          .join(' ')
      : ''
    const hasAnchor = item.anchorHoleCount || item.holeSize
    const anchor = hasAnchor ? `${item.anchorHoleCount}H${item.holeSize ? ` ${item.holeSize}` : ''}` : ''

    return [
      item.style,
      dimsGroup([item.width, item.height, item.columnLength, item.columnWidth]),
      item.color,
      footplate,
      anchor,
      item.gauge && `${item.gauge} ga`,
      item.condition && `${item.condition} condition`,
    ]
      .filter(Boolean)
      .join(', ')
  }

  if (item.itemType === 'wireDeck') {
    return [
      dimsGroup([item.width, item.length]),
      item.channelCount && `${item.channelCount} channel`,
      item.wireDeckStyle.join('/'),
      item.condition && `${item.condition} condition`,
    ]
      .filter(Boolean)
      .join(', ')
  }

  const pairs: [string, string][] = []
  const add = (fieldLabel: string, value: string) => {
    if (value) pairs.push([fieldLabel, value])
  }

  add('Description', item.description)
  add('Item Description', item.itemDescription)
  add('Condition', item.condition)
  add('Notes', item.notes)

  return pairs.map(([fieldLabel, value]) => `${fieldLabel}: ${value}`).join(', ')
}

// Appends one photo to an already-saved item — the create-time path
// (addStandingRackingItem) only ever runs once, so "Take Photo" on an
// existing row needs its own way to grow photoIds afterward.
export async function addStandingRackingItemPhoto(item: StandingRackingItem, file: File): Promise<void> {
  const [photoId] = await savePhotos(item.itemType, item.id, [file])
  await db.standingRackingItems.update(item.id, {
    photoIds: [...item.photoIds, photoId],
    updatedAt: Date.now(),
  })
}

// Mirrors the per-photo cleanup in deleteStandingRackingItem below, but for
// removing just one photo rather than the whole item. Doesn't reuse
// items.ts's generic deletePhoto() — that helper looks up the owning
// record in beams/uprights/wireDecks/miscItems only, and a standing racking
// item's photoIds live on a different table entirely.
export async function removeStandingRackingItemPhoto(item: StandingRackingItem, photoId: string): Promise<void> {
  await enqueuePendingDelete('photos', photoId)
  await db.photos.delete(photoId)
  await db.photoBlobs.delete(photoId)
  await db.standingRackingItems.update(item.id, {
    photoIds: item.photoIds.filter((id) => id !== photoId),
    updatedAt: Date.now(),
  })
}

// Same photo-tombstone cleanup as deleteRecountLineItem (db/recounts.ts) —
// photos/photoBlobs are synced tables regardless of what points at them,
// even though standingRackingItems itself is local-only.
export async function deleteStandingRackingItem(id: string): Promise<void> {
  const item = await db.standingRackingItems.get(id)
  if (!item) return
  const photoIds = Array.isArray(item.photoIds) ? item.photoIds : []
  for (const photoId of photoIds) {
    await enqueuePendingDelete('photos', photoId)
    await db.photos.delete(photoId)
    await db.photoBlobs.delete(photoId)
  }
  await db.standingRackingItems.delete(id)
}
