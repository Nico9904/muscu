// Les sonneries de fin de repos, calculées par l'appli : aucun fichier à télécharger, donc elles marchent hors ligne.
// Principe : un objet frappé sonne comme une somme de notes pures (ses « partiels ») qui s'éteignent chacune à sa vitesse.

export const SONNERIES = {
  cloche: 'Cloche de ring',
  carillon: 'Carillon',
  marimba: 'Marimba',
  gong: 'Gong',
  sifflet: 'Sifflet',
  fonte: 'Disques en fonte'
} as const;
export type Sonnerie = keyof typeof SONNERIES;

export const FREQUENCE = 44100;
const DEUX_PI = 2 * Math.PI;

/** Hasard reproductible : une sonnerie est toujours exactement la même. */
function hasard(graine: number) {
  let a = graine;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** [fréquence en Hz, force, temps d'extinction en s, temps de montée en s] */
type Partiel = [number, number, number, number?];

function frapper(son: Float32Array, t: number, force: number, partiels: Partiel[]) {
  const debut = Math.round(t * FREQUENCE);
  for (const [f, a, extinction, montee = 0.0015] of partiels) {
    const pas = (DEUX_PI * f) / FREQUENCE;
    const chute = Math.exp(-6.91 / (extinction * FREQUENCE)); // -60 dB au bout du temps d'extinction
    const fin = Math.min(son.length - debut, Math.ceil(extinction * 1.2 * FREQUENCE));
    let e = a * force;
    for (let n = 0; n < fin; n++) {
      son[debut + n] += e * Math.min(1, n / (montee * FREQUENCE)) * Math.sin(pas * n);
      e *= chute;
    }
  }
}

/** Le choc lui-même : un souffle très court, centré sur une fréquence. */
function choc(son: Float32Array, t: number, force: number, f: number, duree: number, alea: () => number) {
  const debut = Math.round(t * FREQUENCE);
  const n = Math.min(son.length - debut, Math.ceil(duree * FREQUENCE));
  const g = Math.tan((Math.PI * f) / FREQUENCE); // filtre passe-bande
  const k = 1 / 1.2;
  const a = 1 / (1 + g * (g + k));
  let z1 = 0, z2 = 0;
  for (let i = 0; i < n; i++) {
    const x = alea() * 2 - 1;
    const v3 = x - z2;
    const v1 = a * z1 + a * g * v3;
    const v2 = z2 + g * v1;
    z1 = 2 * v1 - z1;
    z2 = 2 * v2 - z2;
    son[debut + i] += force * v1 * (1 - i / n) ** 2;
  }
}

function sifflet(son: Float32Array, t: number, duree: number, alea: () => number) {
  const debut = Math.round(t * FREQUENCE);
  const n = Math.round(duree * FREQUENCE);
  let p1 = 0, p2 = 0, souffle = 0;
  for (let i = 0; i < n; i++) {
    const s = i / FREQUENCE;
    const enveloppe = Math.min(1, s / 0.02, (duree - s) / 0.05);
    const bille = 0.5 + 0.5 * Math.sin(DEUX_PI * 34 * s); // la bille qui roule dans le sifflet
    p1 += (DEUX_PI * (2640 + 70 * bille)) / FREQUENCE;
    p2 += (DEUX_PI * (2980 + 50 * bille)) / FREQUENCE;
    souffle += 0.5 * (alea() * 2 - 1 - souffle);
    son[debut + i] += enveloppe * (0.45 + 0.55 * bille) * (Math.sin(p1) + 0.55 * Math.sin(p2) + 0.12 * Math.sin(2 * p1) + 0.3 * souffle);
  }
}

const CLOCHE: Partiel[] = [[640, 0.45, 1.9], [1060, 1, 1.7], [1063.5, 0.7, 1.7], [1735, 0.55, 1.1], [1741, 0.3, 1.1], [2540, 0.42, 0.75], [3480, 0.28, 0.5], [4560, 0.16, 0.32], [5800, 0.08, 0.2]];
const FONTE: Partiel[] = [[512, 0.6, 0.5], [771, 1, 0.55], [1193, 0.8, 0.45], [1642, 0.7, 0.38], [2317, 0.55, 0.3], [3121, 0.4, 0.22], [4187, 0.26, 0.15], [5630, 0.15, 0.1]];
const lame = (f: number): Partiel[] => [[f, 1, 1.5, 0.003], [f * 1.002, 0.4, 1.5, 0.003], [f * 2.756, 0.28, 0.55], [f * 5.404, 0.08, 0.2]];
const bois = (f: number): Partiel[] => [[f, 1, 0.6, 0.002], [f / 2, 0.25, 0.5, 0.003], [f * 3.93, 0.3, 0.16], [f * 9.2, 0.07, 0.06]];
const plus = (p: Partiel[], k: number): Partiel[] => p.map(([f, a, d, m]) => [f * k, a, d, m]);

type Recette = { duree: number; salle: number; jouer: (s: Float32Array, alea: () => number) => void };
const RECETTES: Record<Sonnerie, Recette> = {
  // Le « ding ding ding » du début de round.
  cloche: {
    duree: 2.3, salle: 0.16, jouer: (s, alea) => [0, 0.23, 0.46].forEach((t, i) => {
      choc(s, t, 0.5, 3800, 0.012, alea);
      frapper(s, t, i === 2 ? 1 : 0.8, CLOCHE);
    })
  },
  carillon: {
    duree: 2.2, salle: 0.28, jouer: (s) => [659.3, 987.8, 1318.5].forEach((f, i) => frapper(s, i * 0.15, i === 2 ? 1 : 0.75, lame(f)))
  },
  // « ta-ta-ta-tam »
  marimba: {
    duree: 1.5, salle: 0.2, jouer: (s, alea) => {
      [[0, 784, 0.7], [0.13, 784, 0.7], [0.26, 784, 0.8], [0.42, 1046.5, 1], [0.42, 659.3, 0.6]].forEach(([t, f, a]) => {
        choc(s, t, 0.12, 2200, 0.008, alea);
        frapper(s, t, a, bois(f));
      });
    }
  },
  gong: {
    duree: 3.4, salle: 0.2, jouer: (s, alea) => {
      const nappe = Array.from({ length: 34 }, (_, i): Partiel => {
        const f = 330 * (1 + i * 0.3 + alea() * 0.55);
        return [f, 0.9 / (1 + i * 0.09), 3 / (1 + i * 0.07), 0.008 + 0.005 * i]; // les aigus arrivent après le coup
      });
      frapper(s, 0, 1, [[196, 0.5, 3.4, 0.004], [197.4, 0.3, 3.4, 0.004], [293, 0.6, 3.2, 0.004], [466, 1, 3, 0.004], [468.2, 0.6, 3, 0.004], ...nappe]);
      choc(s, 0, 0.8, 600, 0.04, alea);
    }
  },
  sifflet: {
    duree: 1.15, salle: 0.14, jouer: (s, alea) => { sifflet(s, 0, 0.17, alea); sifflet(s, 0.26, 0.6, alea); }
  },
  fonte: {
    duree: 1.4, salle: 0.2, jouer: (s, alea) => {
      [[0, 0.7, 1], [0.21, 1, 1.06], [0.3, 0.22, 1.1], [0.36, 0.12, 1.08]].forEach(([t, a, k]) => {
        choc(s, t, a * 1.4, 2600, 0.025, alea);
        frapper(s, t, a, plus(FONTE, k));
      });
    }
  }
};

/** L'écho d'une pièce : le même son renvoyé par plusieurs murs, un peu différemment à gauche et à droite. */
function resonner(sec: Float32Array, dose: number, murs: number[]) {
  const out = new Float32Array(sec.length);
  for (const mur of murs) {
    const d = Math.round(mur * FREQUENCE);
    const boucle = new Float32Array(sec.length);
    let sourd = 0;
    for (let i = 0; i < sec.length; i++) {
      const retour = i >= d ? boucle[i - d] : 0;
      sourd += 0.45 * (retour - sourd); // les murs absorbent les aigus
      boucle[i] = sec[i] + 0.7 * sourd;
      out[i] += (dose / murs.length) * retour * 2;
    }
  }
  for (let i = 0; i < sec.length; i++) out[i] += sec[i];
  return out;
}

/** Force ressentie : le passage de 60 ms le plus fort, sans les graves qu'un téléphone rend mal. */
export function force(son: Float32Array) {
  const bloc = Math.round(0.06 * FREQUENCE);
  let grave = 0, somme = 0, max = 0;
  for (let i = 0; i < son.length; i++) {
    grave += 0.055 * (son[i] - grave); // coupe sous 400 Hz environ
    somme += (son[i] - grave) ** 2;
    if ((i + 1) % bloc === 0) {
      max = Math.max(max, somme / bloc);
      somme = 0;
    }
  }
  return Math.sqrt(max);
}

/** Calcule une sonnerie : deux voies, prêtes à jouer, toutes au même volume ressenti. */
export function fabriquer(id: Sonnerie): [Float32Array, Float32Array] {
  const { duree, salle, jouer } = RECETTES[id];
  const sec = new Float32Array(Math.round(duree * FREQUENCE));
  jouer(sec, hasard(7));
  const voies = [resonner(sec, salle, [0.0297, 0.0371, 0.0411, 0.0437]), resonner(sec, salle, [0.0313, 0.0353, 0.0427, 0.0449])] as [Float32Array, Float32Array];
  const gain = 0.28 / force(voies[0]);
  const fondu = 0.12 * FREQUENCE;
  for (const v of voies) for (let i = 0; i < v.length; i++) v[i] = 0.95 * Math.tanh(v[i] * gain) * Math.min(1, (v.length - 1 - i) / fondu);
  return voies;
}
