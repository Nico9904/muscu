import { nombre } from '../logique';
import { Nombre } from './Nombre';

const BARRES: [number, string][] = [
  [20, 'Barre olympique'],
  [15, 'Barre olympique femme'],
  [10, 'Barre courte ou barre EZ'],
  [0, 'Ne pas compter la barre']
];

type Props = { exo: string; valeur: number; changer: (kg: number) => void; fermer: () => void };

/** La feuille qui choisit la barre d'un exercice. Un appui sur une barre la choisit et referme. */
export function ChoixBarre({ exo, valeur, changer, fermer }: Props) {
  return (
    <div className="voile" onClick={fermer}>
      <div className="feuille" role="dialog" aria-label={`Barre pour ${exo}`} onClick={(e) => e.stopPropagation()}>
        <div className="feuille-titre"><h2>Quelle barre ?</h2><button onClick={fermer}>Fermer</button></div>
        <p className="note">Pour {exo}. La charge totale ne change pas, seuls les disques sont recalculés.</p>
        <ul>
          {BARRES.map(([kg, nom]) => (
            <li key={kg}>
              <button aria-current={kg === valeur ? 'true' : undefined} onClick={() => { changer(kg); fermer(); }}>
                <span>{nom}</span><span>{nombre(kg)} kg</span>
              </button>
            </li>
          ))}
        </ul>
        <div className="reglage"><label htmlFor="autre-barre">Autre poids, en kg</label>
          <Nombre id="autre-barre" className="champ" label="Autre poids de barre, en kg" valeur={valeur} max={60} changer={changer} /></div>
      </div>
    </div>
  );
}
