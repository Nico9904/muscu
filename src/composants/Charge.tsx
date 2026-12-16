import { disquesParCote, nombre } from '../logique';
import { barreDe, type Exo } from '../plan';
import { Corps, vueDe } from './Corps';

// Couleurs et proportions des disques de compétition (le 30 kg n'y existe pas : violet, pour ne pas le confondre).
export const COULEUR_DISQUE: Record<number, { c: string; encre: string; l: number; h: number; t: number }> = {
  30: { c: '#5B2A86', encre: '#fff', l: 74, h: 250, t: 24 },
  25: { c: '#C8102E', encre: '#fff', l: 66, h: 250, t: 24 },
  20: { c: '#0B4EA2', encre: '#fff', l: 58, h: 250, t: 24 },
  15: { c: '#F5BC0A', encre: '#111', l: 50, h: 228, t: 22 },
  10: { c: '#17793F', encre: '#fff', l: 42, h: 200, t: 20 },
  5: { c: '#fff', encre: '#111', l: 34, h: 156, t: 18 },
  2.5: { c: '#2B2D2F', encre: '#fff', l: 30, h: 128, t: 17 },
  1.25: { c: '#8E9296', encre: '#111', l: 24, h: 100, t: 14 }
};

function Barre({ disques }: { disques: number[] }) {
  const largeur = disques.reduce((t, d) => t + COULEUR_DISQUE[d].l + 2, 0);
  const k = Math.min(1, 210 / Math.max(1, largeur)); // beaucoup de disques : on les amincit
  let x = 106;
  return (
    <>
      <defs>
        <linearGradient id="acier" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#F7F8F8" /><stop offset=".55" stopColor="#A9AEB2" /><stop offset="1" stopColor="#6D7175" />
        </linearGradient>
      </defs>
      <rect x="-200" y="126" width="290" height="18" fill="url(#acier)" />
      <rect x="84" y="105" width="22" height="60" rx="3" fill="url(#acier)" />
      <rect x="106" y="118" width="264" height="34" rx="5" fill="url(#acier)" />
      {disques.map((d, i) => {
        const p = COULEUR_DISQUE[d];
        const l = p.l * k;
        const gauche = x;
        x += l + 2;
        return (
          <g key={i}>
            <rect x={gauche} y={135 - p.h / 2} width={l} height={p.h} rx="6" fill={p.c} />
            <rect x={gauche} y={135 - p.h / 2} width={Math.min(4, l / 4)} height={p.h} rx="2" fill="#fff" opacity=".35" />
            <rect x={gauche + l - Math.min(6, l / 4)} y={135 - p.h / 2} width={Math.min(6, l / 4)} height={p.h} rx="2" fill="#000" opacity=".22" />
            {k > 0.6 && (
              <text x={gauche + l / 2} y="135" fill={p.encre} fontSize={p.t * Math.max(k, 0.8)} fontWeight="900" textAnchor="middle" dominantBaseline="central"
                transform={`rotate(90 ${gauche + l / 2} 135)`}>{d >= 5 ? `${d} KG` : nombre(d)}</text>
            )}
          </g>
        );
      })}
      {disques.length > 0 && <rect x={x} y="108" width="30" height="54" rx="4" fill="#2B2D2F" />}
    </>
  );
}

function Pile({ kg, max }: { kg: number; max: number }) {
  const plaques = 12;
  const n = Math.max(1, Math.min(plaques, Math.round((kg / (max * 1.35)) * plaques)));
  return (
    <>
      <rect x="192" y="0" width="6" height="14" fill="#8E9296" />
      {Array.from({ length: plaques }, (_, i) => (
        <rect key={i} x="80" y={12 + i * 21} width="230" height="18" rx="2" className={i < n ? 'plaque-active' : 'plaque'} />
      ))}
      <rect x="294" y={16 + (n - 1) * 21} width="60" height="10" rx="5" className="goupille" />
    </>
  );
}

const Un = ({ x, y, k = 1 }: { x: number; y: number; k?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${k})`}>
    <rect x="90" y="72" width="120" height="26" rx="6" fill="#A9AEB2" />
    <rect x="90" y="74" width="120" height="7" fill="#fff" opacity=".7" />
    {[0, 178].map((dx) => (
      <g key={dx} transform={`translate(${dx} 0)`}>
        <path d="M22 48 L40 20 L84 20 L100 48 L100 122 L84 150 L40 150 L22 122 Z" fill="#2B2D2F" />
        <path d="M40 20 L84 20 L92 34 L32 34 Z" fill="#5B5F63" />
      </g>
    ))}
  </g>
);

function DisqueDeFace({ kg }: { kg: number }) {
  const ref = [30, 25, 20, 15, 10, 5].find((d) => kg >= d) ?? 2.5;
  const { c, encre } = COULEUR_DISQUE[ref];
  return (
    <g transform="translate(195 135)">
      <circle r="130" fill={c} />
      <circle r="128" fill="none" stroke="#000" strokeOpacity=".2" strokeWidth="4" />
      <circle r="98" fill="#000" opacity=".2" />
      <circle r="86" fill={c} />
      <circle r="34" fill="#8E9296" /><circle r="32" fill="#D5D8DA" /><circle r="17" fill="#4A4D50" />
      <text y="-58" fill={encre} fontSize="30" fontWeight="900" textAnchor="middle" dominantBaseline="central">{nombre(kg)} KG</text>
    </g>
  );
}

/** Une barre toute faite : deux têtes pleines, avec le poids écrit dessus. */
function BarreFixe({ kg }: { kg: number }) {
  const h = 76 + Math.min(1, kg / 40) * 56;
  return (
    <>
      <defs>
        <linearGradient id="acier-fixe" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#F7F8F8" /><stop offset=".55" stopColor="#A9AEB2" /><stop offset="1" stopColor="#6D7175" />
        </linearGradient>
      </defs>
      <rect x="60" y="128" width="270" height="14" fill="url(#acier-fixe)" />
      {[0, 1].map((i) => (
        <g key={i} transform={i ? 'translate(390 0) scale(-1 1)' : undefined}>
          <rect x="62" y="117" width="11" height="36" rx="3" fill="url(#acier-fixe)" />
          <rect x="2" y={135 - h / 2} width="62" height={h} rx="11" fill="#2B2D2F" />
          <rect x="2" y={135 - h / 2} width="62" height={h * 0.16} rx="9" fill="#5B5F63" />
          <text transform={i ? 'translate(66 0) scale(-1 1)' : undefined} fill="#fff" textAnchor="middle" fontWeight="900">
            <tspan x="33" y="144" fontSize={nombre(kg).length > 2 ? 23 : 36}>{nombre(kg)}</tspan>
            <tspan x="33" y="161" fontSize="14">KG</tspan>
          </text>
        </g>
      ))}
    </>
  );
}

type Props = { exo: Exo; kg: number; dispo: number[] };

/** Dessine ce qu'il faut préparer pour la série, avec la consigne en toutes lettres. */
export function Charge({ exo, kg, dispo }: Props) {
  const barre = barreDe(exo);
  const { disques, manque } = disquesParCote(kg, barre, dispo);
  const consigne = {
    barre: kg < barre ? `Moins que la barre seule (${nombre(barre)} kg)`
      : disques.length ? `De chaque côté : ${disques.map(nombre).join(' + ')} kg${manque ? `, il manque ${nombre(manque)} kg` : ''}`
        : manque ? `Il manque ${nombre(manque)} kg` : 'Barre seule',
    fixe: `Barre toute faite de ${nombre(kg)} kg`,
    pile: `Goupille sur ${nombre(kg)} kg`,
    haltere: exo.paire ? `Deux haltères de ${nombre(kg)} kg` : `Un haltère de ${nombre(kg)} kg`,
    disque: `Disque de ${nombre(kg)} kg`,
    corps: kg > 0 ? `Poids du corps + ${nombre(kg)} kg` : 'Poids du corps'
  }[exo.materiel];
  const max = Math.max(...exo.series.map((s) => s.kg), 1);
  return (
    <div className="charge">
      {exo.materiel === 'corps'
        ? <Corps vue={vueDe(exo.muscle)} muscles={[[exo.muscle, 99]]} className="charge-dessin" cadre="10 6 180 250" />
        : (
          <svg className="charge-dessin" viewBox="0 0 390 270" role="img" aria-label={consigne}>
            {exo.materiel === 'barre' && <Barre disques={disques} />}
            {exo.materiel === 'fixe' && <BarreFixe kg={kg} />}
            {exo.materiel === 'pile' && <Pile kg={kg} max={max} />}
            {exo.materiel === 'haltere' && (exo.paire ? <><Un x={20} y={-6} k={0.86} /><Un x={112} y={122} k={0.86} /></> : <Un x={45} y={50} />)}
            {exo.materiel === 'disque' && <DisqueDeFace kg={kg} />}
          </svg>
        )}
      <p>{consigne}</p>
    </div>
  );
}
