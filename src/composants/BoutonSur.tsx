import { useEffect, useState, type ReactNode } from 'react';

/** Un bouton qui demande un deuxième appui avant d'agir. */
export function BoutonSur({ children, confirmer, onClick, className }: { children: ReactNode; confirmer: string; onClick: () => void; className?: string }) {
  const [arme, setArme] = useState(false);
  useEffect(() => {
    if (!arme) return;
    const t = setTimeout(() => setArme(false), 4000);
    return () => clearTimeout(t);
  }, [arme]);
  return <button className={`${className ?? ''}${arme ? ' arme' : ''}`} onClick={() => (arme ? onClick() : setArme(true))}>{arme ? confirmer : children}</button>;
}
