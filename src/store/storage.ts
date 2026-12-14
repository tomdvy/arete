/**
 * Stockage persistant : IndexedDB (plus robuste que localStorage sur iPhone,
 * pas de limite de 5 Mo), avec repli sur localStorage si IndexedDB est
 * indisponible (navigation privée sur certains navigateurs).
 */
import { del, get, set } from 'idb-keyval'
import type { StateStorage } from 'zustand/middleware'

const hasIDB = () => typeof indexedDB !== 'undefined'

export const appStorage: StateStorage = {
  async getItem(name) {
    if (hasIDB()) {
      try {
        return (await get<string>(name)) ?? null
      } catch {
        /* on tente localStorage */
      }
    }
    return typeof localStorage !== 'undefined' ? localStorage.getItem(name) : null
  },
  async setItem(name, value) {
    if (hasIDB()) {
      try {
        await set(name, value)
        return
      } catch {
        /* on tente localStorage */
      }
    }
    if (typeof localStorage !== 'undefined') localStorage.setItem(name, value)
  },
  async removeItem(name) {
    if (hasIDB()) await del(name).catch(() => undefined)
    if (typeof localStorage !== 'undefined') localStorage.removeItem(name)
  },
}

/** Demande au navigateur de ne pas effacer les données en cas de manque de place. */
export async function requestPersistence(): Promise<boolean> {
  try {
    return (await navigator.storage?.persist?.()) ?? false
  } catch {
    return false
  }
}
