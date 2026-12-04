// propios
import type { LadoReporte } from '@/types/api/edicion/edicion';
import { letraDeLlave } from '@/features/edicion-indicadores/utils/llavesDeColumna';
import ColumnaLetraNombre from './ColumnaLetraNombre';

interface Props {
  bloque: LadoReporte;
  referencia: Record<string, string> | null;
  onCambiar: (receta: (bloque: LadoReporte) => void) => void;
}

/** "UNIDADES_IAAS" = buscar en esa columna la unidad que se está calculando (por su número). */
const UNIDAD_QUE_SE_CALCULA = 'UNIDADES_IAAS';

/** IAAS (ej. días paciente): se busca el renglón de cada unidad y se toma el número de otra columna. */
const ValorPorUnidad = ({ bloque, referencia, onCambiar }: Props) => {
  const [letraUnidad = '', unidad] = Object.entries(bloque.columnaUnidad ?? {})[0] ?? [];
  const [letraValor = '', nombreValor = ''] = Object.entries(bloque.tomarValor ?? {})[0] ?? [];

  return (
    <>
      <ColumnaLetraNombre etiqueta="Columna donde viene la unidad" letra={letraDeLlave(letraUnidad)} nombre={unidad?.nombreColumna ?? ''} referencia={referencia}
        onCambiar={(letra, nombre) => onCambiar(b => { b.columnaUnidad = { [letra || '_0']: { filtro: unidad?.filtro ?? UNIDAD_QUE_SE_CALCULA, nombreColumna: nombre } }; })} />
      {unidad && unidad.filtro !== UNIDAD_QUE_SE_CALCULA && (
        <p className="ei-aviso ei-aviso--aviso">Esta columna busca un valor fijo ({JSON.stringify(unidad.filtro)}) en lugar de la unidad que se calcula.</p>
      )}
      <ColumnaLetraNombre etiqueta="Columna con el número que se toma" letra={letraDeLlave(letraValor)} nombre={nombreValor} referencia={referencia}
        onCambiar={(letra, nombre) => onCambiar(b => { b.tomarValor = { [letra || '_0']: nombre }; })} />
      <p className="ei-ayuda">La unidad se reconoce por su número («HGZ 2 IRAPUATO» → 2), aunque el Excel escriba distinto la ciudad.</p>
    </>
  );
};

export default ValorPorUnidad;
