import { BARRES_FIXES, nombre, type ChoixDeBarre } from '../logique';
import { barreDe, type Exo } from '../plan';
import { Nombre } from './Nombre';

const A_CHARGER: [number, string][] = [
  [20, 'Barre olympique'],
  [15, 'Barre olympique femme'],
  [10, 'Barre courte ou barre EZ'],
  [0, 'Ne pas compter la barre']
];

type Props = { exo: Exo; kg: number; changer: (choix: ChoixDeBarre) => void; fermer: () => void };

/** La feuille qui choisit la barre d'un exercice. Un appui sur une barre la choisit et referme. */
export function ChoixBarre({ exo, kg, changer, fermer }: Props) {
  const fixe = exo.materiel === 'fixe';
  const choisir = (choix: ChoixDeBarre) => { changer(choix); fermer(); };
  return (
    <div className="voile" onClick={fermer}>
      <div className="feuille" role="dialog" aria-label={`Barre pour ${exo.nom}`} onClick={(e) => e.stopPropagation()}>
        <div className="feuille-titre"><h2>Quelle barre ?</h2><button onClick={fermer}>Fermer</button></div>
        <section>
          <h3>Barre toute faite</h3>
          <p className="note">Son poids devient la charge, sans disque à mettre.</p>
          <div className="fixes">
            {BARRES_FIXES.map((b) => (
              <button key={b} aria-pressed={fixe && b === kg} aria-label={`Barre toute faite de ${b} kg`} onClick={() => choisir({ fixe: b })}>{b}<small>kg</small></button>
            ))}
          </div>
        </section>
        <section>
          <h3>Barre avec des disques</h3>
          <p className="note">La charge totale ne change pas, seuls les disques sont recalculés.</p>
        </section>
        <ul>
          {A_CHARGER.map(([b, nom]) => (
            <li key={b}>
              <button aria-current={!fixe && b === barreDe(exo) ? 'true' : undefined} onClick={() => choisir({ barre: b })}>
                <span>{nom}</span><span>{nombre(b)} kg</span>
              </button>
            </li>
          ))}
        </ul>
        <div className="reglage"><label htmlFor="autre-barre">Autre poids à vide, en kg</label>
          <Nombre id="autre-barre" className="champ" label="Autre poids de barre à vide, en kg" valeur={barreDe(exo)} max={60} changer={(barre) => changer({ barre })} /></div>
      </div>
    </div>
  );
}
