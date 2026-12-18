// Les types de l'appli et le plan de départ (repris de la note iPhone).

export const MUSCLES = [
  'Pectoraux', 'Biceps', 'Dorsaux', 'Lombaires', 'Épaules', 'Triceps', 'Trapèzes',
  'Avant-bras', 'Cuisses', 'Ischios', 'Mollets', 'Abdominaux'
] as const;
export type Muscle = (typeof MUSCLES)[number];

/** Le matériel décide du dessin affiché pendant la séance. */
export const MATERIELS = {
  barre: 'Barre et disques',
  fixe: 'Barre toute faite',
  pile: 'Machine ou poulie',
  haltere: 'Haltère',
  disque: 'Disque tenu',
  corps: 'Poids du corps'
} as const;
export type Materiel = keyof typeof MATERIELS;

export const UNITES = { reps: 'répétitions', s: 'secondes', pas: 'pas' } as const;
export type Unite = keyof typeof UNITES;

export type Serie = { reps: number; kg: number };

export type Exo = {
  id: string;
  nom: string;
  muscle: Muscle;
  materiel: Materiel;
  unite: Unite;
  /** Repos entre deux séries, en secondes. */
  repos: number;
  series: Serie[];
  /** Un haltère dans chaque main : kg est le poids d'un seul. */
  paire?: boolean;
  /** Poids de la barre vide, pour un exercice avec barre et disques. Sans précision : 20 kg. */
  barre?: number;
  /** Pas des boutons − et +, en kg. Sans précision : selon le matériel. */
  pas?: number;
};
export const barreDe = (e: { barre?: number }) => e.barre ?? 20;

export type Seance = { id: string; nom: string; exos: Exo[] };
export type Plan = { id: string; nom: string; seances: Seance[] };

export const MAX_SEANCES = 6;
let compteur = 0;
export const nouvelId = (prefixe: string) => `${prefixe}${Date.now().toString(36)}${(compteur++).toString(36)}`;

const x3 = (reps: number, kg: number): Serie[] => [0, 1, 2].map(() => ({ reps, kg }));
const serie = (reps: number[], kg: number[]): Serie[] => reps.map((r, i) => ({ reps: r, kg: kg[i] }));
const PYRAMIDE = [15, 12, 10, 8];

type Options = { unite?: Unite; paire?: boolean };
const exo = (id: string, nom: string, muscle: Muscle, materiel: Materiel, repos: number, series: Serie[], o: Options = {}): Exo =>
  ({ id, nom, muscle, materiel, unite: o.unite ?? 'reps', repos, series, ...(o.paire ? { paire: true } : {}) });

export const PLAN_DE_DEPART: Seance[] = [
  {
    id: 's1', nom: 'Pecs et biceps', exos: [
      exo('dvp-couche', 'Développé couché', 'Pectoraux', 'barre', 90, serie(PYRAMIDE, [55, 65, 75, 85])),
      exo('butterfly', 'Butterfly', 'Pectoraux', 'pile', 75, x3(12, 56.5)),
      exo('dvp-incline', 'Développé incliné', 'Pectoraux', 'haltere', 75, x3(10, 24), { paire: true }),
      exo('pull-over', 'Pull over', 'Pectoraux', 'haltere', 75, x3(10, 28)),
      exo('tirage-barre', 'Tirage barre', 'Biceps', 'fixe', 90, x3(12, 30)),
      exo('flexion-assis', 'Flexion assis', 'Biceps', 'pile', 75, serie([12, 10, 8], [39, 46, 53])),
      exo('curl-marteau', 'Curl marteau', 'Biceps', 'haltere', 60, x3(12, 12), { paire: true }),
      exo('gainage', 'Gainage 3 faces', 'Abdominaux', 'corps', 30, x3(45, 0), { unite: 's' })
    ]
  },
  {
    id: 's2', nom: 'Dorsaux', exos: [
      exo('tirage-derriere', 'Tirage derrière', 'Dorsaux', 'pile', 90, serie(PYRAMIDE, [40, 49, 58, 67])),
      exo('tirage-devant', 'Tirage devant', 'Dorsaux', 'pile', 90, serie(PYRAMIDE, [40, 49, 58, 67])),
      exo('tirage-assis', 'Tirage assis', 'Dorsaux', 'pile', 75, x3(12, 57)),
      exo('pull-over-poulie', 'Pull over poulie', 'Dorsaux', 'pile', 60, x3(12, 28)),
      exo('tirage-bucheron', 'Tirage bûcheron', 'Dorsaux', 'haltere', 60, x3(12, 18)),
      exo('lombaires', 'Lombaires', 'Lombaires', 'disque', 60, x3(12, 20)),
      exo('releve-jambes', 'Relevé de jambes', 'Abdominaux', 'corps', 45, serie([25, 20, 15], [0, 0, 0]))
    ]
  },
  {
    id: 's3', nom: 'Épaules et triceps', exos: [
      exo('elev-lat-machine', 'Élévations latérales machine', 'Épaules', 'pile', 75, x3(12, 46)),
      exo('dvp-militaire', 'Développé militaire machine', 'Épaules', 'pile', 90, x3(12, 50)),
      exo('halteres-devant', 'Haltères devant', 'Épaules', 'haltere', 75, x3(10, 10), { paire: true }),
      exo('butterfly-inverse', 'Butterfly inversé', 'Épaules', 'pile', 75, x3(12, 54)),
      exo('halteres-laterales', 'Haltères latérales', 'Épaules', 'haltere', 75, x3(10, 10), { paire: true }),
      exo('dips', 'Dips', 'Triceps', 'corps', 75, x3(12, 0)),
      exo('ext-nuque', 'Extension haltère nuque', 'Triceps', 'haltere', 90, [0, 1, 2, 3].map(() => ({ reps: 10, kg: 26 }))),
      exo('ext-poulie', 'Extension poulie corde', 'Triceps', 'pile', 60, x3(12, 20)),
      exo('crunch-machine', 'Crunch machine', 'Abdominaux', 'pile', 45, serie([25, 20, 15], [39, 39, 39]))
    ]
  },
  {
    id: 's4', nom: 'Jambes', exos: [
      exo('presse', 'Presse horizontale', 'Cuisses', 'pile', 90, serie(PYRAMIDE, [85, 105, 125, 145])),
      exo('squat', 'Squat', 'Cuisses', 'barre', 90, serie(PYRAMIDE, [70, 80, 90, 100])),
      exo('leg-curl', 'Leg curl assis', 'Ischios', 'pile', 75, x3(12, 54)),
      exo('banc-ischios', 'Banc ischios', 'Ischios', 'pile', 75, x3(12, 37)),
      exo('chaise-quadri', 'Chaise quadriceps', 'Cuisses', 'pile', 75, x3(12, 68)),
      exo('mollets', 'Mollets guidé', 'Mollets', 'barre', 60, x3(15, 100)),
      exo('fentes', 'Fentes', 'Cuisses', 'haltere', 90, x3(30, 20), { unite: 'pas' }),
      exo('crunch-poulie', 'Crunch poulie haute', 'Abdominaux', 'pile', 30, serie([25, 20, 15], [35, 35, 35]))
    ]
  }
];
