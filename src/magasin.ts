// Les données de l'appli, enregistrées sur le téléphone à chaque changement.
import { useSyncExternalStore } from 'react';
import type { ModeSon, ReglageSon } from './composants/son';
import { SONNERIES, type Sonnerie } from './composants/sonneries';
import { DISQUES_COURANTS, type Bilan, type EnCours } from './logique';
import { PLAN_DE_DEPART, type Materiel, type Plan, type Seance } from './plan';

export type Reglages = ReglageSon & { disques: number[] };
/** Avant : un son oui/non et une seule barre pour toute la salle. */
type ReglagesAnciens = { sonnerie?: Sonnerie; son?: boolean | ModeSon; barre?: number; disques?: number[] };
export type Etat = { v: 2; plans: Plan[]; actif: string; historique: Bilan[]; enCours: EnCours | null; reglages: Reglages };
/** Première version : un seul plan, sans nom. */
type EtatV1 = { v: 1; plan: Seance[]; historique: Bilan[]; enCours: EnCours | null; reglages: ReglagesAnciens };

const CLE = 'musculation';
const depart = (): Etat => ({
  v: 2, plans: [{ id: 'p1', nom: 'Mon plan', seances: PLAN_DE_DEPART }], actif: 'p1',
  historique: [], enCours: null, reglages: { son: 'toujours', sonnerie: 'cloche', disques: DISQUES_COURANTS }
});

type EtatAncien = Omit<Etat, 'reglages'> & { reglages?: ReglagesAnciens };

function depuisV1(d: EtatV1): EtatAncien {
  const numeroter = <T extends { seanceId: string }>(x: T) => ({ ...x, no: Math.max(0, d.plan.findIndex((s) => s.id === x.seanceId)) });
  return {
    v: 2, plans: [{ id: 'p1', nom: 'Mon plan', seances: d.plan }], actif: 'p1',
    historique: d.historique.map(numeroter), enCours: d.enCours ? numeroter(d.enCours) : null, reglages: d.reglages
  };
}

/** Reporte l'ancienne barre unique dans chaque exercice à la barre, puis met les réglages au format actuel. */
function moderniser(d: EtatAncien): Etat {
  const { son, sonnerie, barre, disques } = d.reglages ?? {};
  const poser = <T extends { materiel: Materiel; barre?: number }>(x: T): T =>
    (barre !== undefined && x.materiel === 'barre' && x.barre === undefined ? { ...x, barre } : x);
  const base = depart().reglages;
  return {
    ...d,
    plans: d.plans.map((p) => ({ ...p, seances: p.seances.map((s) => ({ ...s, exos: s.exos.map(poser) })) })),
    historique: d.historique.map((b) => ({ ...b, exos: b.exos.map(poser) })),
    enCours: d.enCours ? { ...d.enCours, exos: d.enCours.exos.map((x) => ({ ...x, exo: poser(x.exo) })) } : null,
    reglages: {
      son: typeof son === 'string' ? son : son === false ? 'non' : base.son,
      sonnerie: sonnerie && sonnerie in SONNERIES ? sonnerie : base.sonnerie,
      disques: Array.isArray(disques) ? disques : base.disques
    }
  };
}

const seancesOk = (s: unknown) => Array.isArray(s) && s.length > 0 &&
  s.every((x) => typeof x?.id === 'string' && Array.isArray(x.exos) && x.exos.every((e: unknown) => {
    const exo = e as { id?: unknown; series?: unknown } | null;
    return typeof exo?.id === 'string' && Array.isArray(exo.series);
  }));

/** Accepte une sauvegarde seulement si elle a la forme attendue. */
export function lireSauvegarde(texte: string): Etat | null {
  try {
    let d = JSON.parse(texte) as EtatAncien | EtatV1 | null;
    if (!d || !Array.isArray(d.historique)) return null;
    if (!d.historique.every((b) => typeof b?.fin === 'number' && Array.isArray(b.exos) && b.exos.every((e) => Array.isArray(e?.series)))) return null;
    if (d.v === 1) {
      if (!seancesOk(d.plan)) return null;
      d = depuisV1(d);
    }
    if (d.v !== 2 || !Array.isArray(d.plans) || !d.plans.length || !d.plans.every((p) => typeof p?.id === 'string' && seancesOk(p.seances))) return null;
    return moderniser({ ...depart(), ...d });
  } catch {
    return null;
  }
}

function charger(): Etat {
  const brut = localStorage.getItem(CLE);
  if (!brut) return depart();
  const lu = lireSauvegarde(brut);
  // Données illisibles : on les met de côté au lieu de les écraser.
  if (!lu) localStorage.setItem(`${CLE}-illisible`, brut);
  return lu ?? depart();
}

let etat = charger();
const abonnes = new Set<() => void>();

export const lire = () => etat;
export function changer(f: (e: Etat) => Etat) {
  etat = f(etat);
  localStorage.setItem(CLE, JSON.stringify(etat));
  abonnes.forEach((a) => a());
}
export const planActif = (e: Etat) => e.plans.find((p) => p.id === e.actif) ?? e.plans[0];
/** Modifie les séances de tous les plans (chaque séance a son propre identifiant). */
export const changerSeances = (f: (s: Seance[]) => Seance[]) =>
  changer((e) => ({ ...e, plans: e.plans.map((p) => ({ ...p, seances: f(p.seances) })) }));
export const changerEnCours = (f: (ec: EnCours) => EnCours) =>
  changer((e) => (e.enCours ? { ...e, enCours: f(e.enCours) } : e));
export const toutEffacer = () => changer(depart);

export const useEtat = () =>
  useSyncExternalStore((a) => { abonnes.add(a); return () => abonnes.delete(a); }, lire);
