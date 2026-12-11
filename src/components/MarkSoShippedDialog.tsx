import { useRef, useState } from 'react'
import { createBillOfLading, markBillOfLadingShipped } from '../db/billsOfLading'
import { addBolPhoto } from '../db/bolPhotos'
import type { SoLineItemForBol } from '../screens/NewBillOfLading'

interface MarkSoShippedDialogProps {
  soNumber: string
  siteId: string
  siteName: string
  siteAddress: string
  lineItems: SoLineItemForBol[]
  disabled?: boolean
}

function todayIso(): string {
  return new Date().toISOString().slice(0, 10)
}

// A shortcut for when the real, signed Bill of Lading already exists as a
// physical/external document (e.g. handed over by the carrier) — instead
// of recreating it line-by-line and walking through the signature flow,
// this creates the backing BillOfLading record directly from the Sales
// Order's remaining-to-ship line items (same shape "Generate BOL" builds),
// attaches whatever file is given as proof, and marks it shipped
// immediately, so the Sales Order's Shipped/Partially Shipped
// classification picks it up right away.
export default function MarkSoShippedDialog({
  soNumber,
  siteId,
  siteName,
  siteAddress,
  lineItems,
  disabled,
}: MarkSoShippedDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [date, setDate] = useState(todayIso())
  const [files, setFiles] = useState<File[]>([])
  const [saving, setSaving] = useState(false)

  function open() {
    setDate(todayIso())
    setFiles([])
    dialogRef.current?.showModal()
  }

  function close() {
    dialogRef.current?.close()
  }

  function handleFilesSelected(e: React.ChangeEvent<HTMLInputElement>) {
    setFiles(Array.from(e.target.files ?? []))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!date || files.length === 0) return
    setSaving(true)
    try {
      const bolId = await createBillOfLading({
        siteId,
        direction: 'outbound',
        date,
        loadNumber: '',
        referenceDoc: '',
        paymentTerm: '',
        shipFromCompany: siteName,
        shipFromAddress: siteAddress,
        shipFromPhone: '',
        shipToCompany: '',
        shipToContact: '',
        shipToAddress: '',
        shipToPhone: '',
        carrier: '',
        driverPhone: '',
        brokerInfo: '',
        lineItems: lineItems.map((li) => ({
          item: li.item,
          description: li.description,
          qtyShipped: li.qty,
          weight: '',
          qtyReceived: '',
          sourceLineItemId: li.id,
        })),
        sourceSoNumbers: [soNumber],
      })
      for (const file of files) await addBolPhoto(bolId, file)
      await markBillOfLadingShipped(bolId)
      close()
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <button type="button" onClick={open} disabled={disabled}>
        Mark as Shipped
      </button>
      <dialog ref={dialogRef} className="location-dialog">
        <form onSubmit={handleSubmit}>
          <h2>Mark Sales Order as Shipped</h2>
          <p className="placeholder-note">
            Attach the Bill of Lading for this shipment. This marks the Sales Order shipped as of the date below,
            with the attached file kept as proof of shipment.
          </p>
          <label>
            Ship date
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} required autoFocus />
          </label>
          <label>
            Bill of Lading file
            <input
              type="file"
              accept="image/*,application/pdf"
              multiple
              onChange={handleFilesSelected}
              required={files.length === 0}
            />
          </label>
          {files.length > 0 && (
            <ul className="location-list location-list--compact">
              {files.map((file, i) => (
                <li key={i}>{file.name}</li>
              ))}
            </ul>
          )}
          <div className="dialog-actions">
            <button type="button" onClick={close} disabled={saving}>
              Cancel
            </button>
            <button type="submit" disabled={saving || !date || files.length === 0}>
              {saving ? 'Marking…' : 'Mark as Shipped'}
            </button>
          </div>
        </form>
      </dialog>
    </>
  )
}
