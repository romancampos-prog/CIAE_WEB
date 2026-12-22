// react
import type { ReactNode } from 'react';
// propios
import { IconoFlechaDerecha } from '@/components/icons';
import './tarjetaModulo.css';

interface Props {
  titulo: string;
  frase: string;
  tono: 'verde' | 'dorado' | 'azul' | 'tinto';
  onClick: () => void;
  disabled?: boolean;
  /** Posición en la fila: escalona la entrada. */
  orden?: number;
  /** El dibujo (de components/ilustraciones). */
  children: ReactNode;
}

const TarjetaModulo = ({ titulo, frase, tono, onClick, disabled = false, orden = 0, children }: Props) => (
  <button
    type="button"
    className={`tm-tarjeta tm-${tono}`}
    style={{ animationDelay: `${0.1 + orden * 0.09}s` }}
    onClick={onClick}
    disabled={disabled}
    title={disabled ? 'No tienes permiso para esta sección' : undefined}
  >
    <span className="tm-arte">{children}</span>
    <span className="tm-pie">
      <span>
        <span className="tm-titulo">{titulo}</span>
        <span className="tm-frase">{disabled ? 'Sin permiso' : frase}</span>
      </span>
      <span className="tm-ir"><IconoFlechaDerecha /></span>
    </span>
  </button>
);

export default TarjetaModulo;
