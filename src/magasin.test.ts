import { beforeAll, describe, expect, it, vi } from 'vitest';
import { demarrer } from './logique';
import { PLAN_DE_DEPART as PLAN } from './plan';

let lireSauvegarde: typeof import('./magasin').lireSauvegarde;
beforeAll(async () => {
  vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {} });
  ({ lireSauvegarde } = await import('./magasin'));
});

const bilan = {
  id: 'b1', seanceId: 's4', nom: 'Jambes', debut: 0, fin: 1,
  exos: [
    { exoId: 'squat', nom: 'Squat', muscle: 'Cuisses', materiel: 'barre', unite: 'reps', series: [{ reps: 8, kg: 100 }] },
    { exoId: 'presse', nom: 'Presse', muscle: 'Cuisses', materiel: 'pile', unite: 'reps', series: [{ reps: 8, kg: 145 }] }
  ]
};
const ancien = (barre: number, son = true) => JSON.stringify({
  v: 1, plan: PLAN, historique: [bilan], enCours: demarrer(PLAN[3], 0), reglages: { son, barre, disques: [20, 10] }
});

describe('anciennes sauvegardes', () => {
  it('reporte la barre des réglages dans chaque exercice à la barre', () => {
    const e = lireSauvegarde(ancien(15))!;
    const exos = e.plans[0].seances.flatMap((s) => s.exos);
    expect(exos.filter((x) => x.barre !== undefined).map((x) => [x.id, x.barre])).toEqual([['dvp-couche', 15], ['tirage-barre', 15], ['squat', 15], ['mollets', 15]]);
    expect(e.enCours!.exos.filter((x) => x.exo.barre === 15).map((x) => x.exo.id)).toEqual(['squat', 'mollets']);
    expect(e.historique[0].exos.map((x) => x.barre)).toEqual([15, undefined]);
    expect(e.reglages).toEqual({ son: 'toujours', sonnerie: 'cloche', disques: [20, 10] });
    expect(e.historique[0].no).toBe(3);
  });
  it('garde le son coupé s’il l’était', () => {
    expect(lireSauvegarde(ancien(20, false))!.reglages.son).toBe('non');
  });
  it('relit sans rien changer ce qu’elle a déjà converti', () => {
    const e = lireSauvegarde(ancien(15))!;
    expect(lireSauvegarde(JSON.stringify(e))).toEqual(e);
  });
  it('refuse un fichier qui n’est pas une sauvegarde', () => {
    expect(lireSauvegarde('{"a":1}')).toBeNull();
    expect(lireSauvegarde('bonjour')).toBeNull();
  });
});
