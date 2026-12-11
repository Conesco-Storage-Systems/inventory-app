import { useLiveQuery } from 'dexie-react-hooks'
import InlinePhotoCapture from './InlinePhotoCapture'
import { addRackRowPhoto, deleteRackRowPhoto, listRackRowPhotos } from '../db/rackRowPhotos'

export default function RackRowPhotos({ rackRowId }: { rackRowId: string }) {
  const photos = useLiveQuery(() => listRackRowPhotos(rackRowId), [rackRowId]) ?? []

  return (
    <InlinePhotoCapture
      photos={photos}
      onCapture={(file) => addRackRowPhoto(rackRowId, file)}
      onDelete={(photoId) => deleteRackRowPhoto(photoId)}
    />
  )
}
