import { BoutonSur } from '../composants/BoutonSur';
import { Corps, vueDe } from '../composants/Corps';
import { couleurs } from '../composants/outils';
import {
  dateCourte, milliers, nbSeries, nombre, pluriel, records, seriesParMuscle, serieTexte, tonnage, tonnageExo, uniteCourte, type Bilan
} from '../logique';
import { changer, useEtat } from '../magasin';

export function EcranBilan({ bilan, neuf, fermer }: { bilan: Bilan; neuf: boolean; fermer: () => void }) {
  const { historique } = useEtat();
  const avant = historique.filter((b) => b.fin < bilan.fin);
  const pareille = avant.filter((b) => b.seanceId === bilan.seanceId).pop();
  const total = tonnage(bilan);
  const ecart = pareille ? Math.round(total - tonnage(pareille)) : 0;
  const battus = records(bilan, avant);
  const muscles = seriesParMuscle(bilan.exos);
  const lignes = bilan.exos.map((e) => ({ e, t: tonnageExo(e) })).sort((a, b) => b.t - a.t);
  const max = Math.max(1, ...lignes.map((l) => l.t));
  const min = Math.max(1, Math.round((bilan.fin - bilan.debut) / 60000));

  const supprimer = () => {
    changer((e) => ({ ...e, historique: e.historique.filter((b) => b.id !== bilan.id) }));
    fermer();
  };

  return (
    <div className="appli bilan" style={couleurs(bilan.no)}>
      <main>
        <section className="bilan-haut">
          <Corps vue={vueDe(muscles[0][0])} muscles={muscles} cadre={muscles.some(([m]) => m === 'Cuisses') ? '10 180 180 205' : '12 8 176 200'} />
          <p>{bilan.nom}{neuf ? ', terminée' : `, ${dateCourte(bilan.fin)}`}</p>
          <h1>{total > 0 ? <>{milliers(total)}<br />kg</> : pluriel(nbSeries(bilan), 'série')}</h1>
          <p>{total > 0 && <>soulevés en {pluriel(nbSeries(bilan), 'série')}<br /></>}{min} min de séance</p>
        </section>
        <div className="contenu">
          {battus.length > 0 && (
            <section>
              <h2>{battus.length > 1 ? `${battus.length} records battus` : 'Record battu'}</h2>
              <ul className="records">
                {battus.map((r) => {
                  const u = r.kg ? ' kg' : uniteCourte(r.unite) || ' reps';
                  return <li key={r.nom}><span>{r.nom}</span><b>{nombre(r.nouveau)}{u}</b><small>avant : {nombre(r.ancien)}{u}</small></li>;
                })}
              </ul>
            </section>
          )}
          {ecart !== 0 && <p className="ecart">{milliers(Math.abs(ecart))}&nbsp;kg de {ecart > 0 ? 'plus' : 'moins'} que la même séance du {dateCourte(pareille!.fin)}</p>}
          <section>
            <h2>Les kilos par exercice</h2>
            <ul className="barres">
              {lignes.map(({ e, t }) => (
                <li key={e.exoId}>
                  <span>{e.nom}</span><b>{t > 0 ? milliers(t) : '–'}</b>
                  {t > 0 && <i style={{ width: `${(t / max) * 100}%` }} />}
                  <small>{e.series.map((s) => serieTexte(s, e.unite)).join(', ')}</small>
                </li>
              ))}
            </ul>
          </section>
          {!neuf && <BoutonSur className="gros-bouton gris" confirmer="Oui, supprimer pour de bon" onClick={supprimer}>Supprimer cette séance</BoutonSur>}
        </div>
      </main>
      <div className="pied"><button className="gros-bouton noir" onClick={fermer}>{neuf ? 'Terminé' : 'Retour'}</button></div>
    </div>
  );
}
