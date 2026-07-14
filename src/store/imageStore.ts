// Session-only image storage. Uploaded avatars/photos are kept as object URLs
// in memory and referenced elsewhere by key. Nothing here is persisted — that
// is the deliberate "avatars are not saved" constraint. A tiny subscription
// lets React components re-render when a key's URL appears or changes.

import { uid } from '../model/factory'

const urls = new Map<string, string>()
const listeners = new Set<() => void>()

function emit() {
  listeners.forEach((l) => l())
}

export const imageStore = {
  subscribe(l: () => void): () => void {
    listeners.add(l)
    return () => listeners.delete(l)
  },

  get(key: string | undefined): string | undefined {
    return key ? urls.get(key) : undefined
  },

  has(key: string | undefined): boolean {
    return !!key && urls.has(key)
  },

  /** Store a File/Blob and return its new key. */
  async put(file: Blob): Promise<string> {
    const key = uid('img')
    urls.set(key, URL.createObjectURL(file))
    emit()
    return key
  },

  /** Replace the blob behind an existing key (keeps references stable). */
  async replace(key: string, file: Blob): Promise<void> {
    const old = urls.get(key)
    if (old) URL.revokeObjectURL(old)
    urls.set(key, URL.createObjectURL(file))
    emit()
  },

  remove(key: string) {
    const old = urls.get(key)
    if (old) URL.revokeObjectURL(old)
    urls.delete(key)
    emit()
  },
}
