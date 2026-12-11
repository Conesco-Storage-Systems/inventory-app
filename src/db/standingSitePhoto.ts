import { db } from './db'
import { compressImageToFile } from '../export/compressImage'

// One hero photo per count, replace-on-pick — same shape as a real Site's
// hero photo (siteHeroPhotoBlobs), but keyed by standingCountId since a
// count isn't backed by a real Site record.
export async function setStandingSitePhoto(standingCountId: string, file: File): Promise<void> {
  const blob = await compressImageToFile(file)
  await db.standingSitePhotoBlobs.put({ id: standingCountId, blob })
}

export async function removeStandingSitePhoto(standingCountId: string): Promise<void> {
  await db.standingSitePhotoBlobs.delete(standingCountId)
}

export async function getStandingSitePhoto(standingCountId: string): Promise<Blob | undefined> {
  const row = await db.standingSitePhotoBlobs.get(standingCountId)
  return row?.blob instanceof Blob && row.blob.size > 0 ? row.blob : undefined
}
