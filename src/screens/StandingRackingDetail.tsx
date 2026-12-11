import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import BayConfigurationCard from '../components/BayConfigurationCard'
import BayConfigurationDialog from '../components/BayConfigurationDialog'
import ConfirmDeleteDialog from '../components/ConfirmDeleteDialog'
import RackRowDialog from '../components/RackRowDialog'
import RackRowPhotos from '../components/RackRowPhotos'
import RowGroupCard from '../components/RowGroupCard'
import RowGroupDialog from '../components/RowGroupDialog'
import SitePhotoPicker from '../components/SitePhotoPicker'
import StandingRackingItemPhotos from '../components/StandingRackingItemPhotos'
import StartingPointEditor from '../components/StartingPointEditor'
import { computeSiteMaterials } from '../db/computeRowMaterials'
import { db } from '../db/db'
import { addRackRow, deleteRackRow, duplicateRackRow, listRackRows, updateRackRowStartingPoint } from '../db/rackRows'
import { listRowGroups } from '../db/rowGroups'
import {
  deleteStandingRackingItem,
  describeStandingRackingItem,
  listStandingRackingItems,
} from '../db/standingRackingItems'
import { confirmStandingMaterialCount } from '../db/standingMaterialCounts'
import { getStandingSitePhoto, removeStandingSitePhoto, setStandingSitePhoto } from '../db/standingSitePhoto'
import {
  ITEM_TYPE_LABELS,
  type BayConfiguration,
  type ItemType,
  type RackRow,
  type RowGroup,
  type StandingRackingItem,
} from '../models/types'
import { useRole } from '../state/RoleContext'

const ITEM_TYPE_ORDER: ItemType[] = ['upright', 'beam', 'wireDeck', 'misc']

export default function StandingRackingDetail() {
  const { permissions } = useRole()
  const { countId } = useParams<{ countId: string }>()
  const [siteName, setSiteName] = useState('')
  const [siteAddress, setSiteAddress] = useState('')
  const [siteInfo, setSiteInfo] = useState('')
  const [loadedDraft, setLoadedDraft] = useState(false)
  const [editing, setEditing] = useState(false)
  const [deletingItem, setDeletingItem] = useState<StandingRackingItem | null>(null)
  const [showTotals, setShowTotals] = useState(false)
  const [deletingRow, setDeletingRow] = useState<RackRow | null>(null)

  const count = useLiveQuery(
    () => (countId ? db.standingMaterialCounts.get(countId) : undefined),
    [countId],
  )

  const sitePhoto = useLiveQuery(() => (countId ? getStandingSitePhoto(countId) : undefined), [countId])

  const bayConfigurations =
    useLiveQuery<BayConfiguration[]>(
      () =>
        countId
          ? db.bayConfigurations.where('standingCountId').equals(countId).toArray()
          : Promise.resolve([]),
      [countId],
    ) ?? []

  const rackRows =
    useLiveQuery<RackRow[]>(() => (countId ? listRackRows(countId) : Promise.resolve([])), [countId]) ?? []

  const rowGroups =
    useLiveQuery<RowGroup[]>(() => (countId ? listRowGroups(countId) : Promise.resolve([])), [countId]) ?? []

  const items =
    useLiveQuery<StandingRackingItem[]>(
      () => (countId ? listStandingRackingItems(countId) : Promise.resolve([])),
      [countId],
    ) ?? []

  const configsById = new Map(bayConfigurations.map((c) => [c.id, c]))
  const itemsById = new Map(items.map((i) => [i.id, i]))
  const siteTotals = showTotals ? computeSiteMaterials(rackRows, configsById, itemsById, rowGroups) : null

  // Seed the editable draft from the loaded record once, not on every
  // change — otherwise typing would keep getting overwritten by the
  // useLiveQuery result lagging one keystroke behind. An unconfirmed count
  // starts straight in edit mode; a confirmed one starts in the compact view.
  if (count && !loadedDraft) {
    setSiteName(count.siteName)
    setSiteAddress(count.siteAddress)
    setSiteInfo(count.siteInfo)
    setEditing(!count.confirmed)
    setLoadedDraft(true)
  }

  async function handleConfirm() {
    if (!count) return
    await confirmStandingMaterialCount(count.id, { siteName, siteAddress, siteInfo })
    setEditing(false)
  }

  function startEditing() {
    if (!count) return
    setSiteName(count.siteName)
    setSiteAddress(count.siteAddress)
    setSiteInfo(count.siteInfo)
    setEditing(true)
  }

  async function handleAddRow() {
    if (!count) return
    await addRackRow(count.id, `Row ${rackRows.length + 1}`)
  }

  async function handleDuplicateRow(row: RackRow) {
    await duplicateRackRow(row, `Row ${rackRows.length + 1}`)
  }

  async function handleSitePhotoSelected(file: File) {
    if (countId) await setStandingSitePhoto(countId, file)
  }

  async function handleSitePhotoRemoved() {
    if (countId) await removeStandingSitePhoto(countId)
  }

  if (!permissions.viewCountingTools) {
    return (
      <main className="page page-wide">
        <p>
          <Link to="/">← Back</Link>
        </p>
        <p>Your role doesn't have permission to view this.</p>
      </main>
    )
  }

  if (!count) {
    return (
      <main className="page page-wide">
        <p>
          <Link to="/counting-tools/standing-racking">← Standing Racking</Link>
        </p>
        <p>Count not found.</p>
      </main>
    )
  }

  return (
    <main className="page page-wide">
      <p>
        <Link to="/counting-tools/standing-racking">← Standing Racking</Link>
      </p>

      <div className="location-header-row">
        <div className="location-info site-info-card">
          {editing ? (
            <div className="site-edit-form">
              <label>
                Site Name
                <input type="text" value={siteName} onChange={(e) => setSiteName(e.target.value)} />
              </label>
              <label>
                Site Address
                <input type="text" value={siteAddress} onChange={(e) => setSiteAddress(e.target.value)} />
              </label>
              <label>
                Site Info
                <textarea value={siteInfo} onChange={(e) => setSiteInfo(e.target.value)} rows={3} />
              </label>
              <div className="dialog-actions">
                <button type="button" onClick={handleConfirm}>
                  Confirm
                </button>
              </div>
            </div>
          ) : (
            <>
              <h1>{count.siteName || 'Untitled site'}</h1>
              {count.siteAddress && <p className="location-address">{count.siteAddress}</p>}
              {count.siteInfo && <p className="location-notes">{count.siteInfo}</p>}
              <p className="edit-site-row">
                <button type="button" onClick={startEditing}>
                  Edit
                </button>
              </p>
            </>
          )}
        </div>
        <div className="locked-image-box">
          <SitePhotoPicker
            photo={sitePhoto}
            alt={`${count.siteName || 'Untitled site'} site photo`}
            onSelect={handleSitePhotoSelected}
            onRemove={handleSitePhotoRemoved}
          />
          <p className="project-images-link">
            <Link to={`/counting-tools/standing-racking/${count.id}/project-images`}>View project images</Link>
          </p>
        </div>
      </div>

      {!editing && (
        <>
          {rackRows[0] && (
            <StartingPointEditor
              value={rackRows[0].startingPoint}
              onSave={(startingPoint) => updateRackRowStartingPoint(rackRows[0].id, startingPoint)}
            />
          )}

          <p className="add-item-row">
            <Link to={`/counting-tools/standing-racking/${count.id}/items/new`}>
              <button type="button">+ Add Item</button>
            </Link>
          </p>

          {ITEM_TYPE_ORDER.map((itemType) => {
            const itemsOfType = items.filter((i) => i.itemType === itemType)
            if (itemsOfType.length === 0) return null
            return (
              <section key={itemType} className="item-section">
                <h2>{ITEM_TYPE_LABELS[itemType]}s</h2>
                <ul className="location-list location-list--compact">
                  {itemsOfType.map((item) => (
                    <li key={item.id} className="location-list-row">
                      <div className="location-list-info">
                        <strong>{item.label}</strong> {describeStandingRackingItem(item)}
                      </div>
                      <div className="location-list-actions">
                        <StandingRackingItemPhotos item={item} />
                        <button type="button" className="delete-button" onClick={() => setDeletingItem(item)}>
                          Delete
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            )
          })}

          {bayConfigurations.length > 0 && (
            <section className="item-section">
              <div className="bay-config-section-header">
                <h2>Bay Configurations</h2>
                <BayConfigurationDialog standingCountId={count.id} items={items} />
              </div>
              <div className="bay-config-grid">
                {bayConfigurations.map((config) => (
                  <BayConfigurationCard
                    key={config.id}
                    standingCountId={count.id}
                    config={config}
                    items={items}
                    itemsById={itemsById}
                  />
                ))}
              </div>
            </section>
          )}

          {rackRows.map((row) => {
            const bayCountsByConfig = new Map<string, number>()
            for (const segment of row.segments) {
              bayCountsByConfig.set(segment.bayConfigId, (bayCountsByConfig.get(segment.bayConfigId) ?? 0) + segment.bayCount)
            }
            const configEntries = Array.from(bayCountsByConfig.entries())
              .map(([configId, bayCount]) => {
                const config = configsById.get(configId)
                return config ? { configId, bayCount, name: config.name } : null
              })
              .filter((entry): entry is { configId: string; bayCount: number; name: string } => entry !== null)
            return (
              <div key={row.id} className="dashboard-card">
                <div className="row-card-header">
                  <h2>{row.name}</h2>
                  <div className="row-card-actions">
                    <BayConfigurationDialog standingCountId={count.id} items={items} />
                    {bayConfigurations.length > 0 && (
                      <RackRowDialog bayConfigurations={bayConfigurations} existing={row} />
                    )}
                    <button type="button" onClick={() => handleDuplicateRow(row)}>
                      Duplicate
                    </button>
                    <RackRowPhotos rackRowId={row.id} />
                    <button type="button" className="delete-button" onClick={() => setDeletingRow(row)}>
                      Delete
                    </button>
                  </div>
                </div>

                {row.segments.length > 0 && (
                  <p className="location-notes">
                    {configEntries.map((entry, index) => (
                      <span key={entry.configId}>
                        {index > 0 && ', '}
                        <strong>
                          {entry.bayCount} - {entry.name}
                        </strong>
                      </span>
                    ))}
                  </p>
                )}
              </div>
            )
          })}

          <p className="add-item-row">
            <button type="button" onClick={handleAddRow}>
              Add Row
            </button>
          </p>

          {rackRows.length >= 2 && (
            <section className="item-section">
              <div className="bay-config-section-header">
                <h2>Row Groups</h2>
                <RowGroupDialog standingCountId={count.id} rows={rackRows} items={items} existingGroups={rowGroups} />
              </div>
              {rowGroups.length > 0 && (
                <div className="bay-config-grid">
                  {rowGroups.map((group) => (
                    <RowGroupCard
                      key={group.id}
                      standingCountId={count.id}
                      group={group}
                      rows={rackRows}
                      items={items}
                      existingGroups={rowGroups}
                      itemsById={itemsById}
                    />
                  ))}
                </div>
              )}
            </section>
          )}

          <p className="calculate-totals-row">
            <button type="button" className="calculate-totals-button" onClick={() => setShowTotals(true)}>
              Calculate Totals
            </button>
          </p>

          {siteTotals && (
            <section className="item-section">
              <h2>Totals</h2>
              {(
                [
                  ['Uprights', siteTotals.uprights],
                  ['Beams', siteTotals.beams],
                  ['Wire Decks', siteTotals.decks],
                  ['Other', siteTotals.other],
                ] as const
              ).map(([label, list]) =>
                list.length > 0 ? (
                  <div key={label} className="totals-group">
                    <h3>{label}</h3>
                    <ul className="location-list location-list--compact">
                      {list.map((t) => (
                        <li key={t.itemId} className="location-list-row">
                          <div className="location-list-info">
                            <strong>{t.count}</strong> - {describeStandingRackingItem(t.item)}
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null,
              )}
            </section>
          )}

          {deletingItem && (
            <ConfirmDeleteDialog
              onConfirm={() => deleteStandingRackingItem(deletingItem.id)}
              onClose={() => setDeletingItem(null)}
              message={`Delete ${deletingItem.label}? Any Bay Configuration using it will keep a reference that no longer resolves — remove it from those configurations first if it's in use.`}
            />
          )}

          {deletingRow && (
            <ConfirmDeleteDialog
              onConfirm={() => deleteRackRow(deletingRow.id)}
              onClose={() => setDeletingRow(null)}
              message={`Delete ${deletingRow.name}?`}
            />
          )}
        </>
      )}
    </main>
  )
}
