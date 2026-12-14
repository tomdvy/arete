/**
 * Données de démonstration (développement uniquement) : ~6 semaines réalistes.
 * Accessible dans la console : __arete.seed()
 */
import { addDays, today, weekStart } from '../core/dates'
import { createDefaultData } from '../core/defaults'
import { buildSession } from '../core/program'
import { earnedBadges } from '../core/badges'
import type { AppData, SessionType } from '../core/types'

const START: Record<string, number> = {
  squat: 50, inclineDb: 16, latPulldown: 45, rdl: 50, overheadExt: 20, inclineCurl: 8, standingCalf: 40, neckFlexion: 5, shrugs: 20,
  legPress: 100, bench: 45, chestRow: 40, seatedLegCurl: 30, lateralRaise: 6, dips: 0, seatedCalf: 30, neckExtension: 5, neckLateral: 2.5,
}

export function seedData(weeks = 6): AppData {
  const d = createDefaultData()
  const monday0 = addDays(weekStart(today()), -weeks * 7)
  d.profile.programStart = monday0
  d.settings.introSeen = true
  let n = 0
  let type: SessionType = 'A'
  const loads = { ...START }
  for (let w = 0; w <= weeks; w++) {
    const monday = addDays(monday0, w * 7)
    const days = w === 3 ? [0, 3] : [0, 2, 4] // une semaine ratée
    for (const day of days) {
      const date = addDays(monday, day)
      if (date >= today()) continue
      const exercises = buildSession(type, Math.min(w + 1, 12), false).map(({ exercise, sets }) => {
        const top = exercise.reps[1]
        const reps = Array.from({ length: sets }, (_, i) => Math.max(exercise.reps[0], top - (n % 3) - i))
        if (reps.every((r) => r >= top)) loads[exercise.id] += exercise.incrementKg
        else if (n % 2 === 0) loads[exercise.id] += exercise.incrementKg / 2
        return { exerciseId: exercise.id, sets: reps.map((r) => ({ weightKg: Math.round(loads[exercise.id] * 4) / 4, reps: r })) }
      })
      const t = new Date(`${date}T18:00:00`).getTime()
      d.workouts.push({ id: `seed${n}`, date, type, busy: false, startedAt: t, finishedAt: t + 70 * 60000, exercises })
      type = type === 'A' ? 'B' : 'A'
      n++
    }
    for (const day of [0, 2, 4]) {
      const date = addDays(monday, day)
      if (date > today()) continue
      d.weights.push({ date, kg: Math.round((55 + w * 0.32 + (day === 0 ? -0.2 : 0.15) + (w === 2 ? -0.15 : 0)) * 10) / 10 })
    }
    for (const day of [1, 3, 5, 6]) {
      const date = addDays(monday, day)
      if (date > today()) continue
      d.handstand.push({ id: `h${w}-${day}`, date, stage: Math.min(1 + Math.floor(w / 3), 2), holds: [18 + w * 3, 22 + w * 3, 15 + w * 2], minutes: 12 })
    }
    for (let i = 0; i < 7; i++) {
      const date = addDays(monday, i)
      if (date > today()) continue
      d.checklist[date] = { protein: i !== 5, shake: true, sleep: i % 3 !== 0 }
    }
  }
  d.stages = [{ stage: 1, date: addDays(monday0, 18) }]
  for (const id of earnedBadges(d, today())) d.badges[id] = today()
  return d
}
