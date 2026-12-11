import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import BlobImage from '../components/BlobImage'
import PhotoCapture from '../components/PhotoCapture'
import {
  addStandingProjectPhoto,
  deleteStandingProjectPhoto,
  listStandingProjectPhotos,
} from '../db/standingProjectPhotos'

export default function StandingRackingProjectImages() {
  const { countId } = useParams<{ countId: string }>()
  const photos = useLiveQuery(() => (countId ? listStandingProjectPhotos(countId) : []), [countId]) ?? []
  const [pendingFiles, setPendingFiles] = useState<File[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const selectedPhoto = photos.find((photo) => photo.id === selectedId) ?? null

  async function handleFilesChange(files: File[]) {
    if (!countId) return
    for (const file of files) {
      await addStandingProjectPhoto(countId, file)
    }
    setPendingFiles([])
  }

  return (
    <main className="page">
      <p>
        <Link to={`/counting-tools/standing-racking/${countId}`}>← Back</Link>
      </p>
      <h1>Project Images</h1>

      <PhotoCapture files={pendingFiles} onChange={handleFilesChange} />

      {photos.length === 0 ? (
        <p className="placeholder-note">No project images yet.</p>
      ) : (
        <div className="photo-thumbnails photo-gallery">
          {photos.map((photo) => (
            <div
              className="photo-thumb photo-thumb-large photo-thumb-button"
              key={photo.id}
              onClick={() => setSelectedId(photo.id)}
            >
              <BlobImage blob={photo.blob} />
              <button
                type="button"
                className="photo-remove"
                onClick={async (e) => {
                  e.stopPropagation()
                  await deleteStandingProjectPhoto(photo.id)
                }}
                aria-label="Remove photo"
              >
                ×
              </button>
            </div>
          ))}
        </div>
      )}

      {selectedPhoto && (
        <div className="photo-viewer-overlay" onClick={() => setSelectedId(null)}>
          <button
            type="button"
            className="photo-viewer-close"
            onClick={() => setSelectedId(null)}
            aria-label="Close"
          >
            ×
          </button>
          <div className="photo-viewer-image" onClick={(e) => e.stopPropagation()}>
            <BlobImage blob={selectedPhoto.blob} />
          </div>
        </div>
      )}
    </main>
  )
}
