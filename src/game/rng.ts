/**
 * Hasard déterministe : le même identifiant donne toujours le même tirage.
 * Ainsi coffres, défis et Lune de sang se recalculent à l'identique après
 * un import de sauvegarde.
 */

/** Hachage FNV-1a 32 bits. */
export function hash(s: string): number {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  // Mélange final (meilleure répartition des bits faibles).
  h ^= h >>> 16
  h = Math.imul(h, 2246822507)
  h ^= h >>> 13
  h = Math.imul(h, 3266489909)
  h ^= h >>> 16
  return h >>> 0
}

/** Nombre pseudo-aléatoire dans [0, 1). */
export const rand = (s: string) => hash(s) / 4294967296

/** Élément pseudo-aléatoire d'une liste. */
export const pick = <T,>(list: T[], seed: string): T => list[hash(seed) % list.length]
