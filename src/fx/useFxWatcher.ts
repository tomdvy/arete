/**
 * Guetteur d'événements : à l'ouverture de l'app et après chaque action, on
 * regarde ce qui a changé depuis la dernière fois (elo, série, poids,
 * trophées, quêtes) et on met les animations dans la file, dans l'ordre.
 *
 * Il ne se déclenche jamais pendant un match ni pendant une animation.
 * Ce qui a été vu est mémorisé : elo dans les données (eloSeen), le reste
 * (série, palier de poids, quêtes du jour) dans le stockage local du Mac.
 */
import { useEffect } from 'react'
import * as A from '../core/actions'
import { newBadges } from '../core/badges'
import { formatShort } from '../core/dates'
import { currentWeight } from '../core/weight'
import type { Derived } from '../hooks/useDerived'
import { useStore } from '../store/useStore'
import { useUI, type Fx } from '../store/ui'
import { milestones } from '../ui/game'
import { takeGameFx } from '../game/seen'
import { comebackHint, eloFx, isMinor, netDelta, takeEloFrames } from './sequence'

interface Memory {
  /** Série affichée la dernière fois. */
  streak: number
  /** Dernier palier de poids célébré (0 = aucun). */
  milestone: number
  /** Dernier jour où les quêtes bouclées ont été célébrées. */
  quests: string
}

const KEY = 'arete.fx'

function readMemory(): Memory | null {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? (JSON.parse(raw) as Memory) : null
  } catch {
    return null
  }
}

function writeMemory(m: Memory) {
  try {
    localStorage.setItem(KEY, JSON.stringify(m))
  } catch {
    /* stockage plein ou privé : on réessaiera */
  }
}

/** Toutes les quêtes du jour faites ? (mêmes règles que l'accueil) */
function questsComplete(d: Derived): boolean {
  const data = useStore.getState().data
  const check = data.checklist[d.date]
  const hs = d.plan.tasks.find((t) => t.id === 'handstand')
  const weigh = d.plan.tasks.find((t) => t.id === 'weight')
  return Boolean(check?.protein && check.shake && check.sleep && hs?.done && (!weigh || weigh.done))
}

export function useFxWatcher(d: Derived) {
  const hydrated = useStore((s) => s.hydrated)
  const workoutOpen = useUI((s) => s.workoutOpen)
  const busy = useUI((s) => s.fx.length > 0)

  useEffect(() => {
    if (!hydrated || workoutOpen || busy) return
    const { data, apply } = useStore.getState()
    const ui = useUI.getState()
    const queue: Fx[] = []

    // 1. Classement : gains et pertes pas encore montrés.
    const frames = takeEloFrames(d.date)
    if (frames.length) {
      if (isMinor(frames)) ui.showMini(frames)
      else {
        let hint: string | undefined
        if (netDelta(frames) < 0) {
          const next = d.plan.workout && !d.plan.workoutDone
            ? { date: d.date, label: 'aujourd’hui' }
            : d.plan.nextWorkout
              ? { date: d.plan.nextWorkout.date, label: formatShort(d.plan.nextWorkout.date).split(' ')[0] }
              : null
          hint = comebackHint(d.elo, next?.date ?? null, next?.label ?? null)
        }
        queue.push(...eloFx(frames, d.reg.current, hint))
      }
    }

    // 2. Série, palier de poids, quêtes : comparés à la dernière visite.
    const mem = readMemory()
    const weight = currentWeight(data.weights, data.profile.startWeightKg)
    const reached = milestones(data.profile.startWeightKg, data.profile.goalWeightKg).filter((m) => weight >= m).at(-1) ?? 0
    const questsDone = questsComplete(d)
    if (mem) {
      if (d.reg.current < mem.streak && mem.streak > 0) queue.push({ kind: 'streakLost', best: d.reg.best, lost: mem.streak })
      if (reached > mem.milestone) queue.push({ kind: 'weight', milestone: reached })
    }

    // 3. Trophées mérités mais pas encore enregistrés (pesée, check-list…).
    const ids = newBadges(data, d.date)
    if (ids.length) {
      apply((x) => A.unlockBadges(x, ids, d.date))
      queue.push({ kind: 'badges', ids })
    }

    // 3 bis. Boss et coffres pas encore montrés (bonne journée cochée, pesée,
    // import…). Jamais rejoués : la mémoire est dans les données.
    queue.push(...takeGameFx(d.date))

    // 4. Quêtes du jour bouclées : une fois par jour.
    let questsDay = mem?.quests ?? ''
    if (questsDone && questsDay !== d.date) {
      // Première visite : on mémorise sans célébrer ce qui était déjà fait.
      if (mem) queue.push({ kind: 'quests' })
      questsDay = d.date
    }

    const next: Memory = { streak: d.reg.current, milestone: Math.max(reached, mem?.milestone ?? 0), quests: questsDay }
    if (!mem || next.streak !== mem.streak || next.milestone !== mem.milestone || next.quests !== mem.quests) writeMemory(next)
    if (queue.length) ui.pushFx(...queue)
  }, [hydrated, workoutOpen, busy, d])
}
