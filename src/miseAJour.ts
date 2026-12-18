// L'appli s'ouvre depuis la copie gardée sur le téléphone, même sans réseau.
// Ici, on remplace cette copie dès qu'une nouvelle version est en ligne.
import { useSyncExternalStore } from 'react';

declare const __VERSION__: string;
/** Date de fabrication de la version affichée. */
export const VERSION = new Date(__VERSION__);

let prete = false;
const abonnes = new Set<() => void>();

export function surveillerVersion() {
  if (!('serviceWorker' in navigator)) return;
  const copie = navigator.serviceWorker;
  let remplace = copie.controller !== null; // faux à la toute première visite : rien à remplacer
  let touche = false;
  const noter = () => { touche = true; };
  addEventListener('pointerdown', noter, true);
  addEventListener('keydown', noter, true);

  copie.addEventListener('controllerchange', () => {
    if (!remplace) { remplace = true; return; }
    // Recharger couperait la cloche d'un repos ou une modification en cours :
    // on ne le fait tout seul que si l'écran n'a pas encore été touché.
    if (!touche) return location.reload();
    prete = true;
    abonnes.forEach((a) => a());
  });

  void copie.register('./sw.js', { updateViaCache: 'none' }).then((r) => {
    // Sur iPhone, l'appli reste souvent ouverte en arrière-plan pendant des jours.
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') r.update().catch(() => { /* pas de réseau */ });
    });
  }).catch(() => { /* pas de copie possible : l'appli marche quand même en ligne */ });
}

export const useNouvelleVersion = () =>
  useSyncExternalStore((a) => { abonnes.add(a); return () => abonnes.delete(a); }, () => prete);
