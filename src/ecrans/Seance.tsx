import { useEffect, useRef, useState } from 'react';
import { BoutonSur } from '../composants/BoutonSur';
import { Charge } from '../composants/Charge';
import { ChoixBarre } from '../composants/ChoixBarre';
import { Nombre } from '../composants/Nombre';
import { couleurs, useEcranAllume, useMaintenant } from '../composants/outils';
import { preparerSon, sonner } from '../composants/son';
import {
  PREPARATION, aFaire, annulerSerie, avecBarre, changerBarre, chargeMini, derniereFois, duree, minutes, nombre, pasDeCharge, pluriel, regler, remplacerExo, reporterCharges, serieTexte,
  terminer, uniteCourte, validerSerie, type ChoixDeBarre, type Compteur, type EnCours
} from '../logique';
import { changer, changerEnCours, changerSeances, lire, useEtat } from '../magasin';
import { UNITES, barreDe, type Exo, type Serie } from '../plan';
import { Edition } from './Edition';

const aLaBarre = (e: Exo) => e.materiel === 'barre' || e.materiel === 'fixe';

type Props = { quitter: () => void; finir: (bilanId: string | null) => void };

export function EcranSeance({ quitter, finir }: Props) {
  const { enCours, historique, reglages } = useEtat();
  const ec = enCours!;
  const [liste, setListe] = useState(false);
  const [edition, setEdition] = useState(false);
  const [choixBarre, setChoixBarre] = useState(false);
  useEcranAllume();

  const { exo, series } = ec.exos[ec.e];
  const serie = series[ec.s];
  const auCorps = exo.materiel === 'corps' && serie.kg === 0;
  const avant = derniereFois(exo.id, historique);
  const changerSerie = (p: Partial<Serie>) => changerEnCours((x) => regler(x, p));

  const cloturer = () => {
    const bilan = terminer(lire().enCours!, Date.now());
    changer((e) => ({
      ...e, enCours: null,
      ...(bilan ? { historique: [...e.historique, bilan], plans: e.plans.map((p) => ({ ...p, seances: reporterCharges(p.seances, e.enCours!) })) } : {})
    }));
    finir(bilan?.id ?? null);
  };
  const valider = () => {
    preparerSon(reglages);
    changerEnCours((x) => validerSerie(x, Date.now()));
    if (!aFaire(lire().enCours!)) cloturer();
  };
  const agir = () => {
    if (exo.unite !== 's') return valider();
    preparerSon(reglages);
    changerEnCours((x) => ({ ...x, chrono: { fin: Date.now() + (PREPARATION + serie.reps) * 1000, total: serie.reps } }));
  };

  const pasReps = exo.unite === 's' ? 5 : 1;
  const pasKg = pasDeCharge(exo.materiel);
  const monter = (sens: 1 | -1) => auCorps
    ? changerSerie({ reps: Math.max(1, serie.reps + sens * pasReps) })
    : changerSerie({ kg: Math.max(Math.min(chargeMini(exo), serie.kg), serie.kg + sens * pasKg) });
  // La barre appartient à l'exercice : on la retient aussi dans le plan.
  const prendreBarre = (choix: ChoixDeBarre) => {
    changerEnCours((x) => changerBarre(x, choix));
    changerSeances((l) => l.map((s) => (s.id === ec.seanceId ? { ...s, exos: s.exos.map((y) => (y.id === exo.id ? avecBarre(y, choix) : y)) } : s)));
  };

  if (edition) {
    const changerExo = (x: Exo, garder: boolean) => {
      changerEnCours((c) => remplacerExo(c, x));
      if (garder) changerSeances((l) => l.map((s) => (s.id === ec.seanceId ? { ...s, exos: s.exos.map((y) => (y.id === exo.id ? x : y)) } : s)));
      setEdition(false);
    };
    // On part des charges affichées, pas de celles du plan.
    return (
      <main className="seance-edition">
        <Edition exo={{ ...exo, series: series.map(({ reps, kg }) => ({ reps, kg })) }} no={ec.no} pris={ec.exos.filter((x) => x !== ec.exos[ec.e]).map((x) => x.exo.id)}
          annuler={() => setEdition(false)}
          actions={[{ texte: 'Garder dans mon plan', faire: (x) => changerExo(x, true) }, { texte: 'Juste pour aujourd’hui', faire: (x) => changerExo(x, false) }]} />
      </main>
    );
  }

  return (
    <div className="seance" style={couleurs(ec.no)}>
      <header className="seance-haut">
        <div className="seance-nav">
          <button onClick={quitter}><Chevron />Séances</button>
          <button onClick={() => setListe(true)} aria-haspopup="dialog">Exercice {ec.e + 1} sur {ec.exos.length}<Chevron bas /></button>
        </div>
        <h1 className={exo.nom.length > 20 ? 'long' : undefined}>{exo.nom}</h1>
        <div className="sous-titre"><p>{exo.muscle}, repos {duree(exo.repos)}</p><button onClick={() => setEdition(true)}>Modifier</button></div>
        <div className="charge-ligne">
          <button className="rond" aria-label={auCorps ? 'Moins' : `Enlever ${nombre(pasKg)} kg`} onClick={() => monter(-1)}>−</button>
          <label className="charge-valeur">
            {auCorps
              ? <Nombre key="reps" className="geant" label={UNITES[exo.unite]} valeur={serie.reps} min={1} changer={(reps) => changerSerie({ reps: Math.round(reps) })} />
              : <Nombre key="kg" className="geant" label="Charge en kg" valeur={serie.kg} changer={(kg) => changerSerie({ kg })} />}
            <span>{auCorps ? (uniteCourte(exo.unite).trim() || 'reps') : 'kg'}</span>
          </label>
          <button className="rond" aria-label={auCorps ? 'Plus' : `Ajouter ${nombre(pasKg)} kg`} onClick={() => monter(1)}>+</button>
        </div>
        {!auCorps && (
          <div className="reps-ligne">
            <button aria-label="Une répétition de moins" onClick={() => changerSerie({ reps: Math.max(1, serie.reps - pasReps) })}>−</button>
            <span>{serie.reps} {UNITES[exo.unite]}</span>
            <button aria-label="Une répétition de plus" onClick={() => changerSerie({ reps: serie.reps + pasReps })}>+</button>
          </div>
        )}
      </header>

      <section className="visuel">
        <Charge exo={exo} kg={serie.kg} dispo={reglages.disques} />
        {aLaBarre(exo) && (
          <button className="barre-choix" aria-haspopup="dialog" onClick={() => setChoixBarre(true)}>
            {exo.materiel === 'fixe' ? 'Changer de barre' : barreDe(exo) ? `Barre de ${nombre(barreDe(exo))} kg` : 'Barre non comptée'}<Chevron bas />
          </button>
        )}
        {avant && <p className="avant">Dernière fois : {avant.exo.series.map((s) => serieTexte(s, exo.unite)).filter((t, i, l) => l.indexOf(t) === i).join(', ')}</p>}
      </section>

      <footer className="seance-bas">
        <div className="puces">
          {series.map((s, i) => (
            <button key={i} className={s.faite ? 'puce faite' : 'puce'} aria-current={i === ec.s ? 'step' : undefined}
              aria-label={`Série ${i + 1}, ${serieTexte(s, exo.unite)}${s.faite ? ', faite' : ''}`}
              onClick={() => changerEnCours((x) => ({ ...x, s: i }))}>
              <b>{s.faite && <Coche />}{s.reps}{uniteCourte(exo.unite)}</b>
              <span>{s.kg > 0 ? `${nombre(s.kg)} kg` : `série ${i + 1}`}</span>
            </button>
          ))}
        </div>
        {serie.faite ? (
          <div className="deux">
            <button className="gros-bouton gris" onClick={() => changerEnCours(annulerSerie)}>Décocher</button>
            <button className="gros-bouton noir" onClick={() => changerEnCours((x) => ({ ...x, ...(aFaire(x) ?? {}) }))}>Continuer</button>
          </div>
        ) : (
          <button className="gros-bouton noir" onClick={agir}>{exo.unite === 's' ? `Lancer ${duree(serie.reps)}` : `Série ${ec.s + 1} terminée`}</button>
        )}
      </footer>

      {ec.chrono && <Chrono ec={ec} compteur={ec.chrono} valider={valider} />}
      {ec.repos && <Repos ec={ec} compteur={ec.repos} />}
      {choixBarre && <ChoixBarre exo={exo} kg={serie.kg} changer={prendreBarre} fermer={() => setChoixBarre(false)} />}
      {liste && <Liste ec={ec} fermer={() => setListe(false)} cloturer={cloturer} />}
    </div>
  );
}

/** Appelle `quand` une seule fois à la fin du compteur. */
function useFin(compteur: Compteur, quand: (retard: number) => void) {
  const maintenant = useMaintenant(true);
  const vu = useRef(0);
  useEffect(() => {
    const retard = Date.now() - compteur.fin;
    if (retard < 0 || vu.current === compteur.fin) return;
    vu.current = compteur.fin;
    quand(retard);
  });
  return (compteur.fin - maintenant) / 1000;
}

function Anneau({ part, texte }: { part: number; texte: string }) {
  const tour = 2 * Math.PI * 152;
  return (
    <svg className="anneau" viewBox="0 0 350 350" role="timer" aria-label={texte}>
      <circle cx="175" cy="175" r="172" className="anneau-fond" />
      <circle cx="175" cy="175" r="152" className="anneau-piste" />
      <circle cx="175" cy="175" r="152" className="anneau-trait" strokeDasharray={tour} strokeDashoffset={tour * (1 - Math.min(1, Math.max(0, part)))} transform="rotate(-90 175 175)" />
      <circle cx="175" cy="175" r="126" className="anneau-coeur" />
      <circle cx="175" cy="175" r="104" fill="#8E9296" /><circle cx="175" cy="174" r="102" fill="#E4E6E7" />
      <text x="175" y="178" style={texte.length > 4 ? { fontSize: 58 } : undefined} textAnchor="middle" dominantBaseline="central">{texte}</text>
    </svg>
  );
}

function Repos({ ec, compteur }: { ec: EnCours; compteur: Compteur }) {
  const { reglages } = useEtat();
  // Retour dans l'appli longtemps après la fin : inutile de sonner.
  const reste = useFin(compteur, (retard) => { if (retard < 2000) void sonner(reglages); });
  const fini = reste <= 0;
  const { exo, series } = ec.exos[ec.e];
  const serie = series[ec.s];
  const fermer = () => changerEnCours((x) => ({ ...x, repos: null }));
  return (
    <div className={fini ? 'plein fini' : 'plein'} role="dialog" aria-label="Repos">
      <h2>{fini ? 'C’est reparti' : 'Repos'}</h2>
      <Anneau part={reste / compteur.total} texte={fini ? `+${minutes(-reste)}` : minutes(Math.ceil(reste))} />
      <div className="ensuite">
        <p>Ensuite</p>
        <p className="ensuite-nom">{exo.nom}<br />{serieTexte(serie, exo.unite)}</p>
        {aLaBarre(exo) && <Charge exo={exo} kg={serie.kg} dispo={reglages.disques} />}
      </div>
      <div className="deux">
        <button className="gros-bouton fonce" onClick={() => {
          preparerSon(reglages);
          changerEnCours((x) => x.repos ? { ...x, repos: { fin: Math.max(x.repos.fin, Date.now()) + 15000, total: Math.max(x.repos.total, Math.ceil(Math.max(0, reste)) + 15) } } : x);
        }}>+ 15 s</button>
        <button className="gros-bouton clair large" onClick={fermer}>{fini ? 'Série suivante' : 'Passer'}</button>
      </div>
    </div>
  );
}

function Chrono({ ec, compteur, valider }: { ec: EnCours; compteur: Compteur; valider: () => void }) {
  const { reglages } = useEtat();
  const reste = useFin(compteur, (retard) => { if (retard < 2000) void sonner(reglages); valider(); });
  const pret = reste <= compteur.total;
  return (
    <div className="plein" role="dialog" aria-label="Chronomètre">
      <h2>{pret ? 'Tiens bon' : 'En place'}</h2>
      <Anneau part={pret ? reste / compteur.total : 1} texte={pret ? minutes(Math.ceil(Math.max(0, reste))) : String(Math.ceil(reste - compteur.total))} />
      <div className="ensuite"><p className="ensuite-nom">{ec.exos[ec.e].exo.nom}<br />série {ec.s + 1} sur {ec.exos[ec.e].series.length}</p></div>
      <div className="deux">
        <button className="gros-bouton fonce" onClick={() => changerEnCours((x) => ({ ...x, chrono: null }))}>Annuler</button>
        <button className="gros-bouton clair large" onClick={valider}>Série terminée</button>
      </div>
    </div>
  );
}

function Liste({ ec, fermer, cloturer }: { ec: EnCours; fermer: () => void; cloturer: () => void }) {
  const faites = ec.exos.reduce((n, x) => n + x.series.filter((s) => s.faite).length, 0);
  return (
    <div className="voile" onClick={fermer}>
      <div className="feuille" role="dialog" aria-label="Exercices de la séance" onClick={(e) => e.stopPropagation()}>
        <div className="feuille-titre"><h2>{ec.nom}</h2><button onClick={fermer}>Fermer</button></div>
        <ul>
          {ec.exos.map(({ exo, series }, i) => {
            const n = series.filter((s) => s.faite).length;
            const prochaine = series.findIndex((s) => !s.faite);
            return (
              <li key={exo.id}>
                <button aria-current={i === ec.e ? 'step' : undefined} onClick={() => { changerEnCours((x) => ({ ...x, e: i, s: Math.max(0, prochaine) })); fermer(); }}>
                  <span>{exo.nom}</span>
                  <span className="jauge" aria-label={`${n} sur ${series.length}`}>{series.map((s, k) => <i key={k} className={s.faite ? 'plein-point' : undefined} />)}</span>
                </button>
              </li>
            );
          })}
        </ul>
        {faites > 0
          ? <BoutonSur className="gros-bouton noir" onClick={cloturer} confirmer={`Oui, finir avec ${pluriel(faites, 'série')}`}>Finir la séance maintenant</BoutonSur>
          : <button className="gros-bouton gris" onClick={cloturer}>Annuler la séance</button>}
      </div>
    </div>
  );
}

const Chevron = ({ bas = false }) => (
  <svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
    <path d={bas ? 'M3 6 L9 12 L15 6' : 'M11 2 L4 9 L11 16'} />
  </svg>
);
const Coche = () => (
  <svg aria-hidden="true" width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M2 8 L5.5 11.5 L12 3" /></svg>
);
