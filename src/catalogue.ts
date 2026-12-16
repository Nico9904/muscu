// Les exercices proposés quand on en ajoute ou remplace un, et la reconnaissance de leurs noms.
import { PLAN_DE_DEPART, type Exo, type Materiel, type Muscle, type Serie, type Unite } from './plan';

export type Modele = Pick<Exo, 'id' | 'nom' | 'muscle' | 'materiel' | 'unite' | 'paire'>;

const m = (id: string, nom: string, muscle: Muscle, materiel: Materiel, o: { paire?: boolean; unite?: Unite } = {}): Modele =>
  ({ id, nom, muscle, materiel, unite: o.unite ?? 'reps', ...(o.paire ? { paire: true } : {}) });
const deux = { paire: true };

const AUTRES: Modele[] = [
  m('dvp-couche-halteres', 'Développé couché haltères', 'Pectoraux', 'haltere', deux),
  m('dvp-incline-barre', 'Développé incliné barre', 'Pectoraux', 'barre'),
  m('dvp-decline', 'Développé décliné', 'Pectoraux', 'barre'),
  m('dvp-assis-machine', 'Développé assis machine', 'Pectoraux', 'pile'),
  m('ecarte-halteres', 'Écarté haltères', 'Pectoraux', 'haltere', deux),
  m('ecarte-poulie', 'Écarté poulie', 'Pectoraux', 'pile'),
  m('pompes', 'Pompes', 'Pectoraux', 'corps'),
  m('tractions', 'Tractions', 'Dorsaux', 'corps'),
  m('rowing-barre', 'Rowing barre', 'Dorsaux', 'barre'),
  m('rowing-machine', 'Rowing machine', 'Dorsaux', 'pile'),
  m('souleve-de-terre', 'Soulevé de terre', 'Dorsaux', 'barre'),
  m('dvp-militaire-barre', 'Développé militaire barre', 'Épaules', 'barre'),
  m('dvp-halteres-assis', 'Développé haltères assis', 'Épaules', 'haltere', deux),
  m('elev-lat-poulie', 'Élévations latérales poulie', 'Épaules', 'pile'),
  m('oiseau', 'Oiseau haltères', 'Épaules', 'haltere', deux),
  m('face-pull', 'Face pull', 'Épaules', 'pile'),
  m('shrugs-halteres', 'Shrugs haltères', 'Trapèzes', 'haltere', deux),
  m('shrugs-barre', 'Shrugs barre', 'Trapèzes', 'barre'),
  m('curl-barre', 'Curl barre', 'Biceps', 'barre'),
  m('curl-halteres', 'Curl haltères', 'Biceps', 'haltere', deux),
  m('curl-incline', 'Curl incliné', 'Biceps', 'haltere', deux),
  m('curl-pupitre', 'Curl pupitre', 'Biceps', 'barre'),
  m('curl-poulie', 'Curl poulie', 'Biceps', 'pile'),
  m('barre-front', 'Barre au front', 'Triceps', 'barre'),
  m('dvp-serre', 'Développé couché prise serrée', 'Triceps', 'barre'),
  m('ext-poulie-barre', 'Extension poulie barre', 'Triceps', 'pile'),
  m('kickback', 'Kickback', 'Triceps', 'haltere'),
  m('dips-machine', 'Dips machine', 'Triceps', 'pile'),
  m('flexion-poignets', 'Flexion des poignets', 'Avant-bras', 'barre'),
  m('presse-inclinee', 'Presse inclinée', 'Cuisses', 'pile'),
  m('hack-squat', 'Hack squat', 'Cuisses', 'pile'),
  m('squat-bulgare', 'Squat bulgare', 'Cuisses', 'haltere', deux),
  m('squat-gobelet', 'Squat gobelet', 'Cuisses', 'haltere'),
  m('hip-thrust', 'Hip thrust', 'Cuisses', 'barre'),
  m('adducteurs', 'Adducteurs', 'Cuisses', 'pile'),
  m('abducteurs', 'Abducteurs', 'Cuisses', 'pile'),
  m('leg-curl-allonge', 'Leg curl allongé', 'Ischios', 'pile'),
  m('souleve-jambes-tendues', 'Soulevé de terre jambes tendues', 'Ischios', 'barre'),
  m('mollets-assis', 'Mollets assis', 'Mollets', 'pile'),
  m('mollets-presse', 'Mollets presse', 'Mollets', 'pile'),
  m('crunch', 'Crunch au sol', 'Abdominaux', 'corps'),
  m('planche', 'Planche', 'Abdominaux', 'corps', { unite: 's' }),
  m('releve-genoux', 'Relevé de genoux', 'Abdominaux', 'corps'),
  m('roue-abdos', 'Roue abdominale', 'Abdominaux', 'corps'),
  m('russian-twist', 'Russian twist', 'Abdominaux', 'disque')
];

export const CATALOGUE: Modele[] = [
  ...PLAN_DE_DEPART.flatMap((s) => s.exos.map(({ id, nom, muscle, materiel, unite, paire }) => ({ id, nom, muscle, materiel, unite, ...(paire ? { paire } : {}) }))),
  ...AUTRES
];

// --- Noms -----------------------------------------------------------------
// Abréviations et fautes courantes des notes. Les mots sont déjà sans accent ni « s » final.
const ABREGES: Record<string, string> = {
  dvp: 'developpe', dev: 'developpe', tir: 'tirage', elev: 'elevation', lat: 'laterale', mach: 'machine', ext: 'extension', hor: 'horizontale',
  hte: 'haute', halt: 'haltere', jamb: 'jambe', quadri: 'quadricep', ishio: 'ischio', curle: 'curl', incl: 'incline', decl: 'decline', mil: 'militaire'
};
const VIDES = new Set(['de', 'du', 'la', 'le', 'a', 'au', 'aux', 'en', 'avec', 'et']);

export const sansAccent = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
/** « Élév. Lat. Machine » et « Élévations latérales machine » donnent la même clé. */
export const cleNom = (nom: string) =>
  sansAccent(nom).split(/[^a-z0-9]+/).filter((x) => x && !VIDES.has(x)).map((x) => x.replace(/s$/, '')).map((x) => ABREGES[x] ?? x).join('-');

/** « dvp hal » trouve « Développé couché haltères » : chaque mot écrit commence un mot du nom ou du muscle. */
export function chercher(texte: string, parmi: Modele[]) {
  const voulus = cleNom(texte).split('-');
  return parmi.filter((x) => {
    const mots = cleNom(`${x.nom} ${x.muscle}`).split('-');
    return voulus.every((v) => mots.some((m) => m.startsWith(v)));
  });
}

const PAR_CLE = new Map(CATALOGUE.map((x) => [cleNom(x.nom), x]));
export const reconnaitre = (nom: string) => PAR_CLE.get(cleNom(nom));

/**
 * Un identifiant tiré du nom : le même exercice garde sa courbe de progrès d'un plan à l'autre.
 * `pris` évite les doublons dans une même séance.
 */
export function identifiant(nom: string, pris: string[]) {
  const base = reconnaitre(nom)?.id ?? `x-${cleNom(nom)}`;
  let id = base;
  for (let i = 2; pris.includes(id); i++) id = `${base}-${i}`;
  return id;
}

/** Devine le matériel d'un exercice inconnu d'après son nom. */
export function materielProbable(nom: string): Materiel {
  const t = cleNom(nom);
  if (/haltere|kettlebell/.test(t)) return 'haltere';
  if (/poulie|machine|presse|tirage|butterfly|leg|cable|chaise/.test(t)) return 'pile';
  if (/barre|squat|souleve|developpe|rowing/.test(t)) return 'barre';
  if (/pompe|traction|dip|gainage|planche|crunch|releve/.test(t)) return 'corps';
  return 'pile';
}

const KG_DE_DEPART: Record<Materiel, number> = { barre: 40, fixe: 20, pile: 20, haltere: 10, disque: 10, corps: 0 };

/** Un exercice prêt à l'emploi : ses réglages connus s'il est déjà dans un plan, sinon ceux de l'exercice remplacé. */
export function exoDepuis(modele: Modele, connus: Exo[], remplace?: Exo): Exo {
  const connu = connus.find((x) => x.id === modele.id);
  if (connu) return connu;
  const { id, nom, muscle, materiel, unite, paire } = modele;
  const base: Serie[] = remplace && remplace.unite === unite
    ? remplace.series
    : [0, 1, 2].map(() => ({ reps: unite === 's' ? 45 : 12, kg: 0 }));
  return {
    id, nom, muscle, materiel, unite, repos: remplace?.repos ?? 75, ...(paire ? { paire } : {}),
    series: base.map((s) => ({ reps: s.reps, kg: KG_DE_DEPART[materiel] }))
  };
}
