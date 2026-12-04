// propios
import type { CondicionFiltro, OpcionConNombre } from '@/types/api/edicion/edicion';
import { cambiarLetra, letraDeLlave, letraRepetida, llaveLibre, quitarLlave } from '@/features/edicion-indicadores/utils/llavesDeColumna';
import CondicionArchivo from './CondicionArchivo';

interface Props {
  /** {letra: condición}; sin letra o con letra repetida lleva llave provisional (utils/llavesDeColumna). */
  condiciones: Record<string, CondicionFiltro>;
  referencia: Record<string, string> | null;
  reglas: OpcionConNombre[];
  onCambiar: (condiciones: Record<string, CondicionFiltro>) => void;
}

/** Un juego de condiciones que deben cumplirse todas (lo usan el conteo y cada alternativa «o»). */
const ListaCondiciones = ({ condiciones, referencia, reglas, onCambiar }: Props) => {
  const entradas = Object.entries(condiciones);

  return (
    <>
      {entradas.map(([letra, condicion], i) => (
        <CondicionArchivo key={i} numero={i + 1} letra={letraDeLlave(letra)} repetida={letraRepetida(letra)} condicion={condicion} referencia={referencia} reglas={reglas}
          onCambiarColumna={(nueva, nombre) => onCambiar(cambiarLetra(condiciones, letra, nueva, { ...condicion, nombreColumna: nombre }))}
          onCambiar={receta => { const copia = { ...condiciones, [letra]: { ...condicion } }; receta(copia[letra]); onCambiar(copia); }}
          onQuitar={() => onCambiar(quitarLlave(condiciones, letra))} />
      ))}
      <button type="button" className="ei-agregar" onClick={() => onCambiar({ ...condiciones, [llaveLibre(condiciones)]: { tipo: 'LISTA', filtro: [], nombreColumna: '' } })}>
        ＋ Agregar una condición
      </button>
    </>
  );
};

export default ListaCondiciones;
