import { useState } from 'react';
import { nombre } from '../logique';

type Props = { valeur: number; min?: number; max?: number; changer: (v: number) => void; label: string; className?: string; id?: string };

/** Un nombre qu'on peut toucher pour le taper au clavier. Virgule ou point acceptés. */
export function Nombre({ valeur, min = 0, max = 999, changer, label, className, id }: Props) {
  const [saisie, setSaisie] = useState<string | null>(null);
  const finir = () => {
    const v = Number((saisie ?? '').trim().replace(',', '.'));
    if (saisie !== null && saisie.trim() !== '' && Number.isFinite(v)) changer(Math.min(max, Math.max(min, v)));
    setSaisie(null);
  };
  const texte = saisie ?? nombre(valeur);
  return (
    <input id={id} className={className} inputMode="decimal" enterKeyHint="done" autoComplete="off" aria-label={label}
      size={Math.max(1, texte.length)} style={{ '--n': Math.max(1, texte.length) } as React.CSSProperties} value={texte}
      onFocus={(e) => { setSaisie(nombre(valeur)); const el = e.currentTarget; requestAnimationFrame(() => el.select()); }}
      onChange={(e) => setSaisie(e.target.value)} onBlur={finir}
      onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }} />
  );
}
