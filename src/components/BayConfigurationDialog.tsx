import { useRef, useState } from 'react'
import { v4 as uuidv4 } from 'uuid'
import { createBayConfiguration, updateBayConfiguration, type BayConfigurationFields } from '../db/bayConfigurations'
import StandingRackingItemPicker, { describeStandingRackingItemLabel as describeItem } from './StandingRackingItemPicker'
import type { BayConfiguration, BayConfigurationLevel, BayConfigurationOtherItem, StandingRackingItem } from '../models/types'

const BLANK: BayConfigurationFields = {
  uprightItemId: '',
  levels: [],
  otherItems: [],
}

// Beam, Wire Deck, and deck quantity all start unselected (never
// auto-defaulted — 0 means "nothing picked yet") so a new level always
// goes through an explicit choice rather than silently picking one for you.
function blankLevel(): BayConfigurationLevel {
  return { id: uuidv4(), beamItemId: '', deckItemId: '', decksPerLevel: 0 }
}

const DECK_QUANTITY_QUICK_PICKS = [2, 3, 4]

function blankOtherItem(firstItemId: string): BayConfigurationOtherItem {
  return { id: uuidv4(), itemId: firstItemId, quantityPerBay: 1 }
}

interface BayConfigurationDialogProps {
  standingCountId: string
  items: StandingRackingItem[]
  existing?: BayConfiguration
  onSaved?: (id: string) => void
  // Defaults match the "create" usage — a plain button reading "Create Bay
  // Configuration". The per-row "edit" usage overrides this to "Edit".
  label?: string
}

export default function BayConfigurationDialog({
  standingCountId,
  items,
  existing,
  onSaved,
  label = 'Create Bay Configuration',
}: BayConfigurationDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [draft, setDraft] = useState<BayConfigurationFields>(existing ?? BLANK)
  const [saving, setSaving] = useState(false)
  // Which levels are showing the manual "Other" quantity box instead of the
  // 2/3/4 quick-pick buttons — tracked separately from the value itself so
  // typing a two-digit number (e.g. "24") doesn't flicker back to the
  // button row the instant the first digit happens to match a quick pick.
  const [customDeckLevels, setCustomDeckLevels] = useState<Set<string>>(new Set())

  const uprightItems = items.filter((i) => i.itemType === 'upright')
  const beamItems = items.filter((i) => i.itemType === 'beam')
  const deckItems = items.filter((i) => i.itemType === 'wireDeck')
  const otherItemChoices = items.filter((i) => i.itemType === 'misc')
  const canBuild = uprightItems.length > 0 && beamItems.length > 0 && deckItems.length > 0

  function open() {
    const initial = existing ?? BLANK
    setDraft(initial)
    setCustomDeckLevels(
      new Set(
        initial.levels
          .filter((lvl) => lvl.decksPerLevel !== 0 && !DECK_QUANTITY_QUICK_PICKS.includes(lvl.decksPerLevel))
          .map((lvl) => lvl.id),
      ),
    )
    dialogRef.current?.showModal()
  }

  function close() {
    dialogRef.current?.close()
  }

  function addLevel() {
    setDraft({ ...draft, levels: [...draft.levels, blankLevel()] })
  }

  function updateLevel(id: string, fields: Partial<BayConfigurationLevel>) {
    setDraft({ ...draft, levels: draft.levels.map((lvl) => (lvl.id === id ? { ...lvl, ...fields } : lvl)) })
  }

  function removeLevel(id: string) {
    setDraft({ ...draft, levels: draft.levels.filter((lvl) => lvl.id !== id) })
  }

  function selectDeckQuantity(levelId: string, quantity: number) {
    updateLevel(levelId, { decksPerLevel: quantity })
    setCustomDeckLevels((prev) => {
      if (!prev.has(levelId)) return prev
      const next = new Set(prev)
      next.delete(levelId)
      return next
    })
  }

  function markDeckQuantityCustom(levelId: string) {
    setCustomDeckLevels((prev) => new Set(prev).add(levelId))
  }

  function addOtherItem() {
    setDraft({ ...draft, otherItems: [...draft.otherItems, blankOtherItem(otherItemChoices[0]?.id ?? '')] })
  }

  function updateOtherItem(id: string, fields: Partial<BayConfigurationOtherItem>) {
    setDraft({
      ...draft,
      otherItems: draft.otherItems.map((other) => (other.id === id ? { ...other, ...fields } : other)),
    })
  }

  function removeOtherItem(id: string) {
    setDraft({ ...draft, otherItems: draft.otherItems.filter((other) => other.id !== id) })
  }

  const isComplete =
    draft.uprightItemId !== '' &&
    draft.levels.length > 0 &&
    draft.levels.every((lvl) => lvl.beamItemId !== '' && lvl.deckItemId !== '' && lvl.decksPerLevel > 0) &&
    draft.otherItems.every((other) => other.itemId !== '' && other.quantityPerBay > 0)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!isComplete) return
    setSaving(true)
    try {
      let id: string
      if (existing) {
        await updateBayConfiguration(existing.id, draft)
        id = existing.id
      } else {
        id = await createBayConfiguration(standingCountId, draft)
      }
      close()
      onSaved?.(id)
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <button type="button" onClick={open} disabled={!canBuild}>
        {label}
      </button>
      <dialog ref={dialogRef} className="location-dialog">
        <form onSubmit={handleSubmit}>
          <h2>{existing ? `Edit ${existing.name}` : 'Create Bay Configuration'}</h2>

          <fieldset>
            <legend>Upright</legend>
            <StandingRackingItemPicker
              items={uprightItems}
              selectedId={draft.uprightItemId}
              onSelect={(uprightItemId) => setDraft({ ...draft, uprightItemId })}
              addLabel="Add Upright"
            />
          </fieldset>

          <fieldset>
            <legend>Levels</legend>
            {draft.levels.map((level, index) => (
              <div key={level.id} className="bay-config-level">
                <p className="bay-config-level-heading">Level {index + 1}</p>
                <p className="bay-config-field-label">Beam</p>
                <StandingRackingItemPicker
                  items={beamItems}
                  selectedId={level.beamItemId}
                  onSelect={(beamItemId) => updateLevel(level.id, { beamItemId })}
                  addLabel="Add Beam"
                />
                <p className="bay-config-field-label">Wire Deck</p>
                <StandingRackingItemPicker
                  items={deckItems}
                  selectedId={level.deckItemId}
                  onSelect={(deckItemId) => updateLevel(level.id, { deckItemId })}
                  addLabel="Add Wire Deck"
                />
                <p className="bay-config-field-label">Quantity of Wire Decks for this Level</p>
                <div className="bay-config-deck-qty-row">
                  {DECK_QUANTITY_QUICK_PICKS.map((quantity) => (
                    <button
                      key={quantity}
                      type="button"
                      className={
                        !customDeckLevels.has(level.id) && level.decksPerLevel === quantity
                          ? 'bay-config-qty-button bay-config-qty-button--selected'
                          : 'bay-config-qty-button'
                      }
                      onClick={() => selectDeckQuantity(level.id, quantity)}
                    >
                      {quantity}
                    </button>
                  ))}
                  <button
                    type="button"
                    className={
                      customDeckLevels.has(level.id)
                        ? 'bay-config-qty-button bay-config-qty-button--selected'
                        : 'bay-config-qty-button'
                    }
                    onClick={() => markDeckQuantityCustom(level.id)}
                  >
                    Other
                  </button>
                </div>
                {customDeckLevels.has(level.id) && (
                  <input
                    type="number"
                    inputMode="numeric"
                    min={1}
                    value={level.decksPerLevel || ''}
                    onChange={(e) =>
                      updateLevel(level.id, { decksPerLevel: e.target.value === '' ? 0 : Number(e.target.value) })
                    }
                    placeholder="Decks on this level"
                  />
                )}
                <div className="bay-config-row">
                  <button type="button" onClick={() => removeLevel(level.id)}>
                    Remove
                  </button>
                </div>
              </div>
            ))}
            <button type="button" onClick={addLevel} disabled={beamItems.length === 0 || deckItems.length === 0}>
              + Add Level
            </button>

            <p className="bay-config-subheading">Other Items (per bay)</p>
            <button type="button" onClick={addOtherItem} disabled={otherItemChoices.length === 0}>
              + Add Other Item
            </button>
            {draft.otherItems.map((other) => (
              <div key={other.id} className="bay-config-row">
                <select
                  className="bay-config-select"
                  value={other.itemId}
                  onChange={(e) => updateOtherItem(other.id, { itemId: e.target.value })}
                >
                  <option value="">Select…</option>
                  {otherItemChoices.map((item) => (
                    <option key={item.id} value={item.id}>
                      {describeItem(item)}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  value={other.quantityPerBay}
                  onChange={(e) => updateOtherItem(other.id, { quantityPerBay: Number(e.target.value) || 1 })}
                  placeholder="Qty per bay"
                />
                <button type="button" onClick={() => removeOtherItem(other.id)}>
                  Remove
                </button>
              </div>
            ))}
          </fieldset>

          <div className="dialog-actions">
            <button type="button" onClick={close} disabled={saving}>
              Cancel
            </button>
            <button type="submit" disabled={saving || !isComplete}>
              Save Configuration
            </button>
          </div>
        </form>
      </dialog>
    </>
  )
}
