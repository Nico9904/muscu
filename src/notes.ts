// Transforme un plan écrit dans l'appli Notes en séances. Format attendu, assez souple :
//   Séance 1
//   Pectoraux
//   1. Dvp couché (15-12-10-8) - 1'30
//   55 à 85 kg
import { identifiant, materielProbable, reconnaitre, sansAccent } from './catalogue';
import { MAX_SEANCES, nouvelId, type Exo, type Muscle, type Seance, type Unite } from './plan';

export type Lecture = { seances: Seance[]; ignorees: string[] };

const TITRE = /^(?:s[ée]ance|jour)\b\s*(?:num[ée]ro|n°|no\.?)?\s*(?:\d+|[a-g]\b)?\s*[:.-]?\s*(.*)$/i;
// « 3x12 », « 3 x 45 s », « 15-12-10-8 », avec ou sans parenthèses
const SERIES = /\(?\s*(?:(\d+)\s*x\s*(\d+)|(\d+(?:\s*[-/]\s*\d+)+))\s*(secondes?|sec|s|pas|reps?)?(?![a-zà-ÿ'])\s*\)?/i;
// « 1'30 », « 1 min 15 », « 45s »
const REPOS = /(\d+)\s*(?:'|min|mn)\s*(\d{1,2}(?!\d*\s*kg))?|(\d+)\s*(?:secondes?|sec|s|")(?![a-zà-ÿ])/i;
const AU_CORPS = /\b(?:pdc|poids du corps)\b/i;
const QUE_DES_KILOS = /^[\d\s.,+/àa-]*\d[\d\s.,+/àa-]*(?:kgs?|kilos?)?\s*$/i;

const MUSCLES_ECRITS: [RegExp, Muscle][] = [
  [/lombaire/, 'Lombaires'], [/pec/, 'Pectoraux'], [/tricep/, 'Triceps'], [/bicep/, 'Biceps'], [/trapeze/, 'Trapèzes'], [/avant.?bras/, 'Avant-bras'],
  [/epaule|delto/, 'Épaules'], [/dorsa|\bdos\b/, 'Dorsaux'], [/abdo|gainage/, 'Abdominaux'], [/isc?hio/, 'Ischios'], [/mollet/, 'Mollets'],
  [/jambe|cuisse|quadri|fessier/, 'Cuisses']
];
const muscleEcrit = (t: string) => MUSCLES_ECRITS.find(([r]) => r.test(sansAccent(t)))?.[1];
const nb = (t: string) => Number(t.replace(',', '.'));

/** « 55 à 85 » monte par paliers égaux, « 54+2.5 » s'additionne, « 60-70-80 » suit les séries. */
export function lireKilos(texte: string, n: number): number[] {
  const t = texte.replace(/kgs?|kilos?/gi, '').trim();
  const bornes = /^([\d.,]+)\s*(?:à|a)\s*([\d.,]+)$/i.exec(t);
  if (bornes) {
    const [bas, haut] = [nb(bornes[1]), nb(bornes[2])];
    return Array.from({ length: n }, (_, i) => (n === 1 ? haut : Math.round((bas + ((haut - bas) * i) / (n - 1)) * 2) / 2));
  }
  const valeurs = t.split(/\s*[-/]\s*/).map((v) => v.split('+').reduce((s, x) => s + (nb(x) || 0), 0));
  return Array.from({ length: n }, (_, i) => valeurs[Math.min(i, valeurs.length - 1)]);
}

const lireRepos = (t: string) => {
  const r = REPOS.exec(t);
  if (!r) return { repos: null, reste: t };
  return { repos: r[1] ? Number(r[1]) * 60 + Number(r[2] ?? 0) : Number(r[3]), reste: t.replace(r[0], ' ') };
};

function nommer(titre: string, groupes: string[], exos: Exo[], no: number) {
  if (titre) return titre.slice(0, 30);
  const mots = groupes.length ? groupes : [...new Set(exos.map((e) => e.muscle as string))];
  const sansAbdos = mots.filter((g) => muscleEcrit(g) !== 'Abdominaux');
  const noms = (sansAbdos.length ? sansAbdos : mots).slice(0, 2);
  return noms.length ? [noms[0], ...noms.slice(1).map((x) => x.toLowerCase())].join(' et ').slice(0, 30) : `Séance ${no}`;
}

export function lireNotes(texte: string): Lecture {
  const seances: { titre: string; groupes: string[]; exos: Exo[] }[] = [];
  const ignorees: string[] = [];
  let groupe: Muscle | undefined;
  let attend: Exo | null = null; // le dernier exercice, tant qu'on n'a pas lu sa charge

  const charger = (exo: Exo, t: string) => {
    if (AU_CORPS.test(t)) {
      exo.materiel = 'corps';
      delete exo.paire;
    } else lireKilos(t, exo.series.length).forEach((kg, i) => { exo.series[i].kg = kg; });
    attend = null;
  };

  for (const brute of texte.normalize('NFC').split(/\r?\n/)) {
    const ligne = brute.replace(/[  ]/g, ' ').replace(/[’‘′´`]/g, "'").replace(/[–—]/g, '-').replace(/^[\s•◦▪·*-]+/, '').replace(/[×✕*]/g, 'x').trim();
    if (!ligne) continue;

    const titre = TITRE.exec(ligne);
    if (titre) {
      seances.push({ titre: titre[1].trim(), groupes: [], exos: [] });
      groupe = undefined;
      attend = null;
      continue;
    }
    if (attend && (AU_CORPS.test(ligne) || QUE_DES_KILOS.test(ligne))) {
      charger(attend, ligne);
      continue;
    }
    const s = SERIES.exec(ligne);
    const nom = s && ligne.slice(0, s.index).replace(/^\d+\s*[.)]\s*/, '').replace(/[\s:(-]+$/, '').trim();
    if (s && nom) {
      if (!seances.length) seances.push({ titre: '', groupes: [], exos: [] });
      const seance = seances[seances.length - 1];
      const modele = reconnaitre(nom);
      const ecrite: Unite | undefined = /^s/i.test(s[4] ?? '') ? 's' : /^pas/i.test(s[4] ?? '') ? 'pas' : undefined;
      const reps = s[1] ? Array<number>(Math.min(20, Number(s[1]))).fill(Number(s[2])) : s[3].split(/[-/]/).map(Number);
      const { repos, reste } = lireRepos(ligne.slice(s.index + s[0].length));
      const exo: Exo = {
        id: identifiant(nom, seance.exos.map((e) => e.id)),
        nom: modele?.nom ?? nom.slice(0, 40),
        muscle: modele?.muscle ?? muscleEcrit(nom) ?? groupe ?? 'Pectoraux',
        materiel: modele?.materiel ?? materielProbable(nom),
        unite: ecrite ?? modele?.unite ?? 'reps',
        repos: repos ?? 60,
        series: reps.filter((r) => r > 0).map((r) => ({ reps: r, kg: 0 })),
        ...(modele?.paire ? { paire: true } : {})
      };
      if (!exo.series.length) { ignorees.push(ligne); continue; }
      seance.exos.push(exo);
      attend = exo;
      const kilos = /([\d.,][\d\s.,+/àa-]*)\s*(?:kg|kilo)/i.exec(reste);
      if (kilos) charger(exo, kilos[1]);
      else if (AU_CORPS.test(reste)) charger(exo, reste);
      continue;
    }
    const muscle = muscleEcrit(ligne);
    if (muscle && seances.length) {
      groupe = muscle;
      attend = null;
      seances[seances.length - 1].groupes.push(ligne.replace(/[\s:]+$/, ''));
    } else if (seances.length) ignorees.push(ligne);
  }

  const pleines = seances.filter((s) => s.exos.length);
  if (pleines.length > MAX_SEANCES) ignorees.push(`Séances après la ${MAX_SEANCES}e`);
  return {
    seances: pleines.slice(0, MAX_SEANCES).map((s, i) => ({ id: nouvelId('s'), nom: nommer(s.titre, s.groupes, s.exos, i + 1), exos: s.exos })),
    ignorees
  };
}
