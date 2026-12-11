import { useEffect, useState } from 'react'

export default function BlobImage({ blob, alt = '' }: { blob: Blob; alt?: string }) {
  const [url, setUrl] = useState<string | null>(null)

  useEffect(() => {
    const objectUrl = URL.createObjectURL(blob)
    setUrl(objectUrl)
    return () => URL.revokeObjectURL(objectUrl)
  }, [blob])

  if (!url) return null
  // A BOL attachment can be a non-image file (e.g. a PDF of a signed Bill
  // of Lading) — an <img> would just show as broken, so fall back to a
  // link that opens it in a new tab instead.
  if (!blob.type.startsWith('image/')) {
    return (
      <a href={url} target="_blank" rel="noopener noreferrer" className="blob-file-link" onClick={(e) => e.stopPropagation()}>
        📄 View file
      </a>
    )
  }
  return <img src={url} alt={alt} />
}
