import { v4 as uuidv4 } from 'uuid'
import { db } from './db'
import { compressImageToFile } from '../export/compressImage'
import type { RackRowPhoto } from '../models/types'

export async function addRackRowPhoto(rackRowId: string, file: File): Promise<void> {
  const id = uuidv4()
  const blob = await compressImageToFile(file)
  await db.rackRowPhotoBlobs.add({ id, blob })
  await db.rackRowPhotos.add({ id, rackRowId, createdAt: Date.now() })
}

export async function listRackRowPhotos(rackRowId: string): Promise<(RackRowPhoto & { blob: Blob })[]> {
  const photos = await db.rackRowPhotos.where('rackRowId').equals(rackRowId).reverse().sortBy('createdAt')
  if (photos.length === 0) return []
  const blobRows = await db.rackRowPhotoBlobs.bulkGet(photos.map((p) => p.id))
  return photos
    .map((p, i) => ({ ...p, blob: blobRows[i]?.blob }))
    .filter((p): p is RackRowPhoto & { blob: Blob } => p.blob instanceof Blob && p.blob.size > 0)
}

export async function deleteRackRowPhoto(photoId: string): Promise<void> {
  await db.rackRowPhotos.delete(photoId)
  await db.rackRowPhotoBlobs.delete(photoId)
}

export async function deleteRackRowPhotos(rackRowId: string): Promise<void> {
  const photos = await db.rackRowPhotos.where('rackRowId').equals(rackRowId).toArray()
  if (photos.length === 0) return
  await db.rackRowPhotos.where('rackRowId').equals(rackRowId).delete()
  await db.rackRowPhotoBlobs.bulkDelete(photos.map((p) => p.id))
}
