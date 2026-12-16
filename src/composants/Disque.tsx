/** Un disque de musculation vu de face, aux couleurs de la séance. */
export function Disque({ className }: { className?: string }) {
  return (
    <svg className={`disque ${className ?? ''}`} viewBox="0 0 320 320" aria-hidden="true">
      <circle cx="160" cy="160" r="152" className="disque-bord" />
      <circle cx="160" cy="160" r="149" fill="none" stroke="#fff" strokeOpacity=".28" strokeWidth="3" />
      <circle cx="160" cy="163" r="106" className="disque-coeur" />
      <circle cx="160" cy="160" r="52" fill="#8E9296" />
      <circle cx="160" cy="160" r="50" fill="#D5D8DA" />
      <path d="M124 124 A51 51 0 0 1 196 124 L182 138 A31 31 0 0 0 138 138 Z" fill="#fff" opacity=".8" />
      <circle cx="160" cy="160" r="27" fill="#4A4D50" />
      <circle cx="160" cy="162" r="23" className="disque-bord" />
    </svg>
  );
}
