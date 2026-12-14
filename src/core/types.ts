/**
 * Modèle de données d'Arétè.
 *
 * Principe : on ne stocke que des FAITS (séances, pesées, tenues…).
 * Tout le reste (XP, rang, streak, badges, conseils) est CALCULÉ à partir
 * de ces faits. Ainsi, un import JSON ou une correction de saisie remet
 * toujours l'application dans un état cohérent.
 */
import type { EloSeen } from './elo'

/** Date locale au format "AAAA-MM-JJ" (jamais d'heure, jamais d'UTC). */
export type ISODate = string

/** Type de séance : A et B en alternance. */
export type SessionType = 'A' | 'B'

/** Créneau d'une journée, utilisé par le planificateur. */
export type Slot = 'matin' | 'aprem' | 'soir'

// ---------------------------------------------------------------------------
// Programme
// ---------------------------------------------------------------------------

/**
 * Rôle d'un exercice dans la séance :
 * - main : polyarticulaire principal (gardé en mode « semaine chargée »)
 * - accessory : isolation
 * - neck : travail du cou en fin de séance
 */
export type ExerciseRole = 'main' | 'accessory' | 'neck'

export interface Exercise {
  id: string
  name: string
  role: ExerciseRole
  /** Fourchette de répétitions visée [min, max]. */
  reps: [number, number]
  /** Repos entre les séries, en secondes. */
  restSec: number
  /** Pas d'augmentation de charge conseillé (kg). */
  incrementKg: number
  /** Charge saisie = lest ajouté au poids du corps (dips…). */
  bodyweight?: boolean
  /** La charge s'entend par haltère. */
  perHand?: boolean
  /** Répétitions par côté (flexion latérale du cou…). */
  perSide?: boolean
  /** Consigne technique courte, affichée pendant la séance. */
  cue: string
  /** Variantes possibles si la machine est prise. */
  alternatives: string[]
}

export interface WeekPlan {
  week: number
  /** Nom de la phase (Fondation, Construction…). */
  phase: string
  /** Nombre de séries pour chaque rôle d'exercice. */
  sets: Record<ExerciseRole, number>
  /** Réserve de répétitions visée (RIR), sous forme de texte : "2", "1–2". */
  rir: string
  deload: boolean
  /** Conseil de la semaine. */
  note: string
}

// ---------------------------------------------------------------------------
// Journaux (les faits)
// ---------------------------------------------------------------------------

export interface SetLog {
  weightKg: number
  reps: number
  /** Heure de validation (ms), pour le combo du match. Absente des anciennes séances. */
  at?: number
}

export interface ExerciseLog {
  exerciseId: string
  /** Variante utilisée si ce n'était pas l'exercice prévu. */
  alternative?: string
  sets: SetLog[]
}

export interface WorkoutLog {
  id: string
  date: ISODate
  type: SessionType
  /** Séance raccourcie du mode « semaine chargée ». */
  busy: boolean
  /** Horodatages en millisecondes. */
  startedAt: number
  finishedAt: number
  exercises: ExerciseLog[]
}

export interface WeightEntry {
  date: ISODate
  kg: number
}

export interface HandstandLog {
  id: string
  date: ISODate
  /** Étape travaillée (1 à 5). */
  stage: number
  /** Durée des tenues chronométrées, en secondes. */
  holds: number[]
  /** Durée totale de la séance d'entraînement, en minutes. */
  minutes: number
}

export interface StageValidation {
  stage: number
  date: ISODate
}

export interface DailyChecklist {
  protein: boolean
  shake: boolean
  sleep: boolean
}

/** Changement de l'objectif calorique (conseil accepté ou saisie manuelle). */
export interface CalorieChange {
  date: ISODate
  kcal: number
  reason: string
}

// ---------------------------------------------------------------------------
// Planification
// ---------------------------------------------------------------------------

/** Indisponibilités d'une journée, par créneau. */
export type DayAvailability = Record<Slot, boolean>

export interface WeekSchedule {
  /** Lundi de la semaine concernée. */
  weekStart: ISODate
  /** busy[0] = lundi … busy[6] = dimanche ; true = créneau pris. */
  busy: DayAvailability[]
  /** Mode « semaine chargée » : séances raccourcies (~40 min). */
  heavyWeek: boolean
  /** Séances planifiées (date + créneau). */
  planned: PlannedSession[]
}

export interface PlannedSession {
  date: ISODate
  slot: Slot
}

/** Rappel par notification. */
export interface Reminder {
  id: 'workout' | 'weight' | 'handstand' | 'shake'
  enabled: boolean
  /** Heure "HH:MM". */
  time: string
  /** Jours concernés (0 = lundi … 6 = dimanche). */
  days: number[]
}

// ---------------------------------------------------------------------------
// Profil, réglages et état complet
// ---------------------------------------------------------------------------

export interface Profile {
  name: string
  heightCm: number
  startWeightKg: number
  goalWeightKg: number
  /** Lundi de la semaine 1 du programme de 12 semaines. */
  programStart: ISODate
  kcalTarget: number
  proteinTarget: number
  /** Jours de séance par défaut (0 = lundi). */
  defaultDays: number[]
  preferredSlot: Slot
}

/** Animations : suivre le réglage du Mac, toujours complètes, ou version sobre. */
export type MotionPref = 'auto' | 'full' | 'reduced'

export interface Settings {
  sound: boolean
  haptics: boolean
  /** Animations complètes ou sobres (« mouvement réduit »). */
  motion: MotionPref
  reminders: Reminder[]
}

/** État de la rotation des phrases (aucune répétition avant d'avoir fait le tour). */
export interface QuoteRotation {
  order: string[]
  index: number
  /** Horodatage du dernier changement de phrase. */
  lastAdvance: number
  /** Index de rotation par contexte (séance validée, record…). */
  contextual: Record<string, number>
}

/** Série de la séance en cours : préremplie, puis validée par Tom. */
export interface ActiveSet extends SetLog {
  done: boolean
}

export interface ActiveExercise {
  exerciseId: string
  alternative?: string
  sets: ActiveSet[]
}

/** Séance en cours, sauvegardée pour survivre à une fermeture de l'app. */
export interface ActiveWorkout {
  type: SessionType
  busy: boolean
  startedAt: number
  /** Index de l'exercice affiché. */
  current: number
  exercises: ActiveExercise[]
  /** Fin du repos en cours (horodatage), null si aucun repos. */
  restEndsAt: number | null
}

/**
 * Choix du joueur dans le jeu (préférences, pas des faits) : équipement
 * porté par emplacement, titre affiché, fond de l'accueil. Un objet choisi
 * mais pas (ou plus) possédé est simplement ignoré à l'affichage.
 */
export interface GameChoices {
  equipped: Record<string, string>
  title: string | null
  background: string
}

/**
 * Ce que le jeu a déjà montré (coffres ouverts, boss, chapitres), pour ne
 * jamais rejouer une animation. Comme eloSeen, ce n'est pas un fait.
 */
export interface GameSeen {
  /** Identifiants des coffres déjà ouverts à l'écran. */
  chests: string[]
  /** Vie du boss déjà montrée, par semaine (lundi). */
  bosses: Record<ISODate, number>
  /** Nombre de chapitres déjà annoncés. */
  chapters: number
}

export interface AppData {
  schemaVersion: number
  profile: Profile
  settings: Settings
  workouts: WorkoutLog[]
  weights: WeightEntry[]
  handstand: HandstandLog[]
  stages: StageValidation[]
  /** Check-list quotidienne indexée par date. */
  checklist: Record<ISODate, DailyChecklist>
  calories: CalorieChange[]
  schedules: Record<ISODate, WeekSchedule>
  /** Semaines protégées par une bouclier (trêve) (lundis). */
  truces: ISODate[]
  /** Badges débloqués : id → date (on garde la date du premier déblocage). */
  badges: Record<string, ISODate>
  quotes: QuoteRotation
  /** Alertes ou conseils déjà fermés : id → date. */
  dismissed: Record<string, ISODate>
  lastOpenedAt: number
  active: ActiveWorkout | null
  /**
   * Dernier état du classement déjà montré à Tom (pour animer les variations
   * d'elo une seule fois). Ce n'est pas un fait : le perdre ne change rien
   * au classement, seulement aux animations. null = rien encore montré.
   */
  eloSeen: EloSeen | null
  game: GameChoices
  /** null = rien encore montré (on initialise sans rejouer l'historique). */
  gameSeen: GameSeen | null
}
