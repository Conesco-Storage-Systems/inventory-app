import { v4 as uuidv4 } from 'uuid'
import { db } from './db'
import type { BayConfiguration } from '../models/types'

export async function listBayConfigurations(standingCountId: string) {
  return db.bayConfigurations.where('standingCountId').equals(standingCountId).toArray()
}

// Sequential per count — "T1", "T2"... — same count-and-increment
// convention as standingRackingItems' item labels (B1, U1, D1, O1).
async function nextBayConfigurationName(standingCountId: string): Promise<string> {
  const count = await db.bayConfigurations.where('standingCountId').equals(standingCountId).count()
  return `T${count + 1}`
}

export type BayConfigurationFields = Omit<BayConfiguration, 'id' | 'standingCountId' | 'name' | 'createdAt' | 'updatedAt'>

export async function createBayConfiguration(standingCountId: string, fields: BayConfigurationFields): Promise<string> {
  const id = uuidv4()
  const now = Date.now()
  const name = await nextBayConfigurationName(standingCountId)
  await db.bayConfigurations.add({
    id,
    standingCountId,
    name,
    ...fields,
    createdAt: now,
    updatedAt: now,
  })
  return id
}

// Name is auto-assigned at creation and never changes afterward — editing a
// configuration only ever touches its upright/levels/other-items.
export async function updateBayConfiguration(id: string, fields: BayConfigurationFields): Promise<void> {
  await db.bayConfigurations.update(id, {
    ...fields,
    updatedAt: Date.now(),
  })
}

export async function deleteBayConfiguration(id: string): Promise<void> {
  await db.bayConfigurations.delete(id)
}
