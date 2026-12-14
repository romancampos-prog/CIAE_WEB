// react
import type { ReactNode } from 'react';
// propios
import { IconoFlechaDerecha } from '@/components/icons';

/**
 * Tarjeta de navegación reutilizable.
 *
 * Props:
 *   titulo       — string         — nombre principal de la card
 *   eyebrow      — string         — etiqueta pequeña arriba del título
 *   desc         — string         — párrafo descriptivo
 *   chips        — string[]       — etiquetas del footer
 *   color        — 'green' | 'gold' | 'tinto'
 *   onClick      — fn             — navegación al hacer click
 *   disabled     — bool           — bloquea clicks y opaca la card
 *   disabledMsg  — string         — chip extra cuando disabled (default 'Sin permiso')
 *   children     — ReactNode      — icono SVG dentro de la card
 *   fuentes      — {nombre, detalle}[] — de dónde salen los datos; con ellas la card ocupa todo el ancho
 */
interface Props {
  titulo: string;
  eyebrow: string;
  desc: string;
  chips?: string[];
  color?: 'green' | 'gold' | 'tinto';
  onClick?: () => void;
  disabled?: boolean;
  disabledMsg?: string;
  children?: ReactNode;
  fuentes?: { nombre: string; detalle: string }[];
}

const NavCard = ({
  titulo,
  eyebrow,
  desc,
  chips = [],
  color = 'green',
  onClick,
  disabled = false,
  disabledMsg = 'Sin permiso',
  children,
  fuentes,
}: Props) => {
  const arrowColor = disabled ? 'disabled' : color === 'tinto' ? 'tinto' : 'green';

  return (
    <div
      className={`home-card${fuentes ? ' home-card--ancha' : ''}${disabled ? ' home-card--disabled' : ''}`}
      onClick={disabled ? undefined : onClick}
      title={disabled ? 'No tienes permiso para esta sección' : undefined}
    >
      <div className={`hc-header hc-header--${color}`}>
        <div className={`hc-icon-box hc-icon-box--${color}`}>
          {children}
        </div>
        <div className="hc-header-text">
          <p className="hc-eyebrow">{eyebrow}</p>
          <h2 className="hc-name">{titulo}</h2>
        </div>
      </div>

      <p className="hc-desc">{desc}</p>

      {fuentes && (
        <ul className="hc-fuentes">
          {fuentes.map(f => (
            <li key={f.nombre} className={`hc-fuente hc-fuente--${color}`}>
              <span className="hc-fuente-nombre">{f.nombre}</span>
              <span className="hc-fuente-detalle">{f.detalle}</span>
            </li>
          ))}
        </ul>
      )}

      <div className="hc-footer">
        <div className="hc-chips">
          {chips.map(c => (
            <span key={c} className={`hc-chip hc-chip--${disabled ? 'muted' : color}`}>{c}</span>
          ))}
          {disabled && <span className="hc-chip hc-chip--muted">{disabledMsg}</span>}
        </div>
        <div className={`hc-arrow hc-arrow--${arrowColor}`}>
          <IconoFlechaDerecha />
        </div>
      </div>
    </div>
  );
};

export default NavCard;
