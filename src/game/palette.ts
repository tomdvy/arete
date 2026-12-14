/** Couleurs de l'avatar selon le rang. */

export function auraColors(rank: number) {
  if (rank >= 6) return { core: '#fff6f2', mid: '#ff4a63', outer: '#e0233f', eye: '#fff6f2' }
  if (rank >= 4) return { core: '#ffd2b8', mid: '#ff4a63', outer: '#9e1028', eye: '#ffd9df' }
  if (rank >= 2) return { core: '#ff8a7a', mid: '#e0233f', outer: '#6b0b1c', eye: '#ffb3bd' }
  return { core: '#c9b8b0', mid: '#7a1a2a', outer: '#3a0a12', eye: '#f3eee6' }
}


/** Couleur de rareté des objets du jeu (lueur, titres, cadres). */
export const RARITY_HEX: Record<import('./items').Rarity, string> = { commun: '#c9c2b8', rare: '#5aa6ff', epique: '#b96bff', legendaire: '#e6b45a' }
