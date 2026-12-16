import { useEffect, useState, type CSSProperties } from 'react';

// Une couleur de disque par séance : fond, ton profond, encre.
const PALETTE = [
  { c: '#C8102E', d: '#8F0A20', e: '#fff', haut: 'transparent' },
  { c: '#0B4EA2', d: '#07366F', e: '#fff', haut: 'transparent' },
  { c: '#F5BC0A', d: '#B98A00', e: '#111', haut: '#6B5000' },
  { c: '#17793F', d: '#0E5229', e: '#fff', haut: 'transparent' },
  { c: '#3A3D40', d: '#191B1C', e: '#fff', haut: 'transparent' },
  { c: '#A3470B', d: '#6E2E04', e: '#fff', haut: 'transparent' }
];
/** Variables CSS de la séance n° i (0 pour la première). */
export const couleurs = (i: number) => {
  const p = PALETTE[Math.max(0, i) % PALETTE.length];
  return { '--c': p.c, '--d': p.d, '--e': p.e, '--haut': p.haut } as CSSProperties;
};

/** L'heure, rafraîchie tant que c'est utile (comptes à rebours). */
export function useMaintenant(actif: boolean) {
  const [t, setT] = useState(Date.now);
  useEffect(() => {
    if (!actif) return;
    const maj = () => setT(Date.now());
    maj();
    const i = setInterval(maj, 200);
    return () => clearInterval(i);
  }, [actif]);
  return t;
}

/** Garde l'écran allumé pendant la séance. iOS relâche le verrou quand on quitte l'appli : on le redemande au retour. */
export function useEcranAllume() {
  useEffect(() => {
    if (!('wakeLock' in navigator)) return;
    let verrou: WakeLockSentinel | null = null;
    let fini = false;
    const demander = async () => {
      if (document.visibilityState !== 'visible') return;
      try {
        const v = await navigator.wakeLock.request('screen');
        if (fini) void v.release(); else verrou = v;
      } catch { /* refusé (batterie faible) : la séance continue sans */ }
    };
    void demander();
    document.addEventListener('visibilitychange', demander);
    return () => {
      fini = true;
      document.removeEventListener('visibilitychange', demander);
      void verrou?.release();
    };
  }, []);
}
