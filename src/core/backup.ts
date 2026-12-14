/**
 * Export / import JSON : pour ne jamais rien perdre (changement de téléphone,
 * navigateur vidé…). L'import vérifie la structure et complète les champs
 * manquants avec les valeurs par défaut, pour accepter aussi les sauvegardes
 * d'anciennes versions de l'app.
 */
import { createDefaultData, SCHEMA_VERSION } from './defaults'
import type { AppData } from './types'

export const BACKUP_APP_ID = 'arete'

export interface BackupFile {
  app: typeof BACKUP_APP_ID
  schemaVersion: number
  exportedAt: string
  data: AppData
}

export function exportBackup(data: AppData, now: Date = new Date()): string {
  const file: BackupFile = {
    app: BACKUP_APP_ID,
    schemaVersion: SCHEMA_VERSION,
    exportedAt: now.toISOString(),
    // La séance en cours n'est pas exportée : elle n'est pas terminée.
    data: { ...data, active: null },
  }
  return JSON.stringify(file, null, 2)
}

/** Nom de fichier : arete-sauvegarde-2026-12-14.json */
export function backupFileName(now: Date = new Date()): string {
  return `arete-sauvegarde-${now.toISOString().slice(0, 10)}.json`
}

export class ImportError extends Error {}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const isDate = (v: unknown) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)
const isNum = (v: unknown) => typeof v === 'number' && Number.isFinite(v)

/** Lit un fichier de sauvegarde et renvoie des données sûres, ou lève une ImportError explicite. */
export function parseBackup(text: string): AppData {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    throw new ImportError('Ce fichier n’est pas un JSON valide.')
  }
  if (!isObj(raw) || raw.app !== BACKUP_APP_ID || !isObj(raw.data)) {
    throw new ImportError('Ce fichier n’est pas une sauvegarde Arétè.')
  }
  if (isNum(raw.schemaVersion) && (raw.schemaVersion as number) > SCHEMA_VERSION) {
    throw new ImportError('Cette sauvegarde vient d’une version plus récente de l’app. Mets l’app à jour.')
  }
  return migrate(raw.data)
}

/**
 * Complète et nettoie des données éventuellement anciennes ou partielles.
 * `keepActive` : conserver la séance en cours (rechargement de l'app),
 * mais pas lors d'un import.
 */
export function migrate(input: Record<string, unknown>, keepActive = false): AppData {
  const base = createDefaultData()
  const arr = <T>(v: unknown, ok: (x: unknown) => boolean): T[] => (Array.isArray(v) ? (v.filter(ok) as T[]) : [])
  const rec = <T>(v: unknown): Record<string, T> => (isObj(v) ? (v as Record<string, T>) : {})

  const data: AppData = {
    ...base,
    profile: { ...base.profile, ...rec(input.profile) },
    settings: cleanSettings({ ...base.settings, ...rec(input.settings) }),
    workouts: arr(input.workouts, (w) => isObj(w) && isDate(w.date) && (w.type === 'A' || w.type === 'B') && Array.isArray(w.exercises)),
    weights: arr(input.weights, (w) => isObj(w) && isDate(w.date) && isNum(w.kg) && (w.kg as number) > 20 && (w.kg as number) < 250),
    handstand: arr(input.handstand, (h) => isObj(h) && isDate(h.date) && isNum(h.stage) && Array.isArray(h.holds)),
    stages: arr(input.stages, (s) => isObj(s) && isNum(s.stage) && isDate(s.date)),
    checklist: rec(input.checklist),
    calories: arr(input.calories, (c) => isObj(c) && isDate(c.date) && isNum(c.kcal)),
    schedules: rec(input.schedules),
    truces: arr(input.truces, isDate),
    badges: rec(input.badges),
    quotes: { ...base.quotes, ...rec(input.quotes) },
    dismissed: rec(input.dismissed),
    lastOpenedAt: isNum(input.lastOpenedAt) ? (input.lastOpenedAt as number) : 0,
    active: keepActive && isObj(input.active) && Array.isArray(input.active.exercises) ? (input.active as unknown as AppData['active']) : null,
    eloSeen: isObj(input.eloSeen) && isNum(input.eloSeen.elo) && isObj(input.eloSeen.keys) ? (input.eloSeen as unknown as AppData['eloSeen']) : null,
    game: cleanGame(input.game, base.game),
    gameSeen: isObj(input.gameSeen) && Array.isArray(input.gameSeen.chests) && isObj(input.gameSeen.bosses)
      ? {
          chests: (input.gameSeen.chests as unknown[]).filter((x): x is string => typeof x === 'string'),
          bosses: input.gameSeen.bosses as Record<string, number>,
          chapters: isNum(input.gameSeen.chapters) ? (input.gameSeen.chapters as number) : 0,
        }
      : null,
    schemaVersion: SCHEMA_VERSION,
  }
  // Une pesée par jour au maximum (on garde la dernière), triées par date.
  const byDate = new Map(data.weights.map((w) => [w.date, w]))
  data.weights = [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date))
  data.workouts.sort((a, b) => a.finishedAt - b.finishedAt)
  return data
}

/** Choix du jeu : on ne garde que des chaînes. */
function cleanGame(v: unknown, base: AppData['game']): AppData['game'] {
  if (!isObj(v)) return base
  const equipped: Record<string, string> = {}
  if (isObj(v.equipped)) for (const [k, x] of Object.entries(v.equipped)) if (typeof x === 'string') equipped[k] = x
  return {
    equipped,
    title: typeof v.title === 'string' ? v.title : null,
    background: typeof v.background === 'string' ? v.background : base.background,
  }
}

/** Réglages : on retire les anciens champs (qualité 3D, visite) et on valide le mode d'animation. */
function cleanSettings(s: Record<string, unknown>): AppData['settings'] {
  const { quality: _q, introSeen: _i, ...rest } = s
  void _q
  void _i
  const motion = rest.motion === 'full' || rest.motion === 'reduced' ? rest.motion : 'auto'
  return { ...(rest as unknown as AppData['settings']), motion }
}
