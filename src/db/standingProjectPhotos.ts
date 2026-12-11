import { v4 as uuidv4 } from 'uuid'
import { db } from './db'
import { compressImageToFile } from '../export/compressImage'
import type { StandingProjectPhoto } from '../models/types'

export async function addStandingProjectPhoto(standingCountId: string, file: File): Promise<void> {
  const id = uuidv4()
  const blob = await compressImageToFile(file)
  await db.standingProjectPhotoBlobs.add({ id, blob })
  await db.standingProjectPhotos.add({ id, standingCountId, createdAt: Date.now() })
}

export async function listStandingProjectPhotos(
  standingCountId: string,
): Promise<(StandingProjectPhoto & { blob: Blob })[]> {
  const photos = await db.standingProjectPhotos
    .where('standingCountId')
    .equals(standingCountId)
    .reverse()
    .sortBy('createdAt')
  if (photos.length === 0) return []
  const blobRows = await db.standingProjectPhotoBlobs.bulkGet(photos.map((p) => p.id))
  return photos
    .map((p, i) => ({ ...p, blob: blobRows[i]?.blob }))
    .filter((p): p is StandingProjectPhoto & { blob: Blob } => p.blob instanceof Blob && p.blob.size > 0)
}

export async function deleteStandingProjectPhoto(photoId: string): Promise<void> {
  await db.standingProjectPhotos.delete(photoId)
  await db.standingProjectPhotoBlobs.delete(photoId)
}
