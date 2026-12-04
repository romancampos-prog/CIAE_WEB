// react
import { useId } from 'react';
// propios
import { estadoDeColumna } from '@/features/edicion-indicadores/utils/edicionIndicador';

interface Props {
  etiqueta: string;
  letra: string;
  nombre: string;
  /** La letra ya la usa otra condición o columna: así no se puede guardar. */
  repetida?: boolean;
  /** Encabezados de referencia {letra: nombre}; null si no hay. */
  referencia: Record<string, string> | null;
  onCambiar: (letra: string, nombre: string) => void;
  onQuitar?: () => void;
}

/** Una columna se elige con su letra y el nombre de su encabezado; con referencia, el nombre se llena solo. */
const ColumnaLetraNombre = ({ etiqueta, letra, nombre, repetida, referencia, onCambiar, onQuitar }: Props) => {
  const id = useId();
  const estado = repetida ? { tono: 'aviso', texto: 'esa letra ya está en otra' } : estadoDeColumna(letra, nombre, referencia);

  const cambiarLetra = (texto: string) => {
    const nueva = texto.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 3);
    onCambiar(nueva, referencia?.[nueva] ?? nombre);
  };

  return (
    <div className="ei-columna">
      <div className="ei-columna-cab">
        <span className="ei-lab">{etiqueta}</span>
        {onQuitar && <button type="button" className="ei-quitar" onClick={onQuitar}>Quitar columna</button>}
      </div>
      <div className="ei-columna-campos">
        <label className="ei-mini" htmlFor={`${id}-l`}>Letra</label>
        <label className="ei-mini" htmlFor={`${id}-n`}>Nombre del encabezado (como dice en el Excel)</label>
        <span />
        <input id={`${id}-l`} className="ei-inp ei-letra" value={letra} placeholder="CQ" list={referencia ? `${id}-dl` : undefined} onChange={e => cambiarLetra(e.target.value)} />
        <input id={`${id}-n`} className="ei-inp" value={nombre} placeholder="Ej. TOTAL / MUJERES 25 A 64 AÑOS" onChange={e => onCambiar(letra, e.target.value)} />
        <span className={`ei-estado ei-estado--${estado.tono}`}>{estado.texto}</span>
      </div>
      {referencia && (
        <datalist id={`${id}-dl`}>
          {Object.entries(referencia).map(([l, n]) => <option key={l} value={l}>{`${l} · ${n}`}</option>)}
        </datalist>
      )}
    </div>
  );
};

export default ColumnaLetraNombre;
