// Joue la sonnerie de fin de repos. Deux comportements possibles sur iPhone, au choix dans les réglages :
// - « toujours » : s'entend même en mode silencieux, mais iOS met la musique des autres applis en pause ;
// - « musique » : se mélange à la musique, mais se tait quand l'iPhone est en silencieux.
// Le type « transient », fait pour ça sur le papier, est muet sur certaines versions d'iOS (bug WebKit 264473).
//
// Une appli web installée sur iPhone peut perdre son son (verrouillage, appel, bugs d'iOS 26), et iOS
// refuse ensuite de le relancer sans un appui sur l'écran. D'où deux parades :
// - à chaque appui qui lance un compte à rebours, on repart d'un son neuf ;
// - la sonnerie est programmée dès cet appui : elle part à l'heure sans rien demander de plus au téléphone.
import { FREQUENCE, fabriquer, type Sonnerie } from './sonneries';

export type ModeSon = 'toujours' | 'musique' | 'non';
export type ReglageSon = { son: ModeSon; sonnerie: Sonnerie };

let audio: AudioContext | null = null;
/** Les sonneries programmées, avec leur heure de départ sur l'horloge du son. */
let prevues: { source: AudioBufferSourceNode; quand: number }[] = [];
const calculees = new Map<Sonnerie, Float32Array[]>();

const voies = (id: Sonnerie) => {
  let v = calculees.get(id);
  if (!v) calculees.set(id, (v = fabriquer(id)));
  return v;
};
const attendre = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Calcule la sonnerie à l'avance, pour que l'appui sur « Série terminée » reste instantané. */
export const prechauffer = (id: Sonnerie) => { setTimeout(() => voies(id)); };

/** Repart d'un son neuf. À n'appeler que pendant un appui : c'est la condition d'iOS. */
function neuf(son: ModeSon) {
  const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
  if (session) session.type = son === 'toujours' ? 'playback' : 'auto';
  void audio?.close().catch(() => {});
  prevues = [];
  audio = new AudioContext();
  void audio.resume().catch(() => {});
  return audio;
}

/**
 * Programme la sonnerie dans `secondes`. Pendant un appui (`geste`), on repart d'un son neuf ;
 * sinon (fin du chronomètre), on garde le son actuel.
 */
export function armer({ son, sonnerie }: ReglageSon, secondes: number, geste: boolean) {
  if (son === 'non') return;
  const ctx = geste || !audio || audio.state === 'closed' ? neuf(son) : audio;
  const v = voies(sonnerie);
  const tampon = ctx.createBuffer(2, v[0].length, FREQUENCE);
  v.forEach((x, i) => tampon.getChannelData(i).set(x));
  const source = ctx.createBufferSource();
  source.buffer = tampon;
  source.connect(ctx.destination);
  const quand = ctx.currentTime + Math.max(0, secondes);
  source.start(quand);
  prevues.push({ source, quand });
}

/** Annule les sonneries prévues dans plus d'une seconde (celle qui part ne se coupe pas). */
export function desarmer() {
  const t = audio?.currentTime ?? 0;
  for (const p of prevues) if (p.quand > t + 1) p.source.stop();
  prevues = prevues.filter((p) => p.quand <= t + 1);
}

/** « pret » : une sonnerie partira à l'heure. « coupe » : le téléphone a mis le son en pause. */
export function etatSon(): 'pret' | 'coupe' | 'rien' {
  if (!audio || audio.state === 'closed') return 'rien';
  if (audio.state !== 'running') return 'coupe';
  const t = audio.currentTime;
  return prevues.some((p) => p.quand > t) ? 'pret' : 'rien';
}

/** Une sonnerie programmée part en ce moment : pas besoin d'en jouer une autre. */
export function vaSonner() {
  if (audio?.state !== 'running') return false;
  const t = audio.currentTime;
  return prevues.some((p) => Math.abs(p.quand - t) < 2);
}

/** Joue la sonnerie tout de suite, sans appui (secours). Répond `false` si le téléphone a refusé. */
export async function sonner(r: ReglageSon): Promise<boolean> {
  const ctx = audio;
  if (!ctx || r.son === 'non' || ctx.state === 'closed') return false;
  if (ctx.state !== 'running') {
    await Promise.race([ctx.resume().catch(() => {}), attendre(600)]);
    if ((ctx.state as string) !== 'running') return false;
  }
  armer(r, 0, false);
  return true;
}

/** Pour l'essai dans les réglages, pendant un appui. Répond `false` si le téléphone a refusé. */
export async function essayerSon(r: ReglageSon): Promise<boolean> {
  if (r.son === 'non') return false;
  armer(r, 0, true);
  const ctx = audio!;
  await Promise.race([ctx.resume().catch(() => {}), attendre(600)]);
  return ctx.state === 'running';
}
