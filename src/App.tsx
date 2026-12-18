import { useState } from 'react';
import { Accueil } from './ecrans/Accueil';
import { EcranBilan } from './ecrans/Bilan';
import { EcranPlan } from './ecrans/Plan';
import { Progres } from './ecrans/Progres';
import { EcranReglages } from './ecrans/Reglages';
import { EcranSeance } from './ecrans/Seance';
import { useEtat } from './magasin';
import { useNouvelleVersion } from './miseAJour';

const ONGLETS = [['accueil', 'Séances'], ['progres', 'Progrès'], ['plan', 'Plan'], ['reglages', 'Réglages']] as const;
type Onglet = (typeof ONGLETS)[number][0];

export function App() {
  const { enCours, historique } = useEtat();
  const nouvelle = useNouvelleVersion();
  const [onglet, setOnglet] = useState<Onglet>('accueil');
  const [noPlan, setNoPlan] = useState(0); // séance à ouvrir dans l'onglet Plan
  const [seance, setSeance] = useState(enCours !== null); // une séance interrompue se rouvre toute seule
  const [bilan, setBilan] = useState<{ id: string; neuf: boolean } | null>(null);

  if (seance && enCours) {
    return <EcranSeance quitter={() => setSeance(false)} finir={(id) => { setSeance(false); setOnglet('accueil'); if (id) setBilan({ id, neuf: true }); }} />;
  }
  const vu = bilan && historique.find((b) => b.id === bilan.id);
  if (vu) return <EcranBilan key={vu.id} bilan={vu} neuf={bilan.neuf} fermer={() => setBilan(null)} />;

  return (
    <div className="appli">
      <main key={onglet}>
        {onglet === 'accueil' && <Accueil ouvrir={() => setSeance(true)} modifier={(no) => { setNoPlan(no); setOnglet('plan'); }} />}
        {onglet === 'progres' && <Progres ouvrirBilan={(id) => setBilan({ id, neuf: false })} />}
        {onglet === 'plan' && <EcranPlan depart={noPlan} />}
        {onglet === 'reglages' && <EcranReglages />}
      </main>
      {/* Pas dans l'onglet Plan : recharger y perdrait une modification en cours. */}
      {nouvelle && onglet !== 'plan' && <button className="maj" onClick={() => location.reload()}>Nouvelle version prête<b>Installer</b></button>}
      <nav className="onglets">
        {ONGLETS.map(([id, nom]) => (
          <button key={id} aria-current={onglet === id ? 'page' : undefined} onClick={() => { setNoPlan(0); setOnglet(id); }}>{nom}</button>
        ))}
      </nav>
    </div>
  );
}
