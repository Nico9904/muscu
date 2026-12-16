import { useState } from 'react';
import { COULEUR_DISQUE } from '../composants/Charge';
import { couleurs } from '../composants/outils';
import { dateCourte, disquesParCote, meilleure, nombre, pluriel, uniteCourte, type Bilan } from '../logique';
import { planActif, useEtat } from '../magasin';
import { barreDe } from '../plan';

const SEMAINES = 5;
const lundi = (t: number) => {
  const d = new Date(t);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d;
};
const cle = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;

export function Progres({ ouvrirBilan }: { ouvrirBilan: (id: string) => void }) {
  const etat = useEtat();
  const { historique, reglages } = etat;
  const plan = planActif(etat).seances;
  const faits = new Map<string, string>();
  for (const b of historique) for (const e of b.exos) faits.set(e.exoId, e.nom);
  const [choix, setChoix] = useState<string | null>(null);
  const exoId = choix && faits.has(choix) ? choix : historique[historique.length - 1]?.exos[0]?.exoId;

  if (!exoId) {
    return (
      <section className="progres-haut vide" style={couleurs(2)}>
        <h1>Tes progrès</h1>
        <p>Termine une première séance : tes charges, tes records et ton calendrier s’afficheront ici.</p>
        <div className="exemple" aria-hidden="true">{[40, 48, 48, 58, 66, 66, 78, 92].map((h, i) => <i key={i} style={{ height: `${h}%` }} />)}</div>
      </section>
    );
  }

  const points = historique.flatMap((b) => b.exos.filter((e) => e.exoId === exoId).map((e) => ({ t: b.fin, e, v: meilleure(e) })));
  const vus = points.slice(-8);
  const dernier = vus[vus.length - 1];
  const enKg = dernier.e.series.some((s) => s.kg > 0);
  const unite = enKg ? ' kg' : uniteCourte(dernier.e.unite) || ' reps';
  const barre = enKg && vus.every((p) => p.e.materiel === 'barre');
  const haut = Math.max(...vus.map((p) => p.v));
  const hautDisques = Math.max(1, ...vus.map((p) => (p.v - barreDe(p.e)) / 2));
  const ecart = dernier.v - vus[0].v;
  const horsPlan = [...faits].filter(([id]) => !plan.some((s) => s.exos.some((e) => e.id === id)));

  return (
    <div style={couleurs(2)}>
      <section className="progres-haut">
        <label><span className="cache">Exercice</span>
          <select value={exoId} onChange={(e) => setChoix(e.target.value)}>
            {plan.map((s) => {
              const ici = s.exos.filter((e) => faits.has(e.id));
              return ici.length > 0 && <optgroup key={s.id} label={s.nom}>{ici.map((e) => <option key={e.id} value={e.id}>{e.nom}</option>)}</optgroup>;
            })}
            {horsPlan.length > 0 && <optgroup label="Anciens exercices">{horsPlan.map(([id, nom]) => <option key={id} value={id}>{nom}</option>)}</optgroup>}
          </select>
        </label>
        <h1>{nombre(dernier.v)}{unite}</h1>
        <p>{vus.length < 2 ? 'Première mesure' : ecart === 0 ? `Stable sur ${vus.length} séances` : `${nombre(Math.abs(ecart))}${unite} de ${ecart > 0 ? 'plus' : 'moins'} en ${vus.length} séances`}</p>
        <div className="colonnes" role="img" aria-label={vus.map((p) => `${dateCourte(p.t)} : ${nombre(p.v)}${unite}`).join(', ')}>
          {vus.map((p) => (
            <div key={p.t}>
              <span>{nombre(p.v)}</span>
              <div>{barre
                ? <Disques kg={p.v} barre={barreDe(p.e)} dispo={reglages.disques} haut={hautDisques} />
                : <i style={{ height: `${(p.v / haut) * 100}%` }} />}</div>
            </div>
          ))}
        </div>
        <div className="axe">
          <span>{dateCourte(vus[0].t)}</span>
          <span>{barre ? 'Disques par côté' : enKg ? 'Charge maximale' : 'Meilleure série'}</span>
          <span>{vus.length > 1 && dateCourte(dernier.t)}</span>
        </div>
      </section>
      <Calendrier historique={historique} ouvrir={ouvrirBilan} />
    </div>
  );
}

function Disques({ kg, barre, dispo, haut }: { kg: number; barre: number; dispo: number[]; haut: number }) {
  return disquesParCote(kg, barre, dispo).disques.reverse().map((d, i) => (
    <i key={i} style={{ height: `${(d / haut) * 100}%`, background: COULEUR_DISQUE[d].c }} className={d === 5 || d === 15 ? 'borde' : undefined} />
  ));
}

function Calendrier({ historique, ouvrir }: { historique: Bilan[]; ouvrir: (id: string) => void }) {
  const debut = lundi(Date.now());
  debut.setDate(debut.getDate() - 7 * (SEMAINES - 1));
  const recents = historique.filter((b) => b.fin >= debut.getTime());
  const parJour = new Map(recents.map((b) => [cle(new Date(b.fin)), b]));
  const aujourdhui = cle(new Date());
  return (
    <section className="contenu">
      <h2>{pluriel(recents.length, 'séance')} en {SEMAINES} semaines</h2>
      <div className="calendrier">
        <span />{['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((j, i) => <span key={i}>{j}</span>)}
        {Array.from({ length: SEMAINES }, (_, s) => {
          const jours = Array.from({ length: 7 }, (_, j) => {
            const d = new Date(debut);
            d.setDate(d.getDate() + s * 7 + j);
            return d;
          });
          return [
            <span key={`s${s}`} className="semaine">{dateCourte(jours[0].getTime())}</span>,
            ...jours.map((d) => {
              const b = parJour.get(cle(d));
              if (!b) return <i key={+d} className={cle(d) === aujourdhui ? 'rien aujourdhui' : 'rien'} />;
              return <button key={+d} className="jeton" style={couleurs(b.no)} aria-label={`${b.nom}, ${dateCourte(b.fin)}`} onClick={() => ouvrir(b.id)}>{b.no + 1}</button>;
            })
          ];
        })}
      </div>
      <p className="note">Touche un jour pour revoir la séance.</p>
    </section>
  );
}
