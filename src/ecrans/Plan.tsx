import { useLayoutEffect, useRef, useState } from 'react';
import { exoDepuis } from '../catalogue';
import { BoutonSur } from '../composants/BoutonSur';
import { couleurs } from '../composants/outils';
import { decaler, duree, nombre, pasDeCharge, uniteCourte } from '../logique';
import { changer, changerSeances, planActif, useEtat } from '../magasin';
import { MAX_SEANCES, nouvelId, type Exo, type Seance } from '../plan';
import { ChoixExo } from './ChoixExo';
import { Edition } from './Edition';
import { MesPlans } from './MesPlans';

/** « 3 × 12 » ou « 15-12-10-8 » */
const repetitions = (e: Exo) => {
  const pareil = e.series.every((s) => s.reps === e.series[0].reps);
  return (pareil ? `${e.series.length} × ${e.series[0].reps}` : e.series.map((s) => s.reps).join('-')) + uniteCourte(e.unite);
};
const charges = (e: Exo) => {
  const kg = e.series.map((s) => s.kg);
  const [bas, haut] = [Math.min(...kg), Math.max(...kg)];
  return bas === haut ? nombre(haut) : `${nombre(bas)} à ${nombre(haut)}`;
};

type Vue = { type: 'liste' } | { type: 'plans' } | { type: 'ajout' } | { type: 'fiche'; exo: Exo };

export function EcranPlan({ depart }: { depart: number }) {
  const etat = useEtat();
  const { enCours, plans } = etat;
  const plan = planActif(etat);
  const [choisi, setNo] = useState(depart);
  const [vue, setVue] = useState<Vue>({ type: 'liste' });
  const [ranger, setRanger] = useState(false);
  const racine = useRef<HTMLDivElement>(null);
  const position = useRef(0);
  const no = Math.min(choisi, plan.seances.length - 1);
  const seance = plan.seances[no];

  // Une fiche s'ouvre en haut ; en la fermant on retrouve la liste où on l'avait laissée.
  useLayoutEffect(() => {
    racine.current?.closest('main')?.scrollTo(0, vue.type === 'liste' ? position.current : 0);
  }, [vue]);
  const aller = (v: Vue) => {
    if (vue.type === 'liste') position.current = racine.current?.closest('main')?.scrollTop ?? 0;
    setVue(v);
  };
  const liste = () => setVue({ type: 'liste' });

  const majSeance = (f: (s: Seance) => Seance) => changerSeances((l) => l.map((s) => (s.id === seance.id ? f(s) : s)));
  const majExos = (f: (x: Exo[]) => Exo[]) => majSeance((s) => ({ ...s, exos: f(s.exos) }));
  const majPlan = (f: (s: Seance[]) => Seance[]) =>
    changer((e) => ({ ...e, plans: e.plans.map((p) => (p.id === plan.id ? { ...p, seances: f(p.seances) } : p)) }));
  const deplacer = (i: number, sens: 1 | -1) => majExos((l) => {
    const exos = [...l];
    [exos[i], exos[i + sens]] = [exos[i + sens], exos[i]];
    return exos;
  });

  if (vue.type === 'plans') return <div ref={racine}><MesPlans fermer={() => { position.current = 0; setNo(0); liste(); }} /></div>;
  if (vue.type === 'ajout') {
    const connus = plans.flatMap((p) => p.seances.flatMap((s) => s.exos));
    return (
      <div ref={racine}>
        <ChoixExo no={no} titre="Ajouter" muscle={seance.exos[seance.exos.length - 1]?.muscle ?? 'Pectoraux'} pris={seance.exos.map((e) => e.id)} perso={connus} annuler={liste}
          choisir={(m) => {
            const exo = exoDepuis(m, connus);
            majExos((l) => [...l, exo]);
            setVue({ type: 'fiche', exo });
          }} />
      </div>
    );
  }
  if (vue.type === 'fiche') {
    const { exo } = vue;
    return (
      <div ref={racine}>
        <Edition exo={exo} no={no} pris={seance.exos.filter((e) => e.id !== exo.id).map((e) => e.id)} annuler={liste}
          actions={[{ texte: 'Enregistrer', faire: (x) => { majExos((l) => l.map((e) => (e.id === exo.id ? x : e))); liste(); } }]}
          supprimer={() => { majExos((l) => l.filter((e) => e.id !== exo.id)); liste(); }} />
      </div>
    );
  }

  const ouverte = enCours?.seanceId === seance.id;
  return (
    <div ref={racine} style={couleurs(no)}>
      <header className="plan-haut">
        <div className="seance-nav">
          <button onClick={() => aller({ type: 'plans' })}>{plan.nom}<Chevron /></button>
          <button onClick={() => setRanger(!ranger)} aria-pressed={ranger}>{ranger ? 'Terminé' : 'Réorganiser'}</button>
        </div>
        <div className="plan-choix">
          {plan.seances.map((s, i) => (
            <button key={s.id} style={couleurs(i)} aria-current={i === no ? 'page' : undefined} aria-label={`Séance ${i + 1}, ${s.nom}`} onClick={() => setNo(i)}>{i + 1}</button>
          ))}
          {plan.seances.length < MAX_SEANCES && (
            <button className="ajout" aria-label="Ajouter une séance" onClick={() => {
              majPlan((l) => [...l, { id: nouvelId('s'), nom: `Séance ${l.length + 1}`, exos: [] }]);
              setNo(plan.seances.length);
            }}>+</button>
          )}
        </div>
        <label><span className="cache">Nom de la séance</span>
          <input key={seance.id} className="plan-nom" defaultValue={seance.nom} maxLength={30} enterKeyHint="done" autoComplete="off"
            onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
            onBlur={(e) => {
              const nom = e.target.value.trim();
              if (nom) majSeance((s) => ({ ...s, nom })); else e.target.value = seance.nom;
            }} />
        </label>
      </header>
      <div className="contenu">
        {ouverte && <p className="note">Cette séance est en cours : pour changer l’exercice du moment, touche « Modifier » pendant la séance. Ici, tu prépares la prochaine.</p>}
        {seance.exos.length === 0 && <p>Cette séance est vide. Ajoute ton premier exercice.</p>}
        {seance.exos.length > 0 && !ranger && <p className="note">Touche un exercice pour le modifier ou le remplacer.</p>}
        <ul className="plan-liste">
          {seance.exos.map((e, i) => (
            <li key={e.id}>
              <button className="plan-exo" aria-label={`Modifier ${e.nom}`} onClick={() => aller({ type: 'fiche', exo: e })}>
                <b>{e.nom}</b><span>{repetitions(e)}, repos {duree(e.repos)}</span>
              </button>
              {ranger ? (
                <div className="cran">
                  <button aria-label={`Monter ${e.nom}`} disabled={i === 0} onClick={() => deplacer(i, -1)}><Fleche /></button>
                  <button aria-label={`Descendre ${e.nom}`} disabled={i === seance.exos.length - 1} onClick={() => deplacer(i, 1)}><Fleche bas /></button>
                </div>
              ) : e.materiel === 'corps' && e.series.every((s) => s.kg === 0) ? <span className="au-corps">Poids du corps</span> : (
                <div className="cran">
                  <button aria-label={`${e.nom}, enlever ${nombre(pasDeCharge(e.materiel))} kg`} onClick={() => majExos((l) => l.map((x) => (x.id === e.id ? decaler(x, -1) : x)))}>−</button>
                  <span><b>{charges(e)}</b>kg</span>
                  <button aria-label={`${e.nom}, ajouter ${nombre(pasDeCharge(e.materiel))} kg`} onClick={() => majExos((l) => l.map((x) => (x.id === e.id ? decaler(x, 1) : x)))}>+</button>
                </div>
              )}
            </li>
          ))}
        </ul>
        <button className="gros-bouton couleur" onClick={() => aller({ type: 'ajout' })}>Ajouter un exercice</button>
        {ranger && plan.seances.length > 1 && !ouverte && (
          <BoutonSur className="gros-bouton gris" confirmer={`Oui, supprimer « ${seance.nom} »`} onClick={() => { majPlan((l) => l.filter((s) => s.id !== seance.id)); setNo(0); }}>Supprimer cette séance</BoutonSur>
        )}
      </div>
    </div>
  );
}

const Trait = ({ d }: { d: string }) => (
  <svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
);
const Chevron = () => <Trait d="M3 6 L9 12 L15 6" />;
const Fleche = ({ bas = false }) => <Trait d={bas ? 'M9 3 L9 15 M4 10 L9 15 L14 10' : 'M9 15 L9 3 M4 8 L9 3 L14 8'} />;
