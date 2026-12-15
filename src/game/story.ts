/**
 * Le récit : huit chapitres, un par rang (Fer → Arétè). Un combattant
 * revenu de la maladie monte une tour gothique où chaque étage garde une
 * ombre de lui-même. Textes originaux ; les cases réutilisent ton avatar.
 *
 * Un chapitre débloqué le reste : on compte le plus haut rang atteint, une
 * rétrogradation ne reprend rien.
 */
import type { EloState } from '../core/elo'
import { TIERS } from '../core/xp'
import type { PoseName } from './rig'

export type Framing = 'full' | 'buste' | 'visage'
export type Prop = 'lit' | 'porte' | 'trone' | 'escalier'

export interface Panel {
  bg: string
  /** Cadrage de l'avatar (absent : pas d'avatar dans la case). */
  frame?: Framing
  pose?: PoseName
  /** Position horizontale de l'avatar (0 = gauche, 1 = droite). */
  x?: number
  /** L'ombre de lui-même, en face. */
  shade?: { pose: PoseName; x: number; crown?: boolean; frame?: Framing }
  prop?: Prop
  text: string
  sfx?: string
}

export interface Chapter {
  rank: number
  title: string
  panels: Panel[]
}

export const CHAPTERS: Chapter[] = [
  {
    rank: 0,
    title: 'Le Revenant',
    panels: [
      { bg: 'nuit', prop: 'lit', frame: 'visage', pose: 'tired', x: 0.7, text: 'Six semaines de draps blancs. Le corps a fondu, pas l’envie.' },
      { bg: 'pluie', prop: 'porte', frame: 'full', pose: 'stand', x: 0.22, text: 'Au bout de la rue, une tour. La porte n’est pas fermée.' },
      { bg: 'nuit', frame: 'buste', pose: 'guard', x: 0.5, text: 'Premier étage. La barre est froide. On commence là où on est.' },
    ],
  },
  {
    rank: 1,
    title: 'Le Rythme',
    panels: [
      { bg: 'ruelle', frame: 'full', pose: 'stand', x: 0.62, text: 'Lundi, mercredi, vendredi. La rue apprend ses pas.' },
      { bg: 'nuit', frame: 'buste', pose: 'crack', x: 0.45, sfx: 'CRAC', text: 'Le corps proteste. Un peu moins qu’avant.' },
      { bg: 'pluie', prop: 'escalier', frame: 'full', pose: 'guard', x: 0.25, shade: { pose: 'guard', x: 0.78 }, text: 'Dans l’escalier, quelqu’un l’attend : son ombre, en plus lourde.' },
    ],
  },
  {
    rank: 2,
    title: 'L’Ombre',
    panels: [
      { bg: 'cathedrale', frame: 'full', pose: 'guard', x: 0.27, shade: { pose: 'roar', x: 0.74 }, text: 'Elle a sa taille d’avant. Elle a ses doutes.' },
      { bg: 'nuit', shade: { pose: 'stand', x: 0.5, frame: 'visage' }, text: '« Tu vas encore t’arrêter. » Elle parle avec sa voix.' },
      { bg: 'lune', frame: 'buste', pose: 'flex', x: 0.5, sfx: 'DOOM', text: 'Il ne répond pas. Il finit sa série.' },
    ],
  },
  {
    rank: 3,
    title: 'La Faim',
    panels: [
      { bg: 'ruelle', frame: 'buste', pose: 'salute', x: 0.4, text: 'Trois mille calories par jour. Manger devient un entraînement.' },
      { bg: 'lune', frame: 'full', pose: 'flex', x: 0.6, text: 'La balance bouge enfin. De quelques grammes, puis de quelques kilos.' },
    ],
  },
  {
    rank: 4,
    title: 'Le Sanctuaire',
    panels: [
      { bg: 'cathedrale', frame: 'full', pose: 'tired', x: 0.5, text: 'Huitième étage. Une salle vide, une lumière rouge. Ici, personne ne se bat.' },
      { bg: 'cathedrale', frame: 'visage', pose: 'stand', x: 0.5, text: 'Se reposer aussi, c’est monter.' },
      { bg: 'nuit', prop: 'escalier', frame: 'full', pose: 'guard', x: 0.35, text: 'Il redescend d’une marche pour en remonter deux.' },
    ],
  },
  {
    rank: 5,
    title: 'La Pression',
    panels: [
      { bg: 'brasier', frame: 'buste', pose: 'guard', x: 0.28, shade: { pose: 'roar', x: 0.75 }, sfx: 'CRACK', text: 'En haut, les ombres sont plus grosses. Lui aussi.' },
      { bg: 'pluie', frame: 'buste', pose: 'crack', x: 0.5, text: 'Partiels, fatigue, semaines pleines. Le bouclier tient, la série aussi.' },
      { bg: 'lune', frame: 'full', pose: 'roar', x: 0.5, text: 'Il ne compte plus les étages. Il compte les matchs.' },
    ],
  },
  {
    rank: 6,
    title: 'Le Trône',
    panels: [
      { bg: 'brasier', prop: 'trone', shade: { pose: 'stand', x: 0.5, crown: true }, text: 'Au sommet, un trône. Celui qui l’occupe a son visage.' },
      { bg: 'brasier', shade: { pose: 'stand', x: 0.5, crown: true, frame: 'visage' }, text: '« Tu n’as jamais eu besoin de moi. »' },
      { bg: 'brasier', prop: 'trone', frame: 'full', pose: 'victory', x: 0.24, sfx: 'SLASH', text: 'Le trône est vide. Il ne s’y assoit pas.' },
    ],
  },
  {
    rank: 7,
    title: 'Arétè',
    panels: [
      { bg: 'lune', frame: 'full', pose: 'salute', x: 0.5, text: 'Arétè : faire bien ce qu’on fait. Pas une fois. Chaque jour.' },
      { bg: 'nuit', frame: 'buste', pose: 'flex', x: 0.5, text: 'La tour reste là. Demain, premier étage, la barre sera froide.' },
      { bg: 'pluie', prop: 'porte', frame: 'full', pose: 'stand', x: 0.7, text: 'Il sort par la grande porte. Il reviendra lundi.' },
    ],
  },
]

/** Plus haut rang jamais atteint (0 = Fer). */
export function peakRank(elo: Pick<EloState, 'steps' | 'tier'>): number {
  let peak = elo.tier.rankIndex
  for (const s of elo.steps) peak = Math.max(peak, TIERS[s.after.tierIndex]?.rankIndex ?? 0)
  return peak
}

/** Nombre de chapitres débloqués (le premier l'est toujours). */
export const chaptersUnlocked = (elo: Pick<EloState, 'steps' | 'tier'>) => Math.min(CHAPTERS.length, peakRank(elo) + 1)
