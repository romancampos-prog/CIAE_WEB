// propios
import type { CondicionFiltro, OpcionConNombre } from '@/types/api/edicion/edicion';
import ColumnaLetraNombre from './ColumnaLetraNombre';
import ReglaYValores from './ReglaYValores';

interface Props {
  numero: number;
  letra: string;
  repetida: boolean;
  condicion: CondicionFiltro;
  referencia: Record<string, string> | null;
  reglas: OpcionConNombre[];
  onCambiarColumna: (letra: string, nombre: string) => void;
  onCambiar: (receta: (condicion: CondicionFiltro) => void) => void;
  onQuitar: () => void;
}

/** "Contar solo las filas donde la columna X es alguno de / está entre / empieza con…" */
const CondicionArchivo = ({ numero, letra, repetida, condicion, referencia, reglas, onCambiarColumna, onCambiar, onQuitar }: Props) => (
  <div className="ei-condicion">
    <div className="ei-fila-entre"><b>Condición {numero}</b><button type="button" className="ei-quitar" onClick={onQuitar}>Quitar condición</button></div>
    <ColumnaLetraNombre etiqueta="Columna" letra={letra} repetida={repetida} nombre={condicion.nombreColumna ?? ''} referencia={referencia} onCambiar={onCambiarColumna} />
    <ReglaYValores valor={condicion} reglas={reglas} onCambiar={onCambiar} />
  </div>
);

export default CondicionArchivo;
