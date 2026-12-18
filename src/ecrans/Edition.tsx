import { useLayoutEffect, useRef, useState } from 'react';
import { exoDepuis } from '../catalogue';
import { BoutonSur } from '../composants/BoutonSur';
import { ChoixBarre } from '../composants/ChoixBarre';
import { Nombre } from '../composants/Nombre';
import { couleurs } from '../composants/outils';
import { avecBarre, avecMateriel, decaler, duree, nombre, PAS, pasDe } from '../logique';
import { useEtat } from '../magasin';
import { MATERIELS, MUSCLES, UNITES, barreDe, type Exo, type Materiel, type Muscle, type Unite } from '../plan';
import { ChoixExo } from './ChoixExo';

const REPOS = [0, 15, 30, 45, 60, 75, 90, 105, 120, 150, 180, 240, 300];

type Props = {
  exo: Exo;
  no: number;
  /** Les autres exercices de la séance, pour ne pas proposer un doublon. */
  pris: string[];
  annuler: () => void;
  /** Un ou deux boutons selon l'endroit : le premier est mis en avant. */
  actions: { texte: string; faire: (e: Exo) => void }[];
  supprimer?: () => void;
};

/** La fiche d'un exercice : le remplacer, changer ses séries, son repos, son matériel. */
export function Edition({ exo, no, pris, annuler, actions, supprimer }: Props) {
  const { plans } = useEtat();
  const [x, setX] = useState(exo);
  const [choix, setChoix] = useState(false);
  const [choixBarre, setChoixBarre] = useState(false);
  const racine = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => { racine.current?.closest('main')?.scrollTo(0, 0); }, [choix]);

  const maj = (p: Partial<Exo>) => setX((v) => ({ ...v, ...p }));
  const majSerie = (i: number, p: Partial<Exo['series'][number]>) =>
    setX((v) => ({ ...v, series: v.series.map((s, k) => (k === i ? { ...s, ...p } : s)) }));
  const connus = plans.flatMap((p) => p.seances.flatMap((s) => s.exos));

  if (choix) {
    return (
      <div ref={racine}>
        <ChoixExo no={no} titre="Remplacer par" muscle={x.muscle} pris={[...pris, x.id]} perso={connus} annuler={() => setChoix(false)}
          choisir={(m) => { setX(exoDepuis(m, connus, x)); setChoix(false); }} />
      </div>
    );
  }

  const pas = pasDe(x);
  return (
    <div ref={racine} style={couleurs(no)}>
      <header className="plan-haut">
        <div className="seance-nav">
          <button onClick={annuler}>Annuler</button>
          <button onClick={() => setChoix(true)}>Remplacer</button>
        </div>
        <label><span className="cache">Nom de l’exercice</span>
          <input className="plan-nom" value={x.nom} maxLength={40} enterKeyHint="done" autoComplete="off"
            onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }} onChange={(e) => maj({ nom: e.target.value })} />
        </label>
      </header>
      <div className="contenu">
        <div className="series">
          <span>Série</span><span>{UNITES[x.unite]}</span><span>kg{x.paire ? ' par main' : ''}</span><span />
          {x.series.map((s, i) => [
            <b key={`n${i}`}>{i + 1}</b>,
            <Nombre key={`r${i}`} className="champ" label={`Série ${i + 1}, ${UNITES[x.unite]}`} valeur={s.reps} min={1} changer={(v) => majSerie(i, { reps: Math.round(v) })} />,
            <Nombre key={`k${i}`} className="champ" label={`Série ${i + 1}, kilos`} valeur={s.kg} changer={(v) => majSerie(i, { kg: v })} />,
            <button key={`x${i}`} aria-label={`Enlever la série ${i + 1}`} disabled={x.series.length === 1} onClick={() => maj({ series: x.series.filter((_, k) => k !== i) })}>×</button>
          ])}
        </div>
        <div className="rangee trois">
          <button className="petit-bouton" onClick={() => maj({ series: [...x.series, x.series[x.series.length - 1]] })}>+ 1 série</button>
          <button className="petit-bouton" onClick={() => setX(decaler(x, -1))}>Tout − {nombre(pas)} kg</button>
          <button className="petit-bouton" onClick={() => setX(decaler(x, 1))}>Tout + {nombre(pas)} kg</button>
        </div>
        <div className="reglage"><label htmlFor="repos">Repos</label>
          <select id="repos" value={x.repos} onChange={(e) => maj({ repos: Number(e.target.value) })}>
            {[...new Set([...REPOS, x.repos])].sort((a, b) => a - b).map((r) => <option key={r} value={r}>{r ? duree(r) : 'Aucun'}</option>)}
          </select></div>
        <div className="reglage"><label htmlFor="muscle">Muscle</label>
          <select id="muscle" value={x.muscle} onChange={(e) => maj({ muscle: e.target.value as Muscle })}>{MUSCLES.map((m) => <option key={m}>{m}</option>)}</select></div>
        <div className="reglage"><label htmlFor="materiel">Matériel</label>
          <select id="materiel" value={x.materiel} onChange={(e) => setX({ ...avecMateriel(x, e.target.value as Materiel), paire: undefined })}>
            {Object.entries(MATERIELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select></div>
        <div className="reglage"><label htmlFor="pas">Pas de − et +</label>
          <select id="pas" value={pas} onChange={(e) => maj({ pas: Number(e.target.value) })}>
            {[...new Set([...PAS, pas])].sort((a, b) => a - b).map((p) => <option key={p} value={p}>{nombre(p)} kg</option>)}
          </select></div>
        {x.materiel === 'barre' && (
          <div className="reglage"><span>Barre</span>
            <button className="petit-bouton" aria-haspopup="dialog" onClick={() => setChoixBarre(true)}>{barreDe(x) ? `${nombre(barreDe(x))} kg` : 'Non comptée'}</button></div>
        )}
        {x.materiel === 'haltere' && (
          <div className="reglage"><label htmlFor="paire">Un haltère dans chaque main</label>
            <input id="paire" type="checkbox" checked={!!x.paire} onChange={(e) => maj({ paire: e.target.checked || undefined })} /></div>
        )}
        <div className="reglage"><label htmlFor="unite">Compter en</label>
          <select id="unite" value={x.unite} onChange={(e) => maj({ unite: e.target.value as Unite })}>{Object.entries(UNITES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
        {supprimer && <BoutonSur className="petit-bouton" confirmer="Oui, enlever de la séance" onClick={supprimer}>Enlever de la séance</BoutonSur>}
      </div>
      {choixBarre && <ChoixBarre exo={x} kg={x.series[0].kg} fermer={() => setChoixBarre(false)}
        changer={(c) => setX({ ...avecBarre(x, c), ...('fixe' in c ? { series: x.series.map((s) => ({ ...s, kg: c.fixe })) } : {}) })} />}
      <div className="pied colle">
        {actions.map((a, i) => (
          <button key={a.texte} className={`gros-bouton ${i ? 'gris' : 'couleur'}`} disabled={!x.nom.trim()} onClick={() => a.faire({ ...x, nom: x.nom.trim() })}>{a.texte}</button>
        ))}
      </div>
    </div>
  );
}
