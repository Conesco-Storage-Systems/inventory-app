import type { BayConfiguration, RackRow, RowGroup, StandingRackingItem } from '../models/types'

export interface RowMaterialTotal {
  itemId: string
  item: StandingRackingItem
  count: number
}

export interface RowMaterialTotals {
  uprights: RowMaterialTotal[]
  beams: RowMaterialTotal[]
  decks: RowMaterialTotal[]
  other: RowMaterialTotal[]
}

function addTo(counts: Map<string, number>, itemId: string, amount: number) {
  if (!itemId || amount <= 0) return
  counts.set(itemId, (counts.get(itemId) ?? 0) + amount)
}

function toList(counts: Map<string, number>, itemsById: Map<string, StandingRackingItem>): RowMaterialTotal[] {
  return Array.from(counts.entries())
    .map(([itemId, count]) => {
      const item = itemsById.get(itemId)
      return item ? { itemId, item, count } : null
    })
    .filter((entry): entry is RowMaterialTotal => entry !== null)
}

// Uprights share a frame at every bay-to-bay junction, including at a
// configuration boundary, so total frames = total bays + 1 — never
// bayCount x 2. Each segment "owns" the leading frame of each of its own
// bays by default (so a boundary frame counts under the FOLLOWING
// segment's upright); a transitionOverrides entry flips that one shared
// frame to the PRECEDING segment's upright instead. Beams and decks never
// share between bays — they're built level by level, each level
// contributing bayCount x 2 beams (front+back rail) of that level's beam,
// and bayCount x decksPerLevel decks of that level's deck. "Other" items
// are a flat bayCount x quantityPerBay per segment, no boundary logic.
// Totals are keyed by the actual StandingRackingItem id (not by bay
// configuration), since two configurations can share the same physical
// item and the goal is "how many of each material," not "how many per
// configuration."
export function computeRowMaterials(
  row: RackRow,
  configsById: Map<string, BayConfiguration>,
  itemsById: Map<string, StandingRackingItem>,
): RowMaterialTotals {
  const uprightCounts = new Map<string, number>()
  const beamCounts = new Map<string, number>()
  const deckCounts = new Map<string, number>()
  const otherCounts = new Map<string, number>()
  const segs = row.segments

  segs.forEach((seg, i) => {
    const config = configsById.get(seg.bayConfigId)
    if (!config) return

    let ownFrames = seg.bayCount
    if (i > 0 && row.transitionOverrides.includes(i - 1)) {
      ownFrames -= 1
      const prevConfig = configsById.get(segs[i - 1].bayConfigId)
      if (prevConfig) addTo(uprightCounts, prevConfig.uprightItemId, 1)
    }
    addTo(uprightCounts, config.uprightItemId, ownFrames)

    for (const level of config.levels) {
      addTo(beamCounts, level.beamItemId, seg.bayCount * 2)
      addTo(deckCounts, level.deckItemId, seg.bayCount * level.decksPerLevel)
    }
    for (const other of config.otherItems) {
      addTo(otherCounts, other.itemId, seg.bayCount * other.quantityPerBay)
    }
  })

  // The row's trailing end always needs one more frame than the bays
  // account for — it belongs to the last segment since nothing follows it.
  if (segs.length > 0) {
    const lastConfig = configsById.get(segs[segs.length - 1].bayConfigId)
    if (lastConfig) addTo(uprightCounts, lastConfig.uprightItemId, 1)
  }

  return {
    uprights: toList(uprightCounts, itemsById),
    beams: toList(beamCounts, itemsById),
    decks: toList(deckCounts, itemsById),
    other: toList(otherCounts, itemsById),
  }
}

export function totalRowBayCount(row: RackRow): number {
  return row.segments.reduce((sum, seg) => sum + seg.bayCount, 0)
}

// Same per-item totals as computeRowMaterials, summed across every row in
// the site instead of just one — the "Calculate Totals" button's number.
// Also folds in each row group's junction hardware (ties/spacers between
// back-to-back rows) as "other" material: quantityPerBay x however many
// bays the two joined rows actually have in common, so a group never
// counts more ties than there are bay positions to put them at.
export function computeSiteMaterials(
  rows: RackRow[],
  configsById: Map<string, BayConfiguration>,
  itemsById: Map<string, StandingRackingItem>,
  rowGroups: RowGroup[] = [],
): RowMaterialTotals {
  const uprightCounts = new Map<string, number>()
  const beamCounts = new Map<string, number>()
  const deckCounts = new Map<string, number>()
  const otherCounts = new Map<string, number>()

  for (const row of rows) {
    const totals = computeRowMaterials(row, configsById, itemsById)
    for (const t of totals.uprights) addTo(uprightCounts, t.itemId, t.count)
    for (const t of totals.beams) addTo(beamCounts, t.itemId, t.count)
    for (const t of totals.decks) addTo(deckCounts, t.itemId, t.count)
    for (const t of totals.other) addTo(otherCounts, t.itemId, t.count)
  }

  const rowsById = new Map(rows.map((r) => [r.id, r]))
  for (const group of rowGroups) {
    group.junctions.forEach((junction, i) => {
      const rowA = rowsById.get(group.rowIds[i])
      const rowB = rowsById.get(group.rowIds[i + 1])
      if (!rowA || !rowB) return
      const bayCount = Math.min(totalRowBayCount(rowA), totalRowBayCount(rowB))
      addTo(otherCounts, junction.itemId, bayCount * junction.quantityPerBay)
    })
  }

  return {
    uprights: toList(uprightCounts, itemsById),
    beams: toList(beamCounts, itemsById),
    decks: toList(deckCounts, itemsById),
    other: toList(otherCounts, itemsById),
  }
}
