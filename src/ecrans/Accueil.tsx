import { useState } from 'react';
import { Corps } from '../composants/Corps';
import { Disque } from '../composants/Disque';
import { couleurs } from '../composants/outils';
import { demarrer, dureeEstimee, nbSeries, pluriel, prochaineSeance, seriesParMuscle } from '../logique';
import { changer, planActif, useEtat } from '../magasin';

const surIphone = /iPhone|iPad/.test(navigator.userAgent);
const installee = matchMedia('(display-mode: standalone)').matches;

export function Accueil({ ouvrir, modifier }: { ouvrir: () => void; modifier: (no: number) => void }) {
  const etat = useEtat();
  const { historique, enCours } = etat;
  const plan = planActif(etat).seances;
  const prochaine = prochaineSeance(plan, historique);
  const [choix, setChoix] = useState<string | null>(null);
  const seance = plan.find((s) => s.id === (enCours?.seanceId ?? choix)) ?? prochaine;
  const no = plan.indexOf(seance);
  const muscles = seriesParMuscle(seance.exos);

  const commencer = () => {
    if (!enCours) changer((e) => ({ ...e, enCours: demarrer(seance, Date.now(), no) }));
    ouvrir();
  };

  return (
    <div className="accueil">
      <section className="une" style={couleurs(no)}>
        <p className="sur">{enCours ? 'Séance en cours' : seance === prochaine ? 'Prochaine séance' : `Séance ${no + 1}`}</p>
        <h1>{seance.nom}</h1>
        <div className="une-corps">
          <Corps vue="face" muscles={muscles} />
          <Corps vue="dos" muscles={muscles} />
        </div>
        <ul className="une-muscles">{muscles.map(([m, n]) => <li key={m}><b>{pluriel(n, 'série')}</b>{m === 'Abdominaux' ? 'Abdos' : m}</li>)}</ul>
        <div className="une-detail">
          {seance.exos.length ? (
            <>
              <p>{pluriel(seance.exos.length, 'exercice')}, {pluriel(nbSeries(seance), 'série')},<br />environ {dureeEstimee(seance)} min</p>
              <button onClick={() => modifier(no)}>Modifier</button>
            </>
          ) : <p>Cette séance est encore vide.</p>}
        </div>
        {surIphone && !installee && (
          <p className="astuce">Installe d’abord l’appli : bouton Partager de Safari, puis « Sur l’écran d’accueil ». Ton historique restera dans l’appli installée.</p>
        )}
        {seance.exos.length || enCours
          ? <button className="gros-bouton clair" onClick={commencer}>{enCours ? 'Reprendre' : 'Commencer'}</button>
          : <button className="gros-bouton clair" onClick={() => modifier(no)}>Remplir cette séance</button>}
      </section>
      {plan.map((s, i) => s !== seance && (
        <button key={s.id} className="bande" style={couleurs(i)} disabled={enCours !== null} onClick={() => setChoix(s.id)}>
          <Disque />
          <span className="bande-nom">{s.nom}</span>
          <span>{pluriel(s.exos.length, 'exercice')}, {pluriel(nbSeries(s), 'série')}</span>
        </button>
      ))}
    </div>
  );
}
