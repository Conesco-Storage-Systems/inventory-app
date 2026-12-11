import { useRef, useState } from 'react'
import BlobImage from './BlobImage'
import CameraCapture from './CameraCapture'
import { isMobileDevice } from '../utils/isMobileDevice'

interface InlinePhotoCaptureProps {
  photos: { id: string; blob: Blob }[]
  onCapture: (file: File) => void | Promise<void>
  onDelete: (photoId: string) => void | Promise<void>
}

// A single "Take Photo" button plus whatever's already been captured —
// opens the phone's native camera on mobile, the in-app CameraCapture
// overlay on desktop. Used standalone (no "Add From Files" option) wherever
// the point is a quick in-the-field snapshot, not building a photo set.
export default function InlinePhotoCapture({ photos, onCapture, onDelete }: InlinePhotoCaptureProps) {
  const [showCamera, setShowCamera] = useState(false)
  const [viewingId, setViewingId] = useState<string | null>(null)
  const cameraInputRef = useRef<HTMLInputElement>(null)
  const viewing = photos.find((p) => p.id === viewingId) ?? null

  function handleTakePhotoClick() {
    if (isMobileDevice) {
      cameraInputRef.current?.click()
    } else {
      setShowCamera(true)
    }
  }

  function handleFileSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (file) onCapture(file)
  }

  return (
    <div className="inline-photo-capture">
      <button type="button" onClick={handleTakePhotoClick}>
        Take Photo
      </button>
      {isMobileDevice && (
        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="photo-file-input"
          onChange={handleFileSelected}
        />
      )}

      {photos.length > 0 && (
        <div className="photo-thumbnails">
          {photos.map((photo) => (
            <div
              key={photo.id}
              className="photo-thumb photo-thumb-button"
              onClick={() => setViewingId(photo.id)}
            >
              <BlobImage blob={photo.blob} />
              <button
                type="button"
                className="photo-remove"
                onClick={(e) => {
                  e.stopPropagation()
                  onDelete(photo.id)
                }}
                aria-label="Remove photo"
              >
                ×
              </button>
            </div>
          ))}
        </div>
      )}

      {viewing && (
        <div className="photo-viewer-overlay" onClick={() => setViewingId(null)}>
          <button
            type="button"
            className="photo-viewer-close"
            onClick={() => setViewingId(null)}
            aria-label="Close"
          >
            ×
          </button>
          <div className="photo-viewer-image" onClick={(e) => e.stopPropagation()}>
            <BlobImage blob={viewing.blob} />
          </div>
        </div>
      )}

      {showCamera && <CameraCapture onCapture={onCapture} onClose={() => setShowCamera(false)} />}
    </div>
  )
}
