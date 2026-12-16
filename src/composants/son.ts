// Joue la sonnerie de fin de repos. Deux comportements possibles sur iPhone, au choix dans les réglages :
// - « toujours » : s'entend même en mode silencieux, mais iOS met la musique des autres applis en pause ;
// - « musique » : se mélange à la musique, mais se tait quand l'iPhone est en silencieux.
// Le type « transient », fait pour ça sur le papier, est muet sur certaines versions d'iOS (bug WebKit 264473).
import { FREQUENCE, fabriquer, type Sonnerie } from './sonneries';

export type ModeSon = 'toujours' | 'musique' | 'non';
export type ReglageSon = { son: ModeSon; sonnerie: Sonnerie };

let audio: AudioContext | null = null;
let enCours: AudioBufferSourceNode | null = null;
const pretes = new Map<Sonnerie, AudioBuffer>();

function charger(ctx: AudioContext, id: Sonnerie) {
  let b = pretes.get(id);
  if (!b) {
    const voies = fabriquer(id);
    b = ctx.createBuffer(2, voies[0].length, FREQUENCE);
    voies.forEach((v, i) => b!.getChannelData(i).set(v));
    pretes.set(id, b);
  }
  return b;
}

/** iOS n'autorise le son qu'après un appui : à appeler dans chaque bouton qui lance un compte à rebours. */
export function preparerSon({ son, sonnerie }: ReglageSon) {
  if (son === 'non') return;
  const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
  if (session) session.type = son === 'toujours' ? 'playback' : 'auto';
  if (!audio) {
    audio = new AudioContext();
    // Après un appel ou un passage dans une autre appli, iOS laisse le son en pause.
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') void audio?.resume().catch(() => {}); });
  }
  if (audio.state !== 'running') void audio.resume().catch(() => {});
  // Calculée d'avance, pour partir pile à la fin du repos.
  const ctx = audio;
  setTimeout(() => charger(ctx, sonnerie));
}

/** Joue la sonnerie choisie. Répond `false` si le téléphone a refusé. */
export async function sonner({ son, sonnerie }: ReglageSon): Promise<boolean> {
  const ctx = audio;
  if (!ctx || son === 'non') return false;
  if (ctx.state !== 'running') {
    await Promise.race([ctx.resume().catch(() => {}), new Promise((r) => setTimeout(r, 600))]);
    if ((ctx.state as string) !== 'running') return false;
  }
  enCours?.stop();
  enCours = ctx.createBufferSource();
  enCours.buffer = charger(ctx, sonnerie);
  enCours.connect(ctx.destination);
  enCours.start();
  return true;
}
