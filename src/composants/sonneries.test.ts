import { describe, expect, it } from 'vitest';
import { FREQUENCE, SONNERIES, fabriquer, force, type Sonnerie } from './sonneries';

const pic = (v: Float32Array) => v.reduce((m, x) => Math.max(m, Math.abs(x)), 0);

describe.each(Object.keys(SONNERIES) as Sonnerie[])('sonnerie %s', (id) => {
  const [gauche, droite] = fabriquer(id);
  it('ne sature pas et part tout de suite', () => {
    for (const v of [gauche, droite]) {
      expect(v.every(Number.isFinite)).toBe(true);
      expect(pic(v)).toBeLessThanOrEqual(0.95);
      expect(pic(v)).toBeGreaterThan(0.4);
    }
    expect(pic(gauche.subarray(0, 0.05 * FREQUENCE))).toBeGreaterThan(0.1);
  });
  it('dure moins de 4 s et finit sans claquer', () => {
    expect(gauche.length / FREQUENCE).toBeLessThan(4);
    expect(pic(gauche.subarray(-50))).toBeLessThan(0.002);
  });
  it('est aussi forte que les autres', () => {
    expect(force(gauche)).toBeGreaterThan(0.2);
    expect(force(gauche)).toBeLessThan(0.3);
  });
});
