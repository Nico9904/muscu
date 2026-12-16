import { useState } from 'react';
import { BoutonSur } from '../composants/BoutonSur';
import { couleurs } from '../composants/outils';
import { pluriel } from '../logique';
import { changer, planActif, useEtat } from '../magasin';
import { lireNotes } from '../notes';
import { nouvelId, type Plan, type Seance } from '../plan';

const resume = (s: Seance[]) => `${pluriel(s.length, 'séance')}, ${pluriel(s.reduce((n, x) => n + x.exos.length, 0), 'exercice')}`;

/** Choisir, créer, dupliquer ou supprimer un plan d'entraînement. `fermer` ramène au plan affiché. */
export function MesPlans({ fermer }: { fermer: () => void }) {
  const etat = useEtat();
  const { plans, enCours } = etat;
  const actif = planActif(etat);
  const [coller, setColler] = useState(false);
  const occupe = enCours !== null;

  const ajouter = (nom: string, seances: Seance[]) => {
    const p: Plan = { id: nouvelId('p'), nom, seances };
    changer((e) => ({ ...e, plans: [...e.plans, p], actif: p.id }));
    fermer();
  };
  const nomLibre = (base: string) => {
    let nom = base;
    for (let i = 2; plans.some((p) => p.nom === nom); i++) nom = `${base} ${i}`;
    return nom;
  };

  if (coller) return <Coller annuler={() => setColler(false)} creer={(s) => ajouter(nomLibre('Nouveau plan'), s)} />;

  return (
    <div>
      <header className="plan-haut">
        <div className="seance-nav"><button onClick={fermer}>Retour</button></div>
        <h1>Mes plans</h1>
      </header>
      <div className="contenu">
        {occupe && <p className="note">Finis ta séance en cours pour pouvoir changer de plan.</p>}
        <ul className="plans">
          {plans.map((p) => (
            <li key={p.id} className={p === actif ? 'actif' : undefined}>
              <label><span className="cache">Nom du plan</span>
                <input defaultValue={p.nom} maxLength={30} enterKeyHint="done" autoComplete="off"
                  onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
                  onBlur={(e) => {
                    const nom = e.target.value.trim();
                    if (nom) changer((s) => ({ ...s, plans: s.plans.map((x) => (x.id === p.id ? { ...x, nom } : x)) })); else e.target.value = p.nom;
                  }} /></label>
              <p>{resume(p.seances)}{p === actif && ', plan actuel'}</p>
              {p !== actif && (
                <div className="rangee">
                  <button className="petit-bouton noir" disabled={occupe} onClick={() => { changer((e) => ({ ...e, actif: p.id })); fermer(); }}>Utiliser</button>
                  <BoutonSur className="petit-bouton" confirmer="Oui, supprimer" onClick={() => changer((e) => ({ ...e, plans: e.plans.filter((x) => x.id !== p.id) }))}>Supprimer</BoutonSur>
                </div>
              )}
            </li>
          ))}
        </ul>
        <h2>Nouveau plan</h2>
        <p className="note">Tes plans et ton historique sont conservés : tu peux revenir à l’ancien quand tu veux.</p>
        <button className="gros-bouton noir" disabled={occupe} onClick={() => setColler(true)}>Coller depuis mes notes</button>
        <button className="gros-bouton gris" disabled={occupe}
          onClick={() => ajouter(nomLibre(`${actif.nom}, copie`.slice(0, 26)), actif.seances.map((s) => ({ ...s, id: nouvelId('s') })))}>Copier le plan actuel</button>
        <button className="gros-bouton gris" disabled={occupe} onClick={() => ajouter(nomLibre('Nouveau plan'), [{ id: nouvelId('s'), nom: 'Séance 1', exos: [] }])}>Partir de zéro</button>
      </div>
    </div>
  );
}

const EXEMPLE = 'Séance 1\nPectoraux\nDvp couché (15-12-10-8) - 1\'30\n55 à 85 kg\nButterfly (3x12) - 1\'15\n54 kg';

function Coller({ annuler, creer }: { annuler: () => void; creer: (s: Seance[]) => void }) {
  const [texte, setTexte] = useState('');
  const { seances, ignorees } = lireNotes(texte);
  return (
    <div>
      <header className="plan-haut">
        <div className="seance-nav"><button onClick={annuler}>Retour</button></div>
        <h1>Coller mes notes</h1>
      </header>
      <div className="contenu">
        <label className="coller"><span>Écris ou colle ton plan comme dans tes notes :</span>
          <textarea value={texte} rows={8} placeholder={EXEMPLE} spellCheck={false} autoCapitalize="off" autoComplete="off" onChange={(e) => setTexte(e.target.value)} /></label>
        {seances.length > 0 && (
          <section>
            <h2>{resume(seances)}</h2>
            <ul className="apercu">
              {seances.map((s, i) => <li key={i} style={couleurs(i)}><b>{i + 1}</b><div><strong>{s.nom}</strong><p>{s.exos.map((e) => e.nom).join(', ')}</p></div></li>)}
            </ul>
          </section>
        )}
        {ignorees.length > 0 && <p className="note">Lignes non comprises : {ignorees.map((l) => `« ${l} »`).join(', ')}. Tu pourras compléter à la main ensuite.</p>}
        {texte.trim() !== '' && seances.length === 0 && <p>Je ne reconnais pas encore d’exercice. Il faut au moins un nom et des séries, par exemple « Squat 4x10 ».</p>}
        <button className="gros-bouton noir" disabled={!seances.length} onClick={() => creer(seances)}>Créer ce plan</button>
      </div>
    </div>
  );
}
