import type { Muscle } from '../plan';
import { DOS, FACE, SILHOUETTE } from './trace-corps';

const miroir = (d: string) => {
  let i = 0;
  return d.replace(/-?\d+(\.\d+)?/g, (n) => (i++ % 2 === 0 ? String(+(200 - Number(n)).toFixed(1)) : n));
};
const entier = (d: string) => `${d} ${miroir(d)}`;
const tracer = <K extends string>(o: Record<K, string>) =>
  (Object.entries(o) as [K, string][]).map(([zone, d]) => ({ zone: zone as string, d: entier(d) }));

const silhouette = entier(SILHOUETTE);
const VUES = { face: tracer(FACE), dos: tracer(DOS) };

const ZONES: Record<Muscle, string[]> = {
  Pectoraux: ['pectoraux'], Biceps: ['biceps'], Dorsaux: ['dorsaux'], Lombaires: ['lombaires'],
  Épaules: ['epaules'], Triceps: ['triceps'], Trapèzes: ['trapezes'], 'Avant-bras': ['avantBras'],
  Cuisses: ['quadriceps', 'fessiers'], Ischios: ['ischios'], Mollets: ['mollets'], Abdominaux: ['abdos']
};

/** La vue où le muscle se voit le mieux. */
export const vueDe = (m: Muscle): 'face' | 'dos' =>
  ['Dorsaux', 'Lombaires', 'Triceps', 'Trapèzes', 'Ischios', 'Mollets'].includes(m) ? 'dos' : 'face';

type Props = {
  vue: 'face' | 'dos';
  /** Nombre de séries par muscle : plus il y en a, plus le muscle ressort. */
  muscles: [Muscle, number][];
  className?: string;
  cadre?: string;
};

export function Corps({ vue, muscles, className, cadre = '10 6 180 416' }: Props) {
  const force = new Map<string, number>();
  for (const [m, n] of muscles) for (const z of ZONES[m]) force.set(z, n >= 10 ? 1 : n >= 6 ? 0.8 : 0.55);
  return (
    <svg className={`corps ${className ?? ''}`} viewBox={cadre} role="img"
      aria-label={`Corps de ${vue}, muscles travaillés : ${muscles.map(([m]) => m).join(', ')}`}>
      <ellipse cx="100" cy="31" rx="17" ry="23" className="corps-fond" />
      <path d={silhouette} className="corps-fond" />
      {VUES[vue].map(({ zone, d }) => (
        <path key={zone} d={d} className={force.has(zone) ? 'corps-actif' : 'corps-repos'} style={force.has(zone) ? { opacity: force.get(zone) } : undefined} />
      ))}
    </svg>
  );
}
