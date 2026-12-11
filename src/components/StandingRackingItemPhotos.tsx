import { useLiveQuery } from 'dexie-react-hooks'
import InlinePhotoCapture from './InlinePhotoCapture'
import { getPhotosForItem } from '../db/items'
import { addStandingRackingItemPhoto, removeStandingRackingItemPhoto } from '../db/standingRackingItems'
import type { StandingRackingItem } from '../models/types'

export default function StandingRackingItemPhotos({ item }: { item: StandingRackingItem }) {
  const photos = useLiveQuery(() => getPhotosForItem([item.id]), [item.id]) ?? []

  return (
    <InlinePhotoCapture
      photos={photos}
      onCapture={(file) => addStandingRackingItemPhoto(item, file)}
      onDelete={(photoId) => removeStandingRackingItemPhoto(item, photoId)}
    />
  )
}
