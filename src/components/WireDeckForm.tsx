import { useState } from 'react'
import DraggableField from './DraggableField'
import PhotoCapture from './PhotoCapture'
import SingleSelectCheckboxGroup from './SingleSelectCheckboxGroup'
import { useFieldOrder } from '../hooks/useFieldOrder'
import { useSiteFieldOptions } from '../hooks/useSiteFieldOptions'
import { CONDITIONS } from '../models/types'

export const CHANNEL_COUNT_OPTIONS = ['3', '4', '5', '6', 'Other'] as const

export const WIRE_DECK_STYLE_OPTIONS = [
  'Double Waterfall',
  'Flared/Flanged',
  'Lay-in',
  'Inside Waterfall',
  'Other',
] as const

export interface WireDeckDraft {
  length: string
  width: string
  channelCount: string
  channelCountOther: string
  style: string[]
  styleOther: string
  condition: string
  conditionOther: string
  quantity: string
  bundleSize: string
  zone: string
  notes: string
  costPer: string
  sellPer: string
  photos: File[]
}

export const emptyWireDeckDraft: WireDeckDraft = {
  length: '',
  width: '',
  channelCount: '',
  channelCountOther: '',
  style: [],
  styleOther: '',
  condition: '',
  conditionOther: '',
  quantity: '',
  bundleSize: '',
  zone: '',
  notes: '',
  costPer: '',
  sellPer: '',
  photos: [],
}

type WireDeckFieldKey =
  | 'length'
  | 'width'
  | 'channelCount'
  | 'style'
  | 'condition'
  | 'quantity'
  | 'bundleSize'
  | 'zone'
  | 'notes'
  | 'costPer'
  | 'sellPer'
  | 'photos'

const DEFAULT_WIRE_DECK_FIELD_ORDER: WireDeckFieldKey[] = [
  'photos',
  'length',
  'width',
  'channelCount',
  'style',
  'condition',
  'quantity',
  'bundleSize',
  'zone',
  'notes',
  'costPer',
  'sellPer',
]

interface WireDeckFormProps {
  value: WireDeckDraft
  onChange: (next: WireDeckDraft) => void
  siteId?: string
  // Lets a specific screen (e.g. Standing Racking's Add Item) drop fields
  // that don't apply there, without affecting every other place this form
  // is used (the real Add Item flow, Recount).
  hideFields?: WireDeckFieldKey[]
}

export default function WireDeckForm({ value, onChange, siteId, hideFields = [] }: WireDeckFormProps) {
  const { order, locked, setLocked, moveField } = useFieldOrder<WireDeckFieldKey>(
    'wireDeckFieldOrder',
    DEFAULT_WIRE_DECK_FIELD_ORDER,
    { photos: 'start', notes: 'end' },
  )
  const [draggingKey, setDraggingKey] = useState<WireDeckFieldKey | null>(null)

  const channelCountOptions = useSiteFieldOptions(siteId, 'channelCount', CHANNEL_COUNT_OPTIONS)
  const styleOptions = useSiteFieldOptions(siteId, 'wireDeckStyle', WIRE_DECK_STYLE_OPTIONS)

  function toggleStyle(option: string) {
    const has = value.style.includes(option)
    onChange({
      ...value,
      style: has ? value.style.filter((s) => s !== option) : [...value.style, option],
    })
  }

  const fields: Record<WireDeckFieldKey, React.ReactNode> = {
    length: (
      <label>
        Length
        <div className="input-with-unit">
          <input
            type="number"
            inputMode="decimal"
            value={value.length}
            onChange={(e) => onChange({ ...value, length: e.target.value })}
          />
          <span className="unit">Inches</span>
        </div>
      </label>
    ),
    width: (
      <label>
        Width
        <div className="input-with-unit">
          <input
            type="number"
            inputMode="decimal"
            value={value.width}
            onChange={(e) => onChange({ ...value, width: e.target.value })}
          />
          <span className="unit">Inches</span>
        </div>
      </label>
    ),
    channelCount: (
      <>
        <SingleSelectCheckboxGroup
          legend="Number of Channels"
          options={channelCountOptions}
          value={value.channelCount}
          onChange={(channelCount) => onChange({ ...value, channelCount })}
        />
        {value.channelCount === 'Other' && (
          <input
            type="text"
            value={value.channelCountOther}
            onChange={(e) => onChange({ ...value, channelCountOther: e.target.value })}
            className="other-input"
          />
        )}
      </>
    ),
    style: (
      <fieldset className="checkbox-fieldset">
        <legend>Style</legend>
        <div className="checkbox-options">
          {styleOptions.map((option) => (
            <label key={option} className="checkbox-option">
              <input
                type="checkbox"
                checked={value.style.includes(option)}
                onChange={() => toggleStyle(option)}
              />
              {option}
            </label>
          ))}
        </div>
        {value.style.includes('Other') && (
          <input
            type="text"
            value={value.styleOther}
            onChange={(e) => onChange({ ...value, styleOther: e.target.value })}
            className="other-input"
          />
        )}
      </fieldset>
    ),
    condition: (
      <>
        <SingleSelectCheckboxGroup
          legend="Condition"
          options={CONDITIONS}
          value={value.condition}
          onChange={(condition) => onChange({ ...value, condition })}
        />
        {value.condition === 'Other' && (
          <input
            type="text"
            placeholder="Enter condition"
            value={value.conditionOther}
            onChange={(e) => onChange({ ...value, conditionOther: e.target.value })}
            className="other-input"
          />
        )}
      </>
    ),
    quantity: (
      <label>
        Quantity
        <input
          type="number"
          inputMode="numeric"
          value={value.quantity}
          onChange={(e) => onChange({ ...value, quantity: e.target.value })}
        />
      </label>
    ),
    bundleSize: (
      <label>
        Bundle Size
        <input
          type="text"
          value={value.bundleSize}
          onChange={(e) => onChange({ ...value, bundleSize: e.target.value })}
        />
      </label>
    ),
    zone: (
      <label>
        Zone
        <input
          type="text"
          value={value.zone}
          onChange={(e) => onChange({ ...value, zone: e.target.value })}
        />
      </label>
    ),
    notes: (
      <label>
        Notes
        <textarea
          value={value.notes}
          onChange={(e) => onChange({ ...value, notes: e.target.value })}
          rows={3}
        />
      </label>
    ),
    costPer: (
      <label>
        Cost Per
        <input
          type="number"
          inputMode="decimal"
          step="0.01"
          value={value.costPer}
          onChange={(e) => onChange({ ...value, costPer: e.target.value })}
        />
      </label>
    ),
    sellPer: (
      <label>
        Sell Per
        <input
          type="number"
          inputMode="decimal"
          step="0.01"
          value={value.sellPer}
          onChange={(e) => onChange({ ...value, sellPer: e.target.value })}
        />
      </label>
    ),
    photos: (
      <div className="photos-field">
        <span className="photos-label">Photos</span>
        <PhotoCapture files={value.photos} onChange={(photos) => onChange({ ...value, photos })} />
      </div>
    ),
  }

  return (
    <>
      <div className="field-order-toolbar">
        <button type="button" onClick={() => setLocked(!locked)}>
          {locked ? 'Reorder fields' : 'Lock order'}
        </button>
        {!locked && <span className="field-order-hint">Drag a section by its handle to reorder.</span>}
      </div>

      {order.filter((key) => !hideFields.includes(key)).map((key) => (
        <DraggableField
          key={key}
          fieldKey={key}
          draggable={!locked}
          isDragging={draggingKey === key}
          onDragStartKey={(k) => setDraggingKey(k as WireDeckFieldKey)}
          onDragOverKey={(k) => {
            if (draggingKey) moveField(draggingKey, k as WireDeckFieldKey)
          }}
          onDragEnd={() => setDraggingKey(null)}
        >
          {fields[key]}
        </DraggableField>
      ))}
    </>
  )
}
