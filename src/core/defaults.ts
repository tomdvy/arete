/**
 * État initial de l'application, préconfiguré pour Tom.
 */
import { nextMonday, today } from './dates'
import type { AppData, Reminder } from './types'

export const SCHEMA_VERSION = 1

const MON_WED_FRI = [0, 2, 4]

export const DEFAULT_REMINDERS: Reminder[] = [
  { id: 'workout', enabled: false, time: '17:30', days: MON_WED_FRI },
  { id: 'weight', enabled: false, time: '07:45', days: MON_WED_FRI },
  { id: 'handstand', enabled: false, time: '20:30', days: [1, 3, 5, 6] },
  { id: 'shake', enabled: false, time: '16:00', days: [0, 1, 2, 3, 4, 5, 6] },
]

export function createDefaultData(now: Date = new Date()): AppData {
  return {
    schemaVersion: SCHEMA_VERSION,
    profile: {
      name: 'Tom',
      heightCm: 173,
      startWeightKg: 55,
      goalWeightKg: 62,
      // Semaine 1 = le lundi qui suit la première ouverture (modifiable).
      programStart: nextMonday(today(now)),
      kcalTarget: 3000,
      proteinTarget: 110,
      defaultDays: MON_WED_FRI,
      preferredSlot: 'soir',
    },
    settings: {
      sound: true,
      haptics: true,
      motion: 'auto',
      reminders: DEFAULT_REMINDERS,
    },
    workouts: [],
    weights: [],
    handstand: [],
    stages: [],
    checklist: {},
    calories: [],
    schedules: {},
    truces: [],
    badges: {},
    quotes: { order: [], index: 0, lastAdvance: 0, contextual: {} },
    dismissed: {},
    lastOpenedAt: 0,
    active: null,
    eloSeen: null,
    game: { equipped: {}, title: null, background: 'nuit' },
    gameSeen: null,
  }
}
