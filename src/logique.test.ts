import { describe, expect, it } from 'vitest';
import {
  DISQUES, DISQUES_COURANTS, changerBarre, aFaire, annulerSerie, avancement, avecBarre, changerPas, pasDe, decaler, demarrer, disquesParCote, dureeEstimee, milliers, nbSeries, prochaineSeance, records, regler, remplacerExo, reporterCharges,
  serieTexte, terminer, tonnage, validerSerie, type EnCours
} from './logique';
import { PLAN_DE_DEPART as PLAN } from './plan';

const toutFaire = (ec: EnCours) => {
  let n = 0;
  while (aFaire(ec)) { ec = validerSerie(ec, 1000); n++; }
  return { ec, n };
};
const bilan = (i: number, t: number) => terminer(toutFaire(demarrer(PLAN[i], t)).ec, t + 1)!;

describe('plan', () => {
  it('reprend les 32 exercices et 102 séries de la note', () => {
    expect(PLAN.map((s) => s.exos.length)).toEqual([8, 7, 9, 8]);
    expect(PLAN.map((s) => nbSeries(s))).toEqual([25, 23, 28, 26]);
    expect(PLAN.map(dureeEstimee)).toEqual([50, 45, 55, 50]);
  });
  it('a des identifiants uniques', () => {
    const ids = PLAN.flatMap((s) => s.exos.map((e) => e.id));
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('disques', () => {
  it('charge la barre', () => {
    expect(disquesParCote(75, 20, DISQUES_COURANTS)).toEqual({ disques: [25, 2.5], manque: 0 });
    expect(disquesParCote(85, 20, DISQUES_COURANTS)).toEqual({ disques: [25, 5, 2.5], manque: 0 });
    expect(disquesParCote(20, 20, DISQUES)).toEqual({ disques: [], manque: 0 });
  });
  it('fait avec les disques disponibles et signale ce qui manque', () => {
    expect(disquesParCote(75, 20, [20, 10, 5, 2.5])).toEqual({ disques: [20, 5, 2.5], manque: 0 });
    expect(disquesParCote(76, 20, DISQUES_COURANTS)).toEqual({ disques: [25, 2.5], manque: 1 });
  });
});

describe('séance en cours', () => {
  it('enchaîne toutes les séries puis donne le bilan', () => {
    const { ec, n } = toutFaire(demarrer(PLAN[0], 0));
    expect(n).toBe(25);
    expect(ec.repos).toBeNull();
    const b = terminer(ec, 60_000)!;
    expect(nbSeries(b)).toBe(25);
    // 3035 + 2034 + 720×2 + 840 + 1080 + 1352 + 432×2
    expect(tonnage(b)).toBe(10645);
  });
  it('lance le repos du plan et passe à la série suivante', () => {
    const ec = validerSerie(demarrer(PLAN[0], 0), 5000);
    expect(ec.repos).toEqual({ fin: 95_000, total: 90 });
    expect([ec.e, ec.s]).toEqual([0, 1]);
  });
  it('revient aux exercices sautés', () => {
    let ec = { ...demarrer(PLAN[0], 0), e: 7, s: 0 };
    for (let i = 0; i < 3; i++) ec = validerSerie(ec, 0);
    expect([ec.e, ec.s]).toEqual([0, 0]);
  });
  it('propage une charge changée aux séries suivantes identiques', () => {
    const ec = regler({ ...demarrer(PLAN[0], 0), e: 1, s: 0 }, { kg: 60 });
    expect(ec.exos[1].series.map((s) => s.kg)).toEqual([60, 60, 60]);
    const pyramide = regler(demarrer(PLAN[0], 0), { kg: 57.5 });
    expect(pyramide.exos[0].series.map((s) => s.kg)).toEqual([57.5, 65, 75, 85]);
  });
  it('décoche une série', () => {
    const ec = annulerSerie({ ...validerSerie(demarrer(PLAN[0], 0), 0), e: 0, s: 0 });
    expect(ec.exos[0].series[0].faite).toBe(false);
  });
  it('ne garde rien si aucune série n’est faite', () => {
    expect(terminer(demarrer(PLAN[0], 0), 1)).toBeNull();
  });
});

describe('modifier pendant la séance', () => {
  const squat = PLAN[3].exos[1];
  it('change les séries restantes sans toucher aux faites', () => {
    const ec = validerSerie(demarrer(PLAN[0], 0), 0);
    const exo = { ...PLAN[0].exos[0], series: [...PLAN[0].exos[0].series, { reps: 6, kg: 90 }] };
    const suite = remplacerExo(ec, exo);
    expect(suite.exos[0].series.map((s) => s.faite)).toEqual([true, false, false, false, false]);
    expect([suite.e, suite.s]).toEqual([0, 1]);
  });
  it('remplace un exercice pas encore commencé', () => {
    const ec = remplacerExo(demarrer(PLAN[0], 0), squat);
    expect(ec.exos.length).toBe(8);
    expect(ec.exos[0].exo.nom).toBe('Squat');
  });
  it('garde l’ancien exercice s’il était commencé', () => {
    const ec = remplacerExo(validerSerie(demarrer(PLAN[0], 0), 0), squat);
    expect(ec.exos.slice(0, 2).map((x) => [x.exo.nom, x.series.length])).toEqual([['Développé couché', 1], ['Squat', 4]]);
    expect([ec.e, ec.s]).toEqual([1, 0]);
  });
});

it('décale toutes les charges d’un cran sans passer sous zéro', () => {
  expect(decaler(PLAN[0].exos[0], 1).series.map((s) => s.kg)).toEqual([57.5, 67.5, 77.5, 87.5]);
  expect(decaler(PLAN[0].exos[2], -1).series.map((s) => s.kg)).toEqual([22, 22, 22]);
  const vide = { ...PLAN[0].exos[0], barre: 10, series: [{ reps: 10, kg: 11 }, { reps: 10, kg: 15 }] };
  expect(decaler(vide, -1).series.map((s) => s.kg)).toEqual([10, 14]);
  const leger = { ...PLAN[0].exos[2], series: [{ reps: 10, kg: 1 }, { reps: 10, kg: 5 }] };
  expect(decaler(leger, -1).series.map((s) => s.kg)).toEqual([0, 4]);
});

describe('une barre par exercice', () => {
  it('recalcule les disques sans changer la charge', () => {
    const ec = changerBarre(demarrer(PLAN[0], 0), { barre: 10 });
    expect([ec.exos[0].exo.barre, ec.exos[0].series[0].kg, ec.exos[4].exo.barre]).toEqual([10, 55, undefined]);
    expect(disquesParCote(55, 10, DISQUES_COURANTS).disques).toEqual([20, 2.5]);
  });
  it('se retrouve dans le bilan, pour les progrès', () => {
    expect(terminer(validerSerie(changerBarre(demarrer(PLAN[0], 0), { barre: 15 }), 0), 1)!.exos[0].barre).toBe(15);
    expect(terminer(validerSerie(demarrer(PLAN[1], 0), 0), 1)!.exos[0].barre).toBeUndefined();
  });
  it('utilise le disque de 30 kg seulement si la salle en a', () => {
    expect(disquesParCote(100, 20, DISQUES_COURANTS).disques).toEqual([25, 15]);
    expect(disquesParCote(100, 20, DISQUES).disques).toEqual([30, 10]);
  });
});

describe('barres toutes faites', () => {
  const curl = { ...PLAN[0].exos[4], materiel: 'barre' as const };
  const enCours = (kg: number[]) => demarrer({ id: 's', nom: 'S', exos: [{ ...curl, series: kg.map((k) => ({ reps: 10, kg: k })) }] }, 0);
  const kilos = (ec: ReturnType<typeof enCours>) => ec.exos[0].series.map((s) => s.kg);
  it('donne sa charge à la série et aux suivantes prévues pareil', () => {
    const ec = changerBarre(enCours([27.5, 27.5, 27.5]), { fixe: 30 });
    expect([ec.exos[0].exo.materiel, kilos(ec)]).toEqual(['fixe', [30, 30, 30]]);
    expect(kilos(changerBarre(ec, { fixe: 25 }))).toEqual([25, 25, 25]);
  });
  it('garde la pyramide et les séries déjà faites', () => {
    expect(kilos(changerBarre(enCours([20, 26, 31]), { fixe: 15 }))).toEqual([15, 25, 30]);
    expect(kilos(changerBarre(validerSerie(enCours([22.5, 22.5, 22.5]), 0), { fixe: 20 }))).toEqual([22.5, 20, 20]);
  });
  it('revient à une barre avec des disques sans changer la charge', () => {
    const ec = changerBarre(changerBarre(enCours([30, 30]), { fixe: 30 }), { barre: 10 });
    expect([ec.exos[0].exo.materiel, ec.exos[0].exo.barre, kilos(ec)]).toEqual(['barre', 10, [30, 30]]);
  });
  it('passe d’une barre à l’autre, de 5 en 5, sans descendre sous la plus légère', () => {
    const fixe = avecBarre({ ...curl, series: [{ reps: 10, kg: 15 }] }, { fixe: 15 });
    expect(decaler(fixe, 1).series[0].kg).toBe(20);
    expect(decaler(decaler(fixe, -1), -1).series[0].kg).toBe(10);
  });
  it('ne note pas de poids à vide dans le bilan', () => {
    const fait = terminer(validerSerie(changerBarre(enCours([30]), { fixe: 30 }), 0), 1)!.exos[0];
    expect([fait.materiel, fait.barre, fait.series]).toEqual(['fixe', undefined, [{ reps: 10, kg: 30 }]]);
  });
});

describe('pas des boutons', () => {
  it('va de 1 en 1 kg sur les appareils, et suit le pas choisi', () => {
    const butterfly = PLAN[0].exos[1];
    expect(decaler(butterfly, 1).series[0].kg).toBe(57.5);
    expect(decaler({ ...butterfly, pas: 0.5 }, -1).series[0].kg).toBe(56);
    const ec = changerPas({ ...demarrer(PLAN[0], 0), e: 1 }, 0.5);
    expect([pasDe(ec.exos[1].exo), pasDe(ec.exos[0].exo), pasDe(ec.exos[2].exo)]).toEqual([0.5, 2.5, 2]);
  });
});

it('dit où en est la séance', () => {
  let ec = demarrer(PLAN[0], 0);
  for (let i = 0; i < 5; i++) ec = validerSerie(ec, 0);
  expect(avancement(ec)).toEqual({ parts: [1, 1 / 3, 0, 0, 0, 0, 0, 0], finis: 1, faites: 5, series: 25 });
});

describe('historique', () => {
  it('suit chaque plan séparément et saute les séances vides', () => {
    const autre = [{ id: 'a', nom: 'A', exos: [] }, { ...PLAN[0], id: 'b' }];
    expect(prochaineSeance(autre, [bilan(0, 1)]).id).toBe('b');
    expect(prochaineSeance(PLAN, [bilan(1, 1), { ...bilan(0, 2), seanceId: 'b' }]).id).toBe('s3');
  });
  it('propose la séance suivante en boucle', () => {
    expect(prochaineSeance(PLAN, []).id).toBe('s1');
    expect(prochaineSeance(PLAN, [bilan(0, 1)]).id).toBe('s2');
    expect(prochaineSeance(PLAN, [bilan(3, 1)]).id).toBe('s1');
  });
  it('reporte dans le plan les charges des séries faites, et elles seules', () => {
    const ec = validerSerie(regler({ ...demarrer(PLAN[0], 0), s: 3 }, { kg: 87.5, reps: 7 }), 0);
    const pasFaite = regler({ ...ec, s: 0 }, { kg: 60 });
    const plan = reporterCharges(PLAN, pasFaite);
    expect(plan[0].exos[0].series).toEqual([{ reps: 15, kg: 55 }, { reps: 12, kg: 65 }, { reps: 10, kg: 75 }, { reps: 8, kg: 87.5 }]);
    expect(plan[1]).toBe(PLAN[1]);
  });
  it('repère les records par rapport au passé', () => {
    const b = terminer(toutFaire(regler({ ...demarrer(PLAN[0], 0), s: 3 }, { kg: 87.5 })).ec, 100)!;
    expect(records(b, [bilan(0, 1)])).toEqual([{ nom: 'Développé couché', ancien: 85, nouveau: 87.5, kg: true, unite: 'reps' }]);
    expect(records(b, [])).toEqual([]);
  });
});

it('écrit les nombres à la française', () => {
  expect(milliers(10645)).toBe('10 645');
  expect(serieTexte({ reps: 12, kg: 56.5 }, 'reps')).toBe('12 × 56,5 kg');
  expect(serieTexte({ reps: 45, kg: 0 }, 's')).toBe('45 s');
});
