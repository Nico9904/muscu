import { describe, expect, it } from 'vitest';
import { CATALOGUE, chercher } from './catalogue';
import { lireKilos, lireNotes } from './notes';
import { PLAN_DE_DEPART } from './plan';

// La note d'origine, telle qu'elle a été copiée depuis l'iPhone.
const NOTE = `Musculation
Séance Numéro 1
• Pectoraux
1. Dvp Couché ( 15-12-10-8 )-1’30
• 55 à 85 kg
2. Butterfly : ( 3x12 )-1’15
• 54+2.5 kg
3. Dvp Incliné : ( 3x10 )-1’15
• 24 kg
4. Pull Over : ( 3x10 )-1’15
• 28 kg
• Biceps
1. Tirage Barre : ( 3x12 )-1’30
• 30 kg
2. Flexion Assis : ( 12-10-8 )-1’15
• 39 à 53 kg
3. Curl Marteau : ( 3x12 )-1’
• 12 kg
• Abdominaux
1. Gainage 3 faces :( 3x45s )-30s
• PDC

Séance Numéro 2
• Dorsaux
1. Tir. Derrière ( 15-12-10-8 )-1’30
• 40 à 67 kg
2. Tir. Devant( 15-12-10-8 )-1’30
• 40 à 67 kg
3. Tir. Assis: ( 3x12 )-1’15
• 57 kg
4. Pull Over Poulie : ( 3x12 )-1’
• 28 kg
5. Tirage Bûcheron : ( 3x12 )-1’
• 18 kg
6. Lombaires : ( 3x12 )-1’
• 20 kg
• Abdominaux
1. Relevé Jamb. : ( 25-20-15 )-45s
• PDC

Séance Numéro 3
• Épaules
1. Élév. Lat. Machine : ( 3x12 )-1’15
• 46 kg
2. Dvp Militaire Mach.: ( 3x12 )-1’30
• 50 kg
3. Haltères Devant: ( 3x10 )-1’15
• 10 kg
4. Butterfly Inversé : ( 3x12 )-1’15
• 54 kg
5. Haltères Latérales : ( 3x10 )-1’15
• 10 kg
• Triceps
1. Dips : ( 3x12 )-1’15
• PDC
2. Ext. Haltère Nuque: ( 4x10)-1’30
• 26 kg
3. Ext. Poulie Corde: ( 3x12 )-1’
• 20 kg
• Abdominaux
1. Crunch Machine :( 25-20-15 )-45s
• 39 kg

Séance Numéro 4
• Jambes
1. Presse Hor. ( 15-12-10-8 )-1’30
• 85 à 145 kg
2. Squat( 15-12-10-8 )-1’30
• 70 à 100 kg
3. Leg Curle Assis: ( 3x12 )-1’15
• 54 kg
4. Banc Ishios : ( 3x12 )-1’15
• 32+2.5 +2.5kg
5. Chaise Quadri. : ( 3x12 )-1’15
• 68 kg
6. Mollets Guide: ( 3x15 )-1’
• 100 kg
7. Fentes ( 3x30pas )-1’30
• 20 kg
• Abdominaux
1. Crunch Poulie Hte. : ( 25-20-15 )-30s
• 35 Kg`;

it('cherche un exercice avec des mots abrégés', () => {
  const noms = (t: string) => chercher(t, CATALOGUE).map((x) => x.nom);
  expect(noms('dvp hal')).toEqual(['Développé couché haltères', 'Développé haltères assis']);
  expect(noms('squat')).toContain('Squat bulgare');
  expect(noms('Triceps')).toContain('Dips');
  expect(noms('élév lat')).toContain('Élévations latérales machine');
  expect(noms('')).toHaveLength(CATALOGUE.length);
  expect(noms('zumba')).toEqual([]);
});

describe('lecture des notes', () => {
  it('retrouve exactement le plan de départ à partir de la note d’origine', () => {
    const { seances, ignorees } = lireNotes(NOTE);
    expect(ignorees).toEqual([]);
    expect(seances.map((s) => s.exos)).toEqual(PLAN_DE_DEPART.map((s) => s.exos));
    expect(seances.map((s) => s.nom)).toEqual(['Pectoraux et biceps', 'Dorsaux', 'Épaules et triceps', 'Jambes']);
  });

  it('accepte une écriture plus libre', () => {
    const { seances, ignorees } = lireNotes(`Jour A : Push
Développé couché 4 x 8 - 2 min - 80 kg
- Dips lestés 3x10 1'30 10kg
Pompes diamant 3x15 45s pdc
Planche 3×60 s
Boire de l'eau`);
    expect(seances[0].nom).toBe('Push');
    expect(seances[0].exos.map((e) => [e.nom, e.materiel, e.repos, e.unite, e.series.length, e.series[0]])).toEqual([
      ['Développé couché', 'barre', 120, 'reps', 4, { reps: 8, kg: 80 }],
      ['Dips lestés', 'corps', 90, 'reps', 3, { reps: 10, kg: 10 }],
      ['Pompes diamant', 'corps', 45, 'reps', 3, { reps: 15, kg: 0 }],
      ['Planche', 'corps', 60, 's', 3, { reps: 60, kg: 0 }]
    ]);
    expect(ignorees).toEqual(["Boire de l'eau"]);
  });

  it('marche sans titre de séance et garde deux fois le même exercice', () => {
    const { seances } = lireNotes('Squat 5x5 100 kg\nSquat 3x12 60 kg');
    expect(seances.length).toBe(1);
    expect(seances[0].exos.map((e) => e.id)).toEqual(['squat', 'squat-2']);
  });

  it('ne plante pas sur un texte quelconque', () => {
    expect(lireNotes('').seances).toEqual([]);
    expect(lireNotes('Acheter du pain\n3 oeufs').seances).toEqual([]);
  });

  it('lit les charges', () => {
    expect(lireKilos('55 à 85 kg', 4)).toEqual([55, 65, 75, 85]);
    expect(lireKilos('32+2.5 +2.5kg', 2)).toEqual([37, 37]);
    expect(lireKilos('60-70-80', 4)).toEqual([60, 70, 80, 80]);
    expect(lireKilos('12,5 kg', 1)).toEqual([12.5]);
  });
});
