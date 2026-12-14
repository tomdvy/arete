/**
 * Citations et phrases de motivation.
 *
 * RÈGLE : seules des citations dont l'œuvre ET le passage sont connus
 * figurent ici. Les traductions sont des traductions fidèles adaptées
 * du grec et du latin (plusieurs traductions françaises existent ;
 * le sens est conservé, les mots peuvent légèrement différer).
 *
 * Volontairement EXCLUES car mal attribuées :
 * - « Nous sommes ce que nous faisons de manière répétée… » : attribuée à
 *   Aristote, c'est en réalité une paraphrase de Will Durant (1926).
 * - « Je sais que je ne sais rien » : formule absente telle quelle de Platon.
 * - La plupart des « citations de Socrate » qui circulent : Socrate n'a rien
 *   écrit, on ne garde que des passages précis de Platon ou de Xénophon.
 */

export type QuoteContext =
  | 'daily' // phrase du jour
  | 'workoutDone' // séance validée
  | 'missed' // séance ratée
  | 'absent' // pas ouvert l'app depuis 3 jours
  | 'weightUp' // prise de poids cette semaine
  | 'weightFlat' // stagnation
  | 'record' // record battu
  | 'deload' // semaine de décharge
  | 'busyWeek' // semaine chargée
  | 'handstand' // validation d'étape
  | 'rankUp' // nouveau rang
  | 'sunday' // bilan du dimanche
  | 'input' // petits textes dans les écrans de saisie

export interface Quote {
  id: string
  text: string
  /** null = phrase originale écrite pour Tom. */
  author: string | null
  /** Œuvre et passage. */
  source?: string
  contexts: QuoteContext[]
}

const q = (id: string, text: string, author: string, source: string, contexts: QuoteContext[]): Quote =>
  ({ id, text, author, source, contexts: ['daily', ...contexts] })
const o = (id: string, text: string, contexts: QuoteContext[]): Quote =>
  ({ id, text, author: null, contexts })

// ---------------------------------------------------------------------------
// Citations antiques
// ---------------------------------------------------------------------------

export const ANCIENT: Quote[] = [
  // Marc Aurèle — Pensées
  q('ma-5-20', 'Ce qui fait obstacle à l’action fait avancer l’action. Ce qui barre la route fait faire du chemin.', 'Marc Aurèle', 'Pensées, V, 20', ['missed', 'busyWeek']),
  q('ma-5-1', 'Au point du jour, quand tu as du mal à te lever, aie cette pensée : je me lève pour faire œuvre d’homme.', 'Marc Aurèle', 'Pensées, V, 1', ['absent']),
  q('ma-10-16', 'Ne discute plus de ce que doit être un homme de bien : sois-le.', 'Marc Aurèle', 'Pensées, X, 16', ['workoutDone']),
  q('ma-4-49', 'Sois semblable au promontoire contre lequel les vagues se brisent sans cesse : lui reste debout, et autour de lui s’apaise le bouillonnement des flots.', 'Marc Aurèle', 'Pensées, IV, 49', ['missed', 'busyWeek']),
  q('ma-6-19', 'Si une chose t’est difficile, ne crois pas qu’elle soit impossible à l’homme. Si elle est possible à l’homme, pense qu’elle est aussi à ta portée.', 'Marc Aurèle', 'Pensées, VI, 19', ['handstand']),
  q('ma-7-59', 'Creuse au-dedans de toi. Au-dedans est la source du bien, et elle peut toujours jaillir, si tu creuses toujours.', 'Marc Aurèle', 'Pensées, VII, 59', ['sunday']),
  q('ma-5-16', 'Telles sont tes pensées habituelles, tel sera ton esprit : car l’âme se teint de ses pensées.', 'Marc Aurèle', 'Pensées, V, 16', []),
  q('ma-8-36', 'Ne te laisse pas troubler par la représentation de ta vie entière. Devant chaque chose présente, demande-toi : qu’y a-t-il là d’insupportable ?', 'Marc Aurèle', 'Pensées, VIII, 36', ['busyWeek']),
  q('ma-2-5', 'Accomplis chaque action de ta vie comme si c’était la dernière.', 'Marc Aurèle', 'Pensées, II, 5', []),

  // Sénèque
  q('se-104', 'Ce n’est pas parce que les choses sont difficiles que nous n’osons pas ; c’est parce que nous n’osons pas qu’elles sont difficiles.', 'Sénèque', 'Lettres à Lucilius, 104, 26', ['handstand']),
  q('se-1', 'Pendant qu’on la remet à plus tard, la vie passe.', 'Sénèque', 'Lettres à Lucilius, 1, 2', ['absent']),
  q('se-71', 'Il n’est pas de vent favorable pour qui ne sait pas vers quel port il va.', 'Sénèque', 'Lettres à Lucilius, 71, 3', ['sunday']),
  q('se-13', 'Nous souffrons plus souvent en imagination que dans la réalité.', 'Sénèque', 'Lettres à Lucilius, 13, 4', ['missed']),
  q('se-2', 'Être partout, c’est n’être nulle part.', 'Sénèque', 'Lettres à Lucilius, 2, 2', []),
  q('se-76', 'Personne n’est devenu sage par hasard.', 'Sénèque', 'Lettres à Lucilius, 76, 6', ['workoutDone']),
  q('se-28', 'C’est d’âme qu’il faut changer, non de ciel.', 'Sénèque', 'Lettres à Lucilius, 28, 1', []),
  q('se-prov', 'Le feu éprouve l’or ; l’adversité, les hommes courageux.', 'Sénèque', 'De la providence, 5, 10', ['missed', 'weightFlat']),
  q('se-brev', 'Nous ne recevons pas une vie brève, c’est nous qui la rendons telle ; nous n’en manquons pas, nous la gaspillons.', 'Sénèque', 'De la brièveté de la vie, 1, 3', ['absent']),

  // Épictète
  q('ep-i-15', 'Rien de grand ne naît tout d’un coup, pas même la grappe de raisin ou la figue. Laisse d’abord fleurir, puis venir le fruit, puis mûrir.', 'Épictète', 'Entretiens, I, 15, 7', ['weightFlat', 'weightUp']),
  q('ep-ii-18', 'Toute habitude, toute faculté se conserve et grandit par les actes qui lui correspondent : celle de marcher, en marchant ; celle de courir, en courant.', 'Épictète', 'Entretiens, II, 18, 1', ['workoutDone', 'sunday']),
  q('ep-i-24', 'Ce sont les difficultés qui montrent ce que sont les hommes.', 'Épictète', 'Entretiens, I, 24, 1', ['busyWeek', 'missed']),
  q('ep-m-1', 'Parmi les choses, les unes dépendent de nous, les autres n’en dépendent pas.', 'Épictète', 'Manuel, 1', ['weightFlat']),
  q('ep-m-5', 'Ce qui trouble les hommes, ce ne sont pas les choses, mais les jugements qu’ils portent sur les choses.', 'Épictète', 'Manuel, 5', ['missed']),
  q('ep-m-29', 'Tu veux vaincre aux Jeux olympiques ? Alors plie-toi à la discipline, mange selon la règle, entraîne-toi à l’heure fixée, par la chaleur comme par le froid.', 'Épictète', 'Manuel, 29', ['workoutDone']),

  // Socrate (par Platon et Xénophon)
  q('so-apo', 'Une vie sans examen ne vaut pas la peine d’être vécue.', 'Socrate', 'Platon, Apologie de Socrate, 38a', ['sunday']),
  q('so-mem', 'C’est une honte de vieillir par négligence avant d’avoir vu quel homme tu pourrais devenir en portant ton corps au plus haut de sa beauté et de sa force.', 'Socrate', 'Xénophon, Mémorables, III, 12, 8', ['absent', 'workoutDone']),

  // Aristote
  q('ar-en-1', 'Une hirondelle ne fait pas le printemps, ni un seul jour : de même, ce n’est ni un seul jour ni un court moment qui font un homme heureux.', 'Aristote', 'Éthique à Nicomaque, I, 6 (1098a18)', ['sunday', 'weightFlat']),
  q('ar-en-2', 'C’est en pratiquant les actions justes que nous devenons justes, et en pratiquant les actions courageuses que nous devenons courageux.', 'Aristote', 'Éthique à Nicomaque, II, 1 (1103a34)', ['workoutDone']),

  // Poètes et présocratiques
  q('he-289', 'Devant l’excellence, les dieux immortels ont placé la sueur.', 'Hésiode', 'Les Travaux et les Jours, 289', ['workoutDone', 'record']),
  q('pi-p2', 'Deviens ce que tu es, quand tu l’auras appris.', 'Pindare', 'Pythiques, II, 72', ['rankUp', 'record']),
  q('hr-119', 'Le caractère de l’homme, c’est son destin.', 'Héraclite', 'Fragment B 119 (Diels-Kranz)', ['rankUp']),
  q('ju-10', 'Il faut prier pour avoir un esprit sain dans un corps sain.', 'Juvénal', 'Satires, X, 356', []),
]

// ---------------------------------------------------------------------------
// Phrases originales, écrites pour Tom
// ---------------------------------------------------------------------------

export const ORIGINAL: Quote[] = [
  // Phrase du jour
  o('o-d1', 'Tu n’as pas perdu dix kilos. Tu as gagné la preuve que tu peux tout reconstruire.', ['daily']),
  o('o-d2', 'La motivation te fait commencer. La régularité te fait arriver.', ['daily']),
  o('o-d3', 'Une séance moyenne faite vaut mieux qu’une séance parfaite rêvée.', ['daily', 'busyWeek']),
  o('o-d4', 'Chaque assiette finie, c’est une brique du temple.', ['daily', 'weightFlat']),
  o('o-d5', 'Le corps se reconstruit en silence. Fais ta part, il fera la sienne.', ['daily', 'weightFlat']),
  o('o-d6', 'Personne ne voit les séances du mardi soir. Tout le monde verra le résultat.', ['daily']),
  o('o-d7', 'Ne compte pas les jours. Fais que les jours comptent, trois fois par semaine.', ['daily']),
  o('o-d8', 'Tu ne repars pas de zéro. Tu repars de l’expérience.', ['daily', 'absent']),
  o('o-d9', 'La patience n’est pas attendre. C’est continuer pendant qu’on attend.', ['daily', 'weightFlat']),
  o('o-d10', 'Ton ancien niveau n’est pas un souvenir. C’est un rendez-vous.', ['daily']),
  o('o-d11', 'Discipline : faire ce qui est prévu, surtout quand l’envie n’est pas prévue.', ['daily']),
  o('o-d12', 'Trois séances par semaine. Pas une de plus pour te prouver quelque chose, pas une de moins pour te trouver une excuse.', ['daily']),
  o('o-d13', 'L’épreuve t’a pris du poids. Elle ne t’a pas pris la volonté.', ['daily']),
  o('o-d14', 'Mange comme si c’était ton entraînement. Parce que ça l’est.', ['daily', 'weightFlat']),
  o('o-d15', 'Dors. Les muscles se construisent la nuit, pas sur ton téléphone.', ['daily']),
  o('o-d16', 'Les colonnes du temple n’ont pas été posées en un jour. Les tiennes non plus.', ['daily']),
  o('o-d17', 'Être régulier, c’est battre la version de toi qui trouve toujours une bonne raison.', ['daily']),
  o('o-d18', 'Un kilo par mois, c’est lent. Douze kilos dans un an, c’est une autre vie.', ['daily', 'weightUp']),
  o('o-d19', 'Tu n’as pas besoin d’être motivé. Tu as besoin d’être là.', ['daily', 'absent']),
  o('o-d20', 'La barre ne sait pas si tu as eu une mauvaise journée. Elle sait juste si tu es venu.', ['daily']),

  // Séance validée
  o('o-w1', 'Séance gravée dans le marbre. Personne ne pourra te la reprendre.', ['workoutDone']),
  o('o-w2', 'Une pierre de plus au temple.', ['workoutDone']),
  o('o-w3', 'Ce soir, tu es plus fort que ce matin. Mange, dors, recommence.', ['workoutDone']),
  o('o-w4', 'Fait. C’est le plus beau mot de la langue française.', ['workoutDone']),
  o('o-w5', 'Tu avais une excuse à portée de main. Tu ne l’as pas prise.', ['workoutDone']),

  // Séance ratée
  o('o-m1', 'Une séance ratée ne casse pas une chaîne. Reprends-la au prochain créneau, c’est tout.', ['missed']),
  o('o-m2', 'Pas de culpabilité, juste un nouveau plan. La semaine a été réorganisée.', ['missed']),
  o('o-m3', 'Les héros aussi ont fait des détours. Ulysse a mis dix ans à rentrer, et il est rentré.', ['missed']),
  o('o-m4', 'Le programme s’adapte à ta vie. Toi, adapte-toi juste au prochain créneau.', ['missed']),

  // Absence de 3 jours
  o('o-a1', 'Content de te revoir. Le temple ne bouge pas : il t’attendait.', ['absent']),
  o('o-a2', 'Trois jours d’absence, ce n’est rien. Trois semaines, ce serait une habitude. Reviens aujourd’hui.', ['absent']),
  o('o-a3', 'Tu n’as rien perdu. Tu as juste une séance à faire.', ['absent']),

  // Prise de poids
  o('o-u1', 'La balance te répond enfin. Continue exactement comme ça.', ['weightUp']),
  o('o-u2', 'Chaque gramme pris est un gramme repris. Tu te reconstruis.', ['weightUp']),
  o('o-u3', 'Le surplus fonctionne. La patience aussi.', ['weightUp']),

  // Stagnation
  o('o-f1', 'La balance stagne, le travail continue. Ajuste l’assiette, pas l’effort.', ['weightFlat']),
  o('o-f2', 'Un plateau n’est pas un mur. C’est une marche plus large que les autres.', ['weightFlat']),

  // Record
  o('o-r1', 'Nouveau record. Le toi d’il y a un mois n’en revient pas.', ['record']),
  o('o-r2', 'Record battu. Grave-le, puis vise le suivant.', ['record']),
  o('o-r3', 'Tu reprends ce que la maladie t’avait pris. Kilo par kilo.', ['record']),

  // Décharge
  o('o-dl1', 'Semaine de décharge : se reposer fait partie du programme. Ce n’est pas de la paresse, c’est de la stratégie.', ['deload']),
  o('o-dl2', 'Le soldat aiguise son épée avant la bataille. Cette semaine, on aiguise.', ['deload']),
  o('o-dl3', 'Moins de séries, même rigueur. Tu reviendras plus fort la semaine prochaine.', ['deload']),

  // Semaine chargée
  o('o-b1', 'Semaine chargée : on garde l’essentiel. Quarante minutes, et la chaîne tient.', ['busyWeek']),
  o('o-b2', 'Partiels, projets, fatigue : la version courte compte autant que la longue.', ['busyWeek']),

  // Handstand
  o('o-h1', 'Le monde vient de se retourner. Toi, tu tiens debout.', ['handstand']),
  o('o-h2', 'Étape validée. L’équilibre, c’est mille petites corrections qui ne se voient pas.', ['handstand']),

  // Nouveau rang
  o('o-k1', 'Ton nom monte d’un rang dans le temple. Il a été gagné, pas donné.', ['rankUp']),
  o('o-k2', 'Nouveau rang. Les dieux regardent ceux qui reviennent chaque semaine.', ['rankUp']),

  // Bilan du dimanche
  o('o-s1', 'Une semaine de plus derrière toi. Regarde ce que tu as construit, puis prépare la suivante.', ['sunday']),
  o('o-s2', 'Dimanche soir : le temps de faire le point, pas de te juger.', ['sunday']),

  // Écrans de saisie
  o('o-i1', 'Un chiffre, pas un jugement.', ['input']),
  o('o-i2', 'Note-le. Ce qui se mesure progresse.', ['input']),
  o('o-i3', 'Dix secondes pour noter, une vie pour en profiter.', ['input']),
  o('o-i4', 'Bats la dernière fois. Juste la dernière fois.', ['input']),
  o('o-i5', 'Une répétition de plus, c’est déjà un record.', ['input']),
  o('o-i6', 'Respire. Le repos fait partie de la série.', ['input']),
]

export const ALL_QUOTES: Quote[] = [...ANCIENT, ...ORIGINAL]

export const QUOTES_BY_ID: Record<string, Quote> = Object.fromEntries(ALL_QUOTES.map((x) => [x.id, x]))
