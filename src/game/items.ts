/**
 * Catalogue des objets à gagner dans les coffres (et sur les boss).
 * Tout est purement visuel : aucun objet ne change le classement.
 * Noms et textes originaux.
 */

export type Rarity = 'commun' | 'rare' | 'epique' | 'legendaire'
export const RARITIES: Rarity[] = ['commun', 'rare', 'epique', 'legendaire']
export const RARITY_RANK: Record<Rarity, number> = { commun: 0, rare: 1, epique: 2, legendaire: 3 }

export type GearSlot = 'tete' | 'cou' | 'torse' | 'mains' | 'dos' | 'peau'
export const GEAR_SLOTS: GearSlot[] = ['tete', 'cou', 'torse', 'mains', 'dos', 'peau']
export const SLOT_LABEL: Record<GearSlot, string> = { tete: 'Tête', cou: 'Cou', torse: 'Torse', mains: 'Mains', dos: 'Dos', peau: 'Marque' }

export type ItemKind = 'gear' | 'title' | 'background' | 'emote' | 'page'
export const KIND_LABEL: Record<ItemKind, string> = { gear: 'Équipement', title: 'Titre', background: 'Fond', emote: 'Geste', page: 'Page perdue' }

export interface Item {
  id: string
  kind: ItemKind
  name: string
  rarity: Rarity
  slot?: GearSlot
  /** Geste : pose jouée par l'avatar. */
  pose?: 'flex' | 'salute' | 'crack' | 'roar' | 'victory'
  /** Description courte ou texte de la page. */
  text: string
  /** Obtenu autrement que dans un coffre (boss, départ). */
  source?: 'start' | 'boss'
}

const g = (id: string, slot: GearSlot, rarity: Rarity, name: string, text: string): Item => ({ id, kind: 'gear', slot, rarity, name, text })
const t = (id: string, rarity: Rarity, name: string, text: string, source?: Item['source']): Item => ({ id, kind: 'title', rarity, name, text, ...(source ? { source } : {}) })

export const ITEMS: Item[] = [
  // Équipement
  g('bandeau-rouge', 'tete', 'commun', 'Bandeau de sang', 'Noué serré. Le front reste au sec, la tête reste froide.'),
  g('bandeau-noir', 'tete', 'commun', 'Bandeau d’encre', 'Pour les soirs où rien ne doit distraire.'),
  g('bandeau-blanc', 'tete', 'rare', 'Bandeau du revenant', 'Blanc comme la chambre d’hôpital qu’on a quittée.'),
  g('masque', 'tete', 'epique', 'Masque de fer', 'Ce qu’on pense pendant la dernière série ne regarde personne.'),
  g('couronne', 'tete', 'legendaire', 'Couronne d’épines', 'Elle ne se pose que sur une tête qui a tenu.'),
  g('chaine-cou', 'cou', 'commun', 'Chaîne simple', 'Un maillon par semaine tenue.'),
  g('echarpe', 'cou', 'rare', 'Écharpe déchirée', 'Elle claque au vent du dernier étage.'),
  g('collier', 'cou', 'epique', 'Collier d’épines', 'Un cou qui a travaillé peut le porter.'),
  g('bandages', 'torse', 'commun', 'Bandages', 'Les vieilles blessures, bien serrées.'),
  g('harnais', 'torse', 'rare', 'Harnais de cuir', 'Deux sangles, un anneau, aucune raison de reculer.'),
  g('chaines-x', 'torse', 'epique', 'Chaînes croisées', 'Arrachées à la porte du troisième étage.'),
  g('bandes', 'mains', 'commun', 'Bandes de poing', 'Blanches au début. Plus pour longtemps.'),
  g('bandes-rouges', 'mains', 'rare', 'Bandes rouges', 'Teintes à force de barres froides.'),
  g('brassards', 'mains', 'rare', 'Brassards de fer', 'Forgés pour des avant-bras qui ont pris du volume.'),
  g('gantelets', 'mains', 'epique', 'Gantelets cloutés', 'Le fer frappe, la main ne sent rien.'),
  g('cape-dechiree', 'dos', 'rare', 'Cape déchirée', 'Chaque accroc est un étage gravi.'),
  g('manteau', 'dos', 'epique', 'Manteau de la tour', 'Lourd, long, noir. Il traîne derrière toi dans l’escalier.'),
  g('ailes', 'dos', 'legendaire', 'Ailes d’encre', 'Personne ne sait d’où elles viennent. Elles gouttent.'),
  g('cicatrice-joue', 'peau', 'commun', 'Cicatrice de joue', 'Un souvenir. On ne dit pas de quoi.'),
  g('balafre', 'peau', 'rare', 'Balafre', 'En travers du torse. Elle prouve qu’on s’est relevé.'),
  g('ronces', 'peau', 'epique', 'Tatouage de ronces', 'Elles poussent le long du bras à chaque saison.'),
  g('flammes', 'peau', 'epique', 'Tatouage de flammes', 'L’avant-bras qui brûle encore après la dernière série.'),
  g('sceau', 'peau', 'legendaire', 'Sceau d’Arétè', 'Une marque qui luit au milieu du torse. Elle ne s’efface pas.'),

  // Titres
  t('revenant', 'commun', 'Le Revenant', 'Revenu de loin, et revenu quand même.'),
  t('tetu', 'commun', 'Le Têtu', 'Il ne lâche pas une série.'),
  t('silencieux', 'commun', 'Le Silencieux', 'Pas un mot entre les séries.'),
  t('mange-tout', 'commun', 'Mange-tout', 'Trois mille calories, pas une de moins.'),
  t('cou-taureau', 'rare', 'Cou de taureau', 'Le cou, travaillé match après match.'),
  t('main-fer', 'rare', 'Main de fer', 'La barre ne glisse jamais.'),
  t('rempart', 'rare', 'Le Rempart', 'Rien ne le fait reculer d’un étage.'),
  t('nuit-blanche', 'rare', 'Fils de la nuit', 'Les matchs du soir sont les siens.'),
  t('ombre-grandit', 'epique', 'L’Ombre qui grandit', 'Chaque semaine, la silhouette est plus large.'),
  t('forgeron', 'epique', 'Forgeron de soi', 'Ni marteau ni enclume : seulement des séries.'),
  t('coeur-encre', 'epique', 'Cœur d’encre', 'Le sang est noir, la volonté est rouge.'),
  t('toujours', 'legendaire', 'Celui qui revient toujours', 'Tomber, revenir. Tomber, revenir.'),
  t('indomptable', 'legendaire', 'L’Indomptable', 'Aucune tour ne l’a gardé enfermé.'),
  // Titres de boss (gagnés en les battant, jamais dans un coffre)
  t('titre-balance', 'rare', 'Celui qui se pèse', 'L’Ombre de la balance n’a plus rien à cacher.', 'boss'),
  t('titre-banc', 'rare', 'Briseur de garde', 'Le Gardien du banc a laissé passer.', 'boss'),
  t('titre-cuisses', 'rare', 'Jambes de fonte', 'La Bête aux cuisses de fer a plié la première.', 'boss'),
  t('titre-dos', 'rare', 'Dos de muraille', 'Le Spectre du dos ne se tient plus derrière toi.', 'boss'),
  t('titre-cou', 'rare', 'Nuque de pierre', 'Le Colosse a baissé la tête.', 'boss'),
  t('titre-sentinelle', 'rare', 'Le Renversé', 'Tu as vu le monde à l’envers, et tu as tenu.', 'boss'),
  t('titre-bras', 'rare', 'Bras de chaîne', 'Le Bourreau a rangé ses chaînes.', 'boss'),
  t('titre-faim', 'epique', 'Celui qui a faim', 'La Faim noire est rassasiée.', 'boss'),
  t('titre-veilleur', 'epique', 'Gardien du sommeil', 'Le Veilleur s’est endormi.', 'boss'),
  t('titre-juge', 'epique', 'Maître du rythme', 'Le Juge a perdu la mesure.', 'boss'),
  t('titre-seigneur', 'legendaire', 'Seigneur de la Tour', 'Douze étages, un trône. Le tien.', 'boss'),

  // Fonds de l'accueil
  { id: 'nuit', kind: 'background', rarity: 'commun', name: 'Nuit d’encre', text: 'Le noir de départ.', source: 'start' },
  { id: 'pluie', kind: 'background', rarity: 'commun', name: 'Pluie d’encre', text: 'Elle tombe en traits droits.' },
  { id: 'ruelle', kind: 'background', rarity: 'rare', name: 'Ruelle', text: 'Le chemin de la salle, la nuit.' },
  { id: 'lune', kind: 'background', rarity: 'rare', name: 'Lune rouge', text: 'Grosse, basse, couleur de sang.' },
  { id: 'cathedrale', kind: 'background', rarity: 'epique', name: 'Cathédrale', text: 'Des vitraux rouges sur toute la hauteur.' },
  { id: 'brasier', kind: 'background', rarity: 'legendaire', name: 'Ciel en flammes', text: 'Le haut de la tour, quand il brûle.' },

  // Gestes (clic sur l'avatar)
  { id: 'flex', kind: 'emote', rarity: 'commun', name: 'Double biceps', pose: 'flex', text: 'Le classique.', source: 'start' },
  { id: 'salut', kind: 'emote', rarity: 'commun', name: 'Salut', pose: 'salute', text: 'Deux doigts au front.' },
  { id: 'nuque', kind: 'emote', rarity: 'rare', name: 'Craquer la nuque', pose: 'crack', text: 'Crac. On peut commencer.' },
  { id: 'rugir', kind: 'emote', rarity: 'epique', name: 'Rugir', pose: 'roar', text: 'Tout le buste, toute la voix.' },
  { id: 'triomphe', kind: 'emote', rarity: 'legendaire', name: 'Poing levé', pose: 'victory', text: 'Le geste du dernier étage.' },

  // Pages perdues (fragments de l'histoire de la Tour)
  { id: 'page-1', kind: 'page', rarity: 'commun', name: 'Page I — La porte', text: 'La Tour n’a pas de serrure. Elle a une marche, puis une autre. Ceux qui reviennent racontent qu’elle ne s’ouvre qu’aux gens fatigués.' },
  { id: 'page-2', kind: 'page', rarity: 'commun', name: 'Page II — Les ombres', text: 'À chaque étage attend une ombre. Elle a ta taille, ta voix, tes excuses. Elle grandit quand tu restes assis.' },
  { id: 'page-3', kind: 'page', rarity: 'commun', name: 'Page III — Le fer', text: 'Le fer ne ment pas. Il pèse ce qu’il pèse, le lundi comme le vendredi.' },
  { id: 'page-4', kind: 'page', rarity: 'commun', name: 'Page IV — Le repas', text: 'On ne monte pas la Tour le ventre vide. Les anciens mangeaient avant de grimper, puis encore en redescendant.' },
  { id: 'page-5', kind: 'page', rarity: 'rare', name: 'Page V — Le sanctuaire', text: 'Au huitième étage, une salle sans ombre. On y pose les poids moins lourds. Ce n’est pas une faiblesse : c’est là que le corps se reconstruit.' },
  { id: 'page-6', kind: 'page', rarity: 'rare', name: 'Page VI — L’encre', text: 'Les murs sont couverts de noms écrits à l’encre. Certains sont barrés. D’autres ont été réécrits, plus haut.' },
  { id: 'page-7', kind: 'page', rarity: 'rare', name: 'Page VII — La lune', text: 'Les nuits de lune rouge, les coffres s’ouvrent deux fois. Personne ne sait pourquoi. Personne ne demande.' },
  { id: 'page-8', kind: 'page', rarity: 'epique', name: 'Page VIII — Le Seigneur', text: 'Au sommet, un trône. Celui qui l’occupe n’est pas un ennemi : c’est la version de toi qui n’a jamais abandonné.' },
  { id: 'page-9', kind: 'page', rarity: 'epique', name: 'Page IX — Le cou', text: 'Les anciens disaient qu’on reconnaît un combattant à son cou. Le reste peut se cacher sous un manteau.' },
  { id: 'page-10', kind: 'page', rarity: 'legendaire', name: 'Page X — Arétè', text: 'Le dernier mot gravé sur la dernière marche. Il ne veut pas dire « victoire ». Il veut dire « être pleinement ce qu’on peut être ».' },
]

export const ITEM: Record<string, Item> = Object.fromEntries(ITEMS.map((i) => [i.id, i]))

/** Objets possédés dès le départ. */
export const STARTER_IDS = ITEMS.filter((i) => i.source === 'start').map((i) => i.id)

/** Objets qu'on peut trouver dans un coffre. */
export const CHEST_POOL = ITEMS.filter((i) => !i.source)
