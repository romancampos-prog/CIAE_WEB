// propios
import type { CondicionFiltro, OpcionConNombre } from '@/types/api/edicion/edicion';
import CondicionArchivo from './CondicionArchivo';

interface Props {
  /** {letra: condición}; mientras no tiene letra, la llave es "_<n>". */
  condiciones: Record<string, CondicionFiltro>;
  referencia: Record<string, string> | null;
  reglas: OpcionConNombre[];
  onCambiar: (condiciones: Record<string, CondicionFiltro>) => void;
}

/** Cambia una llave del objeto (la letra de la condición) sin moverla de lugar. */
function renombrar<T>(objeto: Record<string, T>, vieja: string, nueva: string): Record<string, T> {
  return Object.fromEntries(Object.entries(objeto).map(([k, v]) => [k === vieja ? nueva : k, v]));
}

/** Llave provisional para una condición que todavía no tiene letra ("_0", "_1"…), sin chocar con otra. */
function llaveLibre(condiciones: Record<string, unknown>): string {
  let n = Object.keys(condiciones).length;
  while (`_${n}` in condiciones) n += 1;
  return `_${n}`;
}

/** Un juego de condiciones que deben cumplirse todas (lo usan el conteo y cada alternativa «o»). */
const ListaCondiciones = ({ condiciones, referencia, reglas, onCambiar }: Props) => {
  const entradas = Object.entries(condiciones);

  return (
    <>
      {entradas.map(([letra, condicion], i) => (
        <CondicionArchivo key={i} numero={i + 1} letra={letra.startsWith('_') ? '' : letra} condicion={condicion} referencia={referencia} reglas={reglas}
          onCambiarColumna={(nueva, nombre) => {
            const llave = nueva || `_${i}`;
            const copia = renombrar(condiciones, letra, llave);
            copia[llave] = { ...copia[llave], nombreColumna: nombre };
            onCambiar(copia);
          }}
          onCambiar={receta => { const copia = { ...condiciones, [letra]: { ...condicion } }; receta(copia[letra]); onCambiar(copia); }}
          onQuitar={() => { const copia = { ...condiciones }; delete copia[letra]; onCambiar(copia); }} />
      ))}
      <button type="button" className="ei-agregar" onClick={() => onCambiar({ ...condiciones, [llaveLibre(condiciones)]: { tipo: 'LISTA', filtro: [], nombreColumna: '' } })}>
        ＋ Agregar una condición
      </button>
    </>
  );
};

export default ListaCondiciones;
