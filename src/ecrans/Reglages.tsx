import { useRef, useState } from 'react';
import { BoutonSur } from '../composants/BoutonSur';
import { COULEUR_DISQUE } from '../composants/Charge';
import { essayerSon, type ModeSon, type ReglageSon } from '../composants/son';
import { SONNERIES, type Sonnerie } from '../composants/sonneries';
import { DISQUES, nombre, pluriel } from '../logique';
import { changer, lire, lireSauvegarde, toutEffacer, useEtat, type Reglages } from '../magasin';
import { VERSION } from '../miseAJour';

const SONS: [ModeSon, string, string][] = [
  ['toujours', 'Même en silencieux', 'Met en pause la musique des autres applis.'],
  ['musique', 'Par-dessus ma musique', 'Muet si ton iPhone est en mode silencieux.'],
  ['non', 'Pas de son', 'L’écran change de couleur à la fin du repos.']
];

export function EcranReglages() {
  const { reglages, historique } = useEtat();
  const fichier = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState('');
  const [essai, setEssai] = useState('');
  const maj = (p: Partial<Reglages>) => changer((e) => ({ ...e, reglages: { ...e.reglages, ...p } }));

  /** À lancer dans un appui : c'est aussi ce qui débloque le son sur iPhone. */
  const essayer = async (p: Partial<ReglageSon>) => {
    const choix = { ...reglages, ...p };
    maj(p);
    if (choix.son === 'non') return setEssai('');
    setEssai(!await essayerSon(choix) ? 'Le téléphone a bloqué le son. Touche encore une fois la sonnerie.'
      : choix.son === 'musique' ? 'Rien entendu ? Monte le volume et enlève le mode silencieux, ou choisis « Même en silencieux ».'
        : 'Rien entendu ? Monte le volume.');
  };

  const exporter = async () => {
    const jour = new Date().toLocaleDateString('sv-SE'); // AAAA-MM-JJ, heure locale
    const f = new File([JSON.stringify(lire())], `musculation-${jour}.json`, { type: 'application/json' });
    if (navigator.canShare?.({ files: [f] })) {
      try { await navigator.share({ files: [f] }); } catch { /* partage annulé */ }
      return;
    }
    const url = URL.createObjectURL(f);
    const a = document.createElement('a');
    a.href = url;
    a.download = f.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  };
  const importer = async (f: File | undefined) => {
    if (!f) return;
    const lu = lireSauvegarde(await f.text());
    if (lu) changer(() => lu);
    setMessage(lu
      ? `Sauvegarde restaurée : ${pluriel(lu.historique.length, 'séance')} dans l’historique.`
      : 'Ce fichier n’est pas une sauvegarde de l’appli. Rien n’a été changé.');
  };

  return (
    <div>
      <header className="plan-haut"><h1>Réglages</h1></header>
      <div className="contenu">
        <h2>Pendant la séance</h2>
        <fieldset className="sons">
          <legend>Son à la fin du repos</legend>
          {SONS.map(([mode, nom, detail]) => (
            <label key={mode}>
              <input type="radio" name="son" checked={reglages.son === mode} onChange={() => void essayer({ son: mode })} />
              <span><b>{nom}</b>{detail}</span>
            </label>
          ))}
        </fieldset>
        {reglages.son !== 'non' && (
          <>
            <p>Touche une sonnerie pour l’écouter et la choisir :</p>
            <div className="sonneries">
              {(Object.entries(SONNERIES) as [Sonnerie, string][]).map(([id, nom]) => (
                <button key={id} aria-pressed={reglages.sonnerie === id} onClick={() => void essayer({ sonnerie: id })}>
                  <svg aria-hidden="true" width="14" height="16" viewBox="0 0 14 16" fill="currentColor"><path d="M1 1.8v12.4a1 1 0 0 0 1.5.9l10.6-6.2a1 1 0 0 0 0-1.8L2.5.9A1 1 0 0 0 1 1.8Z" /></svg>{nom}
                </button>
              ))}
            </div>
          </>
        )}
        {essai && <p role="status">{essai}</p>}
        <p className="note">Garde l’appli ouverte pendant le repos : iOS la met en pause quand l’iPhone est verrouillé. L’écran reste allumé tout seul pendant la séance.</p>

        <h2>Ma salle</h2>
        <p>Disques de ta salle : touche un disque pour l’ajouter ou l’enlever.</p>
        <div className="disques-dispo">
          {DISQUES.map((d) => {
            const la = reglages.disques.includes(d);
            return (
              <button key={d} aria-pressed={la} aria-label={`Disque de ${nombre(d)} kg`} style={la ? { background: COULEUR_DISQUE[d].c, color: COULEUR_DISQUE[d].encre } : undefined}
                onClick={() => maj({ disques: la ? reglages.disques.filter((x) => x !== d) : [...reglages.disques, d] })}>{nombre(d)}</button>
            );
          })}
        </div>

        <p className="note">Le poids de la barre se choisit dans chaque exercice, pendant la séance ou dans l’onglet Plan.</p>

        <h2>Mes données</h2>
        <p className="note">{pluriel(historique.length, 'séance')} dans l’historique. Tout est gardé sur ce téléphone, rien n’est envoyé ailleurs : pense à faire une sauvegarde de temps en temps.</p>
        <button className="petit-bouton" onClick={exporter}>Sauvegarder dans un fichier</button>
        <button className="petit-bouton" onClick={() => fichier.current?.click()}>Restaurer une sauvegarde</button>
        <input ref={fichier} type="file" accept="application/json,.json" hidden onChange={(e) => { void importer(e.target.files?.[0]); e.target.value = ''; }} />
        <BoutonSur className="petit-bouton" confirmer="Oui, effacer plan et historique" onClick={() => { toutEffacer(); setMessage('L’appli est revenue au plan de départ.'); }}>Tout effacer</BoutonSur>
        {message && <p role="status"><b>{message}</b></p>}
        <p className="note">Version du {VERSION.toLocaleString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })}.</p>
      </div>
    </div>
  );
}
