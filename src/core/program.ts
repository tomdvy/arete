/**
 * Programme de Tom : 2 séances full body (A / B) en alternance,
 * cou en fin de séance, cycle de progression de 12 semaines.
 *
 * Valeurs par défaut prudentes : reprise après une perte de 10 kg due à
 * une maladie → on remonte le volume progressivement, sans aller à l'échec
 * avant la semaine 6.
 */
import type { Exercise, ExerciseRole, SessionType, WeekPlan } from './types'

// ---------------------------------------------------------------------------
// Exercices
// ---------------------------------------------------------------------------

export const EXERCISES: Record<string, Exercise> = {
  // ----- Séance A -----
  squat: {
    id: 'squat', name: 'Squat', role: 'main', reps: [6, 8], restSec: 180, incrementKg: 2.5,
    cue: 'Gainage, genoux dans l’axe des pieds, descente contrôlée.',
    alternatives: ['Hack squat', 'Squat à la Smith', 'Goblet squat'],
  },
  inclineDb: {
    id: 'inclineDb', name: 'Développé incliné haltères', role: 'main', reps: [8, 10], restSec: 150,
    incrementKg: 2, perHand: true,
    cue: 'Banc à 30°, omoplates serrées, coudes à 45°.',
    alternatives: ['Développé incliné à la Smith', 'Développé incliné barre', 'Presse inclinée machine'],
  },
  latPulldown: {
    id: 'latPulldown', name: 'Tirage vertical', role: 'main', reps: [8, 12], restSec: 120, incrementKg: 2.5,
    cue: 'Poitrine haute, tirer avec les coudes vers les hanches.',
    alternatives: ['Tractions', 'Tirage prise neutre', 'Tirage unilatéral à la poulie'],
  },
  rdl: {
    id: 'rdl', name: 'Soulevé de terre roumain', role: 'main', reps: [8, 10], restSec: 150, incrementKg: 2.5,
    cue: 'Dos neutre, hanches vers l’arrière, barre collée aux cuisses.',
    alternatives: ['Roumain aux haltères', 'Good morning', 'Hip hinge à la poulie'],
  },
  overheadExt: {
    id: 'overheadExt', name: 'Extension triceps au-dessus de la tête (poulie)', role: 'accessory',
    reps: [10, 15], restSec: 90, incrementKg: 2.5,
    cue: 'Coudes fixes, étirement complet derrière la tête.',
    alternatives: ['Extension haltère à deux mains', 'Barre au front', 'Extension à la corde'],
  },
  inclineCurl: {
    id: 'inclineCurl', name: 'Curl incliné haltères', role: 'accessory', reps: [10, 15], restSec: 90,
    incrementKg: 1, perHand: true,
    cue: 'Bras pendants derrière le buste, pas d’élan.',
    alternatives: ['Curl au pupitre', 'Curl à la poulie basse', 'Curl marteau'],
  },
  standingCalf: {
    id: 'standingCalf', name: 'Mollets debout', role: 'accessory', reps: [10, 15], restSec: 60, incrementKg: 5,
    cue: 'Pause 1 s en bas, montée complète.',
    alternatives: ['Mollets à la presse', 'Mollets à la Smith', 'Mollets unilatéraux haltère'],
  },
  neckFlexion: {
    id: 'neckFlexion', name: 'Flexion du cou', role: 'neck', reps: [15, 20], restSec: 60, incrementKg: 1.25,
    cue: 'Allongé sur le dos, disque sur le front, mouvement lent.',
    alternatives: ['Flexion du cou avec élastique', 'Flexion du cou à la poulie'],
  },
  shrugs: {
    id: 'shrugs', name: 'Shrugs', role: 'neck', reps: [10, 15], restSec: 60, incrementKg: 2, perHand: true,
    cue: 'Monter les épaules vers les oreilles, pause en haut.',
    alternatives: ['Shrugs barre', 'Shrugs à la Smith', 'Shrugs à la machine'],
  },

  // ----- Séance B -----
  legPress: {
    id: 'legPress', name: 'Presse à cuisses', role: 'main', reps: [8, 12], restSec: 150, incrementKg: 5,
    cue: 'Bas du dos collé au dossier, amplitude maximale contrôlée.',
    alternatives: ['Hack squat', 'Fentes bulgares', 'Squat à la Smith'],
  },
  bench: {
    id: 'bench', name: 'Développé couché', role: 'main', reps: [6, 8], restSec: 180, incrementKg: 2.5,
    cue: 'Pieds ancrés, léger arc, barre sur le bas des pectoraux.',
    alternatives: ['Développé couché haltères', 'Développé à la Smith', 'Presse pectorale machine'],
  },
  chestRow: {
    id: 'chestRow', name: 'Rowing poitrine appuyée', role: 'main', reps: [8, 12], restSec: 120, incrementKg: 2.5,
    cue: 'Poitrine collée au support, serrer les omoplates en fin de mouvement.',
    alternatives: ['Rowing machine', 'Rowing haltère un bras', 'Rowing poulie basse'],
  },
  seatedLegCurl: {
    id: 'seatedLegCurl', name: 'Leg curl assis', role: 'main', reps: [10, 12], restSec: 90, incrementKg: 2.5,
    cue: 'Buste légèrement penché en avant, descente lente.',
    alternatives: ['Leg curl allongé', 'Nordic curl assisté'],
  },
  lateralRaise: {
    id: 'lateralRaise', name: 'Élévations latérales', role: 'accessory', reps: [12, 20], restSec: 60,
    incrementKg: 1, perHand: true,
    cue: 'Monter avec les coudes, pas plus haut que les épaules.',
    alternatives: ['Élévations à la poulie', 'Machine élévations latérales'],
  },
  dips: {
    id: 'dips', name: 'Dips', role: 'accessory', reps: [8, 12], restSec: 120, incrementKg: 2.5, bodyweight: true,
    cue: 'Buste légèrement penché, descendre jusqu’à 90° aux coudes.',
    alternatives: ['Dips assistés', 'Développé couché prise serrée', 'Dips machine'],
  },
  seatedCalf: {
    id: 'seatedCalf', name: 'Mollets assis', role: 'accessory', reps: [12, 20], restSec: 60, incrementKg: 5,
    cue: 'Pause en étirement, contraction complète en haut.',
    alternatives: ['Mollets à la presse', 'Mollets assis haltères sur les genoux'],
  },
  neckExtension: {
    id: 'neckExtension', name: 'Extension du cou', role: 'neck', reps: [15, 20], restSec: 60, incrementKg: 1.25,
    cue: 'Allongé sur le ventre, disque derrière la tête, amplitude douce.',
    alternatives: ['Extension du cou avec élastique', 'Extension du cou au harnais'],
  },
  neckLateral: {
    id: 'neckLateral', name: 'Flexion latérale du cou', role: 'neck', reps: [15, 20], restSec: 45,
    incrementKg: 1.25, perSide: true,
    cue: 'Allongé sur le côté, mouvement lent, chaque côté.',
    alternatives: ['Flexion latérale avec élastique', 'Résistance manuelle'],
  },
}

/** Ordre des exercices de chaque séance. */
export const SESSIONS: Record<SessionType, string[]> = {
  A: ['squat', 'inclineDb', 'latPulldown', 'rdl', 'overheadExt', 'inclineCurl', 'standingCalf', 'neckFlexion', 'shrugs'],
  B: ['legPress', 'bench', 'chestRow', 'seatedLegCurl', 'lateralRaise', 'dips', 'seatedCalf', 'neckExtension', 'neckLateral'],
}

export const SESSION_NAMES: Record<SessionType, string> = {
  A: 'Séance A',
  B: 'Séance B',
}

// ---------------------------------------------------------------------------
// Progression sur 12 semaines
// ---------------------------------------------------------------------------

const w = (
  week: number, phase: string, main: number, accessory: number, neck: number,
  rir: string, note: string, deload = false,
): WeekPlan => ({ week, phase, sets: { main, accessory, neck }, rir, deload, note })

export const CYCLE_WEEKS = 12

export const CYCLE: WeekPlan[] = [
  w(1, 'Fondation', 3, 2, 2, '3', 'Reprise : trouve tes charges de travail, technique parfaite.'),
  w(2, 'Fondation', 3, 2, 2, '2–3', 'Même volume, un peu plus près de l’effort réel.'),
  w(3, 'Fondation', 3, 3, 2, '2', 'Une série de plus sur les isolations.'),
  w(4, 'Construction', 4, 3, 2, '2', 'Quatrième série sur les gros mouvements.'),
  w(5, 'Construction', 4, 3, 3, '1–2', 'Pousse les répétitions, garde la technique.'),
  w(6, 'Construction', 4, 3, 3, '1', 'Semaine exigeante : dors et mange en conséquence.'),
  w(7, 'Intensification', 4, 3, 3, '0–1', 'Semaine la plus dure avant la décharge : séries très proches de l’échec.'),
  w(8, 'Décharge', 2, 2, 1, '4', 'Décharge : moitié du volume, mêmes charges, aucune série dure.', true),
  w(9, 'Réalisation', 3, 3, 2, '2', 'Reprise après décharge : tu devrais te sentir plus fort.'),
  w(10, 'Réalisation', 4, 3, 3, '1–2', 'Chasse aux records sur les gros mouvements.'),
  w(11, 'Réalisation', 4, 3, 3, '0–1', 'Dernière semaine dure du cycle : donne tout, proprement.'),
  w(12, 'Décharge', 2, 2, 1, '4', 'Décharge et bilan du cycle. Le suivant repart plus lourd.', true),
]

/** Plan de la semaine n (1 à 12). */
export function weekPlan(week: number): WeekPlan {
  return CYCLE[Math.min(Math.max(week, 1), CYCLE_WEEKS) - 1]
}

// ---------------------------------------------------------------------------
// Composition d'une séance
// ---------------------------------------------------------------------------

export interface PlannedExercise {
  exercise: Exercise
  sets: number
}

/**
 * Liste des exercices et du nombre de séries pour une séance donnée.
 * En mode « semaine chargée » : uniquement les exercices principaux,
 * 3 séries maximum → environ 40 minutes.
 */
export function buildSession(type: SessionType, week: number, busy: boolean): PlannedExercise[] {
  const plan = weekPlan(week)
  return SESSIONS[type]
    .map((id) => EXERCISES[id])
    .filter((ex) => !busy || ex.role === 'main')
    .map((exercise) => ({
      exercise,
      sets: busy ? Math.min(plan.sets[exercise.role], 3) : plan.sets[exercise.role],
    }))
}

/**
 * Repos réel entre deux séries. En semaine chargée, on raccourcit de 20 %
 * pour tenir dans ~40 minutes sans sacrifier les séries principales.
 */
export function restFor(exercise: Exercise, busy: boolean): number {
  return busy ? Math.round((exercise.restSec * 0.8) / 15) * 15 : exercise.restSec
}

/** Durée estimée d'une séance en minutes (séries ~45 s + repos + échauffement). */
export function estimateMinutes(type: SessionType, week: number, busy: boolean): number {
  // Par exercice : séries de ~45 s (×2 si chaque côté), repos ENTRE les séries, 1 min de transition.
  const seconds = buildSession(type, week, busy).reduce(
    (sum, { exercise, sets }) =>
      sum + sets * 45 * (exercise.perSide ? 2 : 1) + (sets - 1) * restFor(exercise, busy) + 60,
    0,
  )
  const warmup = busy ? 7 : 10
  return Math.round((seconds / 60 + warmup) / 5) * 5
}

export const ROLE_LABEL: Record<ExerciseRole, string> = {
  main: 'Principal',
  accessory: 'Isolation',
  neck: 'Cou',
}
