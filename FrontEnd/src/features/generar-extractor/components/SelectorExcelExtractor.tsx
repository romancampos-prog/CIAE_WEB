// react
import { useState } from 'react';
// propios
import { IconoDescargar } from '@/components/icons';
import { MESES_LARGOS_ARR } from '@/features/indicadores';
import { numeroMes } from '@/features/generar-extractor/utils/textosExtractor';
import type { IndicadorExtractor } from '@/types/pantallas/generarExtractor';
import type { EstadoGenerarExtractor } from '@/features/generar-extractor/hooks/useGenerarExtractor';
import SelectorPeriodoExcel from './SelectorPeriodoExcel';

interface Props {
  ex: EstadoGenerarExtractor;
  ind: IndicadorExtractor;
}

/** Descarga del Excel: viene elegido el último mes o corte generado y se puede cambiar a uno anterior. */
const SelectorExcelExtractor = ({ ex, ind }: Props) => {
  const [elegida, setElegida] = useState('');

  const generados = ex.mesesGenerados[ind.indicador] ?? [];
  const previos = ex.semanasPrevias[ind.indicador] ?? {};
  // Cada mes del año: ya generado, con solo el avance de una semana (aún sin definitivo) o sin nada.
  const meses = MESES_LARGOS_ARR.map(mes => {
    const generado = generados.includes(numeroMes(mes));
    const semana = generado ? undefined : previos[numeroMes(mes)];
    const corto = mes.slice(0, 3);
    return {
      mes, disponible: generado || !!semana,
      nombre: semana ? `${mes} (semana ${semana})` : mes,
      corto: semana ? `${corto} S${semana}` : corto,
    };
  });
  const opciones = ind.tipo === 'mensual'
    ? meses.filter(m => m.disponible)
        .map(m => ({ clave: m.mes, texto: `Hasta ${m.nombre.toLowerCase()}`, anio: ex.anio, mes: m.mes }))
    : ex.cortesDelAnio.filter(([, info]) => info.corteYaGenerado)
        .map(([clave, info]) => ({ clave, texto: `Corte ${clave}`, anio: info.anioCorte, mes: info.mesCorte }));
  opciones.reverse();

  const opcion = opciones.find(o => o.clave === elegida) ?? opciones[0];
  if (!opcion) return null;
  const clave = `${ind.indicador}-${opcion.clave}`;
  const bajando = ex.descargando === clave;
  // La rejilla mensual enseña el año completo; la de cortes, solo los ya generados.
  const casillas = ind.tipo === 'mensual'
    ? meses.map(m => ({ clave: m.mes, corto: m.corto, largo: m.nombre, disponible: m.disponible }))
    : [...opciones].reverse().map(o => ({ clave: o.clave, corto: o.texto, largo: o.texto, disponible: true }));

  return (
    <div className="exi-descarga">
      <SelectorPeriodoExcel casillas={casillas} elegida={opcion.clave} texto={opcion.texto}
        anio={ex.anio} acumulado={ind.tipo === 'mensual'} alElegir={setElegida} />
      <button type="button" className="exi-excel" disabled={bajando}
        onClick={() => ex.descargar(clave, [ind.indicador], opcion.anio, opcion.mes)}>
        <IconoDescargar strokeWidth="2" /> {bajando ? 'Descargando…' : 'Descargar Excel'}
      </button>
    </div>
  );
};

export default SelectorExcelExtractor;
