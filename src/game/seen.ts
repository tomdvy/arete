/**
 * Mémoire de ce que le jeu a déjà montré (coffres, boss, chapitres).
 * Première fois (aucune mémoire) : on initialise sans rien rejouer.
 */
import { weekStart } from '../core/dates'
import type { AppData, GameSeen, ISODate } from '../core/types'
import { useUI, type Fx } from '../store/ui'
import { useStore } from '../store/useStore'
import type { BossHit, BossState } from './bosses'
import { inventory } from './inventory'

const empty = (): GameSeen => ({ chests: [], bosses: {}, chapters: 0 })

export function patchSeen(fn: (s: GameSeen) => GameSeen) {
  useStore.getState().apply((d: AppData) => ({ ...d, gameSeen: fn(d.gameSeen ?? empty()) }))
}

/** Coups portés au boss entre la vie déjà montrée (`from`) et sa vie actuelle. */
export function newHits(b: BossState, from: number): BossHit[] {
  const out: BossHit[] = []
  let hp = b.maxHp
  for (const h of b.hits) {
    if (hp <= 0) break
    const after = Math.max(0, hp - h.amount)
    if (after < from) out.push(h)
    hp = after
  }
  return out
}

/**
 * Animations du jeu pas encore vues, dans l'ordre : coups au boss de la
 * semaine (et sa chute), puis les coffres. Tout est marqué comme vu.
 */
export function takeGameFx(date: ISODate): Fx[] {
  const { data } = useStore.getState()
  const inv = inventory(data, date)
  const monday = weekStart(date)
  const boss = inv.bosses.find((b) => b.weekStart === monday)
  if (!data.gameSeen) {
    patchSeen((s) => ({ ...s, chests: inv.chests.map((c) => c.id), bosses: boss ? { [monday]: boss.hp } : {} }))
    return []
  }
  const out: Fx[] = []
  let bosses = data.gameSeen.bosses
  if (boss && !boss.def.sanctuary) {
    const shown = data.gameSeen.bosses[monday] ?? boss.maxHp
    if (boss.hp < shown && boss.status !== 'asleep') {
      const hits = newHits(boss, shown)
      // Une bonne journée (2 PV) ne mérite pas un écran entier : une simple note.
      if (boss.hp > 0 && hits.every((h) => h.kind === 'day')) useUI.getState().toast(`${boss.def.name} : −${shown - boss.hp} PV`, 'bolt')
      else out.push({ kind: 'boss', boss, from: shown, hits })
    }
    if (shown !== boss.hp) bosses = { ...bosses, [monday]: boss.hp }
  } else if (boss && data.gameSeen.bosses[monday] !== boss.hp) {
    bosses = { ...bosses, [monday]: boss.hp }
  }
  const seen = new Set(data.gameSeen.chests)
  const fresh = inv.chests.filter((c) => !seen.has(c.id))
  out.push(...fresh.map((roll): Fx => ({ kind: 'chest', roll })))
  if (fresh.length || bosses !== data.gameSeen.bosses) {
    // On ne garde que les huit dernières semaines de boss en mémoire.
    const kept = Object.fromEntries(Object.entries(bosses).sort(([a], [b]) => b.localeCompare(a)).slice(0, 8))
    patchSeen((s) => ({ ...s, chests: [...s.chests, ...fresh.map((c) => c.id)], bosses: kept }))
  }
  return out
}
