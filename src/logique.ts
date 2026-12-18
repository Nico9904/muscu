// Tous les calculs de l'appli, sans affichage : c'est ce fichier que les tests vérifient.
import { barreDe, type Exo, type Materiel, type Muscle, type Seance, type Serie, type Unite } from './plan';

// --- Textes ---------------------------------------------------------------
const NB = ' ';
export const nombre = (v: number) => String(Math.round(v * 100) / 100).replace('.', ',');
export const milliers = (v: number) => String(Math.round(v)).replace(/\B(?=(\d{3})+$)/g, NB);
export const minutes = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
export const duree = (s: number) => {
  if (s < 60) return `${s}${NB}s`;
  const reste = s % 60;
  return `${Math.floor(s / 60)}${NB}min${reste ? `${NB}${reste}` : ''}`;
};
export const pluriel = (n: number, mot: string) => `${n}${NB}${mot}${n > 1 ? 's' : ''}`;
export const uniteCourte = (u: Unite) => (u === 's' ? `${NB}s` : u === 'pas' ? `${NB}pas` : '');
/** « 10 × 75 kg », « 45 s », « 12 » */
export const serieTexte = (s: Serie, unite: Unite) =>
  `${s.reps}${uniteCourte(unite)}${s.kg > 0 ? `${NB}×${NB}${nombre(s.kg)}${NB}kg` : ''}`;
export const dateCourte = (t: number) => new Date(t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });

// --- Disques --------------------------------------------------------------
export const DISQUES = [30, 25, 20, 15, 10, 5, 2.5, 1.25] as const;
/** Ce qu'on trouve dans la plupart des salles : le 30 kg est rare, on l'active dans les réglages. */
export const DISQUES_COURANTS: number[] = DISQUES.filter((d) => d < 30);

/** Les disques à mettre de chaque côté, du plus lourd au plus léger, et ce qui ne tombe pas juste. */
export function disquesParCote(kg: number, barre: number, dispo: readonly number[]) {
  let reste = (kg - barre) / 2;
  const disques: number[] = [];
  for (const d of [...dispo].sort((a, b) => b - a)) {
    while (reste >= d - 0.001) {
      disques.push(d);
      reste -= d;
    }
  }
  return { disques, manque: Math.max(0, Math.round(reste * 2 * 100) / 100) };
}

/** Les barres toutes faites : on prend celle du bon poids, sans y mettre de disque. */
export const BARRES_FIXES = [10, 15, 20, 25, 30] as const;
const PAS_FIXE = 5;

/** Les pas proposés pour les boutons − et +. */
export const PAS = [0.5, 1, 2, 2.5, 5] as const;
export const pasDeCharge = (m: Materiel) => (m === 'haltere' ? 2 : m === 'fixe' ? PAS_FIXE : m === 'pile' ? 1 : 2.5);
/** Le pas choisi pour l'exercice, sinon celui de son matériel. */
export const pasDe = (e: Pick<Exo, 'materiel' | 'pas'>) => e.pas ?? pasDeCharge(e.materiel);
/** On ne descend pas sous la barre vide, ni sous la plus légère des barres toutes faites. */
export const chargeMini = (e: Pick<Exo, 'materiel' | 'barre'>) =>
  (e.materiel === 'barre' ? barreDe(e) : e.materiel === 'fixe' ? BARRES_FIXES[0] : 0);

/** Change le matériel. Vers une barre toute faite, chaque charge prend la barre la plus proche. */
export function avecMateriel<T extends { materiel: Materiel; series: Serie[] }>(x: T, materiel: Materiel): T {
  if (materiel !== 'fixe' || x.materiel === 'fixe') return { ...x, materiel };
  return { ...x, materiel, series: x.series.map((s) => ({ ...s, kg: barreLaPlusProche(s.kg) })) };
}
const barreLaPlusProche = (kg: number) => Math.max(BARRES_FIXES[0], Math.round(kg / PAS_FIXE) * PAS_FIXE);

/** Une barre à charger, donnée par son poids à vide, ou une barre toute faite, donnée par son poids. */
export type ChoixDeBarre = { barre: number } | { fixe: number };
export const avecBarre = (x: Exo, choix: ChoixDeBarre): Exo =>
  ('fixe' in choix ? avecMateriel(x, 'fixe') : { ...avecMateriel(x, 'barre'), barre: choix.barre });

/** Monte ou descend toutes les séries d'un coup, d'un cran. Une pyramide garde ses écarts. */
export function decaler(exo: Exo, sens: 1 | -1): Exo {
  const bas = Math.min(...exo.series.map((s) => s.kg));
  const pas = Math.max(sens * pasDe(exo), Math.min(0, chargeMini(exo) - bas));
  return { ...exo, series: exo.series.map((s) => ({ ...s, kg: s.kg + pas })) };
}

// --- Historique -----------------------------------------------------------
export type ExoFait = {
  exoId: string; nom: string; muscle: Muscle; materiel: Materiel; unite: Unite; paire?: boolean; barre?: number; series: Serie[];
};
/** `no` : place de la séance dans son plan, qui donne sa couleur même si le plan a changé depuis. */
export type Bilan = { id: string; seanceId: string; no: number; nom: string; debut: number; fin: number; exos: ExoFait[] };

export const tonnageExo = (e: Pick<ExoFait, 'unite' | 'paire' | 'series'>) =>
  e.unite === 's' ? 0 : e.series.reduce((t, s) => t + s.reps * s.kg, 0) * (e.paire ? 2 : 1);
export const tonnage = (b: Pick<Bilan, 'exos'>) => b.exos.reduce((t, e) => t + tonnageExo(e), 0);
export const nbSeries = (b: { exos: { series: unknown[] }[] }) => b.exos.reduce((n, e) => n + e.series.length, 0);

/** Ce qu'on suit dans les courbes : la charge maximale, ou les répétitions au poids du corps. */
export const meilleure = (e: Pick<ExoFait, 'series'>) => {
  const kg = Math.max(0, ...e.series.map((s) => s.kg));
  return kg > 0 ? kg : Math.max(0, ...e.series.map((s) => s.reps));
};

/** La séance qui suit la dernière faite dans ce plan, en tournant et en sautant les séances vides. */
export function prochaineSeance(plan: Seance[], historique: Bilan[]): Seance {
  let i = -1;
  for (let h = historique.length - 1; h >= 0 && i < 0; h--) i = plan.findIndex((s) => s.id === historique[h].seanceId);
  for (let k = 1; k <= plan.length; k++) {
    const s = plan[(i + k) % plan.length];
    if (s.exos.length) return s;
  }
  return plan[0];
}

export function derniereFois(exoId: string, historique: Bilan[]): { date: number; exo: ExoFait } | null {
  for (let i = historique.length - 1; i >= 0; i--) {
    const exo = historique[i].exos.find((e) => e.exoId === exoId);
    if (exo && exo.series.length) return { date: historique[i].fin, exo };
  }
  return null;
}

/** Durée estimée : les repos du plan plus 45 s par série, arrondie à 5 min. */
export const dureeEstimee = (s: Seance) =>
  Math.round(s.exos.reduce((t, e) => t + e.series.length * (e.repos + 45), 0) / 300) * 5;

export function seriesParMuscle(exos: { muscle: Muscle; series: unknown[] }[]) {
  const m = new Map<Muscle, number>();
  for (const e of exos) if (e.series.length) m.set(e.muscle, (m.get(e.muscle) ?? 0) + e.series.length);
  return [...m].sort((a, b) => b[1] - a[1]);
}

/** Les exercices où la charge max (ou les répétitions) dépasse tout ce qui a été fait avant. */
export function records(b: Bilan, avant: Bilan[]) {
  return b.exos.flatMap((e) => {
    const passes = avant.flatMap((h) => h.exos.filter((x) => x.exoId === e.exoId && x.series.length));
    if (!passes.length) return [];
    const ancien = Math.max(...passes.map(meilleure));
    const nouveau = meilleure(e);
    return nouveau > ancien ? [{ nom: e.nom, ancien, nouveau, kg: e.series.some((s) => s.kg > 0), unite: e.unite }] : [];
  });
}

// --- Séance en cours --------------------------------------------------------
export type SerieEnCours = Serie & { faite: boolean };
export type ExoEnCours = { exo: Exo; series: SerieEnCours[] };
/** Compte à rebours : on garde l'heure de fin, donc il reste juste même si l'iPhone met l'appli en pause. */
export type Compteur = { fin: number; total: number };
export type EnCours = {
  seanceId: string; no: number; nom: string; debut: number; exos: ExoEnCours[];
  e: number; s: number;
  repos: Compteur | null;
  chrono: Compteur | null;
};

/** Temps pour se mettre en place avant un exercice chronométré. */
export const PREPARATION = 5;

export function demarrer(seance: Seance, maintenant: number, no = 0): EnCours {
  return {
    seanceId: seance.id, no, nom: seance.nom, debut: maintenant, e: 0, s: 0, repos: null, chrono: null,
    exos: seance.exos.filter((x) => x.series.length).map((exo) => ({ exo, series: exo.series.map((s) => ({ ...s, faite: false })) }))
  };
}

/** Garde dans le plan les charges vraiment soulevées : la prochaine séance repartira de là. */
export function reporterCharges(plan: Seance[], ec: EnCours): Seance[] {
  return plan.map((s) => s.id !== ec.seanceId ? s : {
    ...s, exos: s.exos.map((exo) => {
      const fait = ec.exos.find((x) => x.exo.id === exo.id)?.series;
      return fait ? { ...exo, series: exo.series.map((x, i) => (fait[i]?.faite ? { ...x, kg: fait[i].kg } : x)) } : exo;
    })
  });
}

const remplacer = <T,>(t: T[], i: number, v: T) => t.map((x, k) => (k === i ? v : x));
const avecSerie = (ec: EnCours, e: number, s: number, p: Partial<SerieEnCours>): EnCours => ({
  ...ec, exos: remplacer(ec.exos, e, { ...ec.exos[e], series: remplacer(ec.exos[e].series, s, { ...ec.exos[e].series[s], ...p }) })
});

/** Change la charge ou les répétitions. Les séries suivantes prévues à la même charge suivent. */
export function regler(ec: EnCours, p: Partial<Serie>): EnCours {
  const { e, s } = ec;
  const avant = ec.exos[e].series[s];
  let suite = avecSerie(ec, e, s, p);
  if (p.kg !== undefined && !avant.faite) {
    ec.exos[e].series.forEach((x, i) => {
      if (i > s && !x.faite && x.kg === avant.kg) suite = avecSerie(suite, e, i, { kg: p.kg });
    });
  }
  return suite;
}

/** La prochaine série à faire : même exercice d'abord, puis les suivants, puis ceux qu'on a sautés. */
export function aFaire(ec: EnCours): { e: number; s: number } | null {
  const n = ec.exos.length;
  for (let k = 0; k < n; k++) {
    const e = (ec.e + k) % n;
    const s = ec.exos[e].series.findIndex((x) => !x.faite);
    if (s >= 0) return { e, s };
  }
  return null;
}

export function validerSerie(ec: EnCours, maintenant: number): EnCours {
  const fait = { ...avecSerie(ec, ec.e, ec.s, { faite: true }), chrono: null };
  const suite = aFaire(fait);
  if (!suite) return { ...fait, repos: null };
  const total = ec.exos[ec.e].exo.repos;
  return { ...fait, ...suite, repos: total > 0 ? { fin: maintenant + total * 1000, total } : null };
}

/**
 * Change l'exercice affiché pendant la séance, sans toucher aux séries déjà faites.
 * Si c'est un autre exercice, ce qui a été fait reste noté sous l'ancien nom.
 */
export function remplacerExo(ec: EnCours, exo: Exo): EnCours {
  const avant = ec.exos[ec.e];
  const faites = avant.series.filter((s) => s.faite);
  const neuves = exo.series.map((s) => ({ ...s, faite: false }));
  if (exo.id !== avant.exo.id && faites.length) {
    const exos = [...ec.exos.slice(0, ec.e), { ...avant, series: faites }, { exo, series: neuves }, ...ec.exos.slice(ec.e + 1)];
    return { ...ec, exos, e: ec.e + 1, s: 0 };
  }
  const series = [...faites, ...neuves.slice(faites.length)];
  return { ...ec, exos: remplacer(ec.exos, ec.e, { exo, series }), s: Math.min(faites.length, series.length - 1) };
}

/**
 * Change la barre de l'exercice affiché. Avec des disques, la charge totale reste la même ;
 * une barre toute faite donne sa charge à la série affichée et aux suivantes prévues pareil.
 */
export function changerBarre(ec: EnCours, choix: ChoixDeBarre): EnCours {
  const { exo, series } = ec.exos[ec.e];
  const neuf = avecBarre(exo, choix);
  if (!('fixe' in choix)) return { ...ec, exos: remplacer(ec.exos, ec.e, { exo: neuf, series }) };
  const proches = avecMateriel({ materiel: exo.materiel, series }, 'fixe').series;
  const ajustees = series.map((s, i) => (s.faite ? s : { ...s, kg: proches[i].kg }));
  return regler({ ...ec, exos: remplacer(ec.exos, ec.e, { exo: neuf, series: ajustees }) }, { kg: choix.fixe });
}

export const annulerSerie = (ec: EnCours): EnCours => avecSerie(ec, ec.e, ec.s, { faite: false });

/** Change le pas des boutons − et + de l'exercice affiché. */
export const changerPas = (ec: EnCours, pas: number): EnCours =>
  ({ ...ec, exos: remplacer(ec.exos, ec.e, { ...ec.exos[ec.e], exo: { ...ec.exos[ec.e].exo, pas } }) });

/** Où en est la séance : la part faite de chaque exercice, et les totaux. */
export function avancement(ec: EnCours) {
  const parts = ec.exos.map(({ series }) => series.filter((s) => s.faite).length / series.length);
  const series = ec.exos.reduce((n, x) => n + x.series.length, 0);
  const faites = ec.exos.reduce((n, x) => n + x.series.filter((s) => s.faite).length, 0);
  return { parts, finis: parts.filter((p) => p === 1).length, faites, series };
}

export function terminer(ec: EnCours, maintenant: number): Bilan | null {
  const exos = ec.exos.flatMap(({ exo, series }) => {
    const faites = series.filter((x) => x.faite).map(({ reps, kg }) => ({ reps, kg }));
    if (!faites.length) return [];
    const { id, nom, muscle, materiel, unite, paire } = exo;
    return [{ exoId: id, nom, muscle, materiel, unite, ...(paire ? { paire } : {}), ...(materiel === 'barre' ? { barre: barreDe(exo) } : {}), series: faites }];
  });
  return exos.length ? { id: `b${maintenant}`, seanceId: ec.seanceId, no: ec.no, nom: ec.nom, debut: ec.debut, fin: maintenant, exos } : null;
}
