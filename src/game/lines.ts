/**
 * Répliques de l'avatar (phrases originales, jamais attribuées à quelqu'un).
 */
import type { Mood } from './look'

export const LINES: Record<Mood | 'matchDay' | 'done', string[]> = {
  fier: [
    'Encore une semaine comme ça.',
    'Ça commence à se voir, non ?',
    'La tour n’a qu’à bien se tenir.',
    'Trois matchs. Pas un de moins.',
    'Regarde ces épaules. On revient de loin.',
  ],
  calme: [
    'On y va quand tu veux.',
    'Chaque série compte.',
    'Mange, dors, soulève. Dans cet ordre.',
    'Le fer attend. Il est patient.',
    'Un kilo à la fois.',
  ],
  las: [
    'Une semaine ratée, pas une saison.',
    'On repart. Ça ne me fait pas peur.',
    'Un match, juste un. On verra après.',
    'Je suis encore là. Toi aussi.',
  ],
  matchDay: [
    'C’est jour de match.',
    'Ce soir, on monte d’un étage.',
    'Échauffe-toi, j’arrive.',
  ],
  done: [
    'Bien joué aujourd’hui. Récupère.',
    'Mange bien ce soir. C’est là qu’on grandit.',
    'Le boss a senti passer celui-là.',
  ],
}
