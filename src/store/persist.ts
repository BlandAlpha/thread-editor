import type { StoreDoc } from '../model/types'
import { SCHEMA_VERSION } from '../model/types'

const KEY = 'thread-editor:doc'

// LocalStorage-backed document persistence. Images are never in here (they live
// in the session imageStore), so the payload stays small. Load is defensive:
// any parse/shape failure falls back to null so the app can seed a fresh doc.

export function loadDoc(): StoreDoc | null {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return null
    const doc = JSON.parse(raw) as StoreDoc
    return migrate(doc)
  } catch {
    return null
  }
}

export function saveDoc(doc: StoreDoc): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(doc))
  } catch {
    // Quota or private-mode failure — non-fatal; the in-memory doc is intact.
  }
}

// Forward-migrate an older document. Only v1 exists today; the switch is the
// hook for future versions.
export function migrate(doc: StoreDoc): StoreDoc {
  if (!doc || typeof doc !== 'object' || !Array.isArray(doc.projects)) {
    throw new Error('invalid document')
  }
  return { ...doc, version: SCHEMA_VERSION }
}

// ----- JSON file export / import (single-project archives) ------------------

export function projectToJson(doc: StoreDoc): string {
  return JSON.stringify(doc, null, 2)
}
