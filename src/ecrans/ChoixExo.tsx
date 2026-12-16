import { useState } from 'react';
import { CATALOGUE, chercher, cleNom, identifiant, materielProbable, reconnaitre, type Modele } from '../catalogue';
import { couleurs } from '../composants/outils';
import { MUSCLES, type Muscle } from '../plan';

type Props = {
  no: number;
  titre: string;
  /** Muscle montré en premier. */
  muscle: Muscle;
  /** Exercices déjà dans la séance : on ne les propose pas. */
  pris: string[];
  /** Exercices créés par l'utilisateur dans ses plans. */
  perso: Modele[];
  choisir: (m: Modele) => void;
  annuler: () => void;
};

export function ChoixExo({ no, titre, muscle, pris, perso, choisir, annuler }: Props) {
  const [texte, setTexte] = useState('');
  const connus = new Set(CATALOGUE.map((m) => m.id));
  const tous = [...CATALOGUE, ...perso.filter((p) => !connus.has(p.id))].filter((m) => !pris.includes(m.id));
  const trouves = chercher(texte, tous);
  const ordre = [muscle, ...MUSCLES.filter((x) => x !== muscle)];
  const nom = texte.trim();
  const exact = reconnaitre(nom) ?? tous.find((m) => cleNom(m.nom) === cleNom(nom));

  return (
    <div style={couleurs(no)}>
      <header className="plan-haut">
        <div className="seance-nav"><button onClick={annuler}>Annuler</button></div>
        <h1>{titre}</h1>
        <label><span className="cache">Chercher un exercice</span>
          <input className="recherche" type="search" placeholder="Chercher ou écrire un nom" autoComplete="off" enterKeyHint="search" maxLength={40} value={texte}
            onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }} onChange={(e) => setTexte(e.target.value)} /></label>
      </header>
      <div className="contenu">
        {ordre.map((m) => {
          const ici = trouves.filter((x) => x.muscle === m);
          return ici.length > 0 && (
            <section key={m}>
              <h2>{m}</h2>
              <ul className="choix-liste">{ici.map((x) => <li key={x.id}><button onClick={() => choisir(x)}>{x.nom}</button></li>)}</ul>
            </section>
          );
        })}
        {nom && !exact && (
          <button className="petit-bouton creer" onClick={() => choisir({ id: identifiant(nom, pris), nom, muscle, materiel: materielProbable(nom), unite: 'reps' })}>Créer « {nom} »</button>
        )}
        {trouves.length === 0 && !nom && <p className="note">Tous les exercices sont déjà dans la séance.</p>}
      </div>
    </div>
  );
}
