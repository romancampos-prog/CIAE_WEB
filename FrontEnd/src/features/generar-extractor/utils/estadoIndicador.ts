// propios
import { MESES_LARGOS_ARR } from '@/features/indicadores';
import { numeroMes } from './textosExtractor';
import type { ArchivoExtractor } from '@/types/api/indicadores/extractor';
import type { IndicadorExtractor } from '@/types/pantallas/generarExtractor';

const SUBIDO = ['completo', 'oficial'];

/** Los meses de `cerrados` en que este archivo todavía no está subido. */
export const mesesSinArchivo = (archivo: ArchivoExtractor, cerrados: string[]) =>
  cerrados.filter(mes => !SUBIDO.includes(archivo.meses.find(m => m.mes === mes)?.estado ?? 'pendiente'));

/**
 * Lo que le falta a un indicador en TODOS los meses cerrados, no solo en el último: un mensual,
 * los meses sin generar; uno de corte (no se genera por mes), los meses sin alguno de sus archivos.
 */
export const mesesFaltantes = (
  ind: IndicadorExtractor, archivos: ArchivoExtractor[], generados: string[], cerrados: string[],
) => {
  if (ind.tipo === 'mensual') return cerrados.filter(mes => !generados.includes(numeroMes(mes)));
  const sinArchivo = new Set(archivos.flatMap(a => mesesSinArchivo(a, cerrados)));
  return MESES_LARGOS_ARR.filter(mes => sinArchivo.has(mes));
};

const cortos = (meses: string[]) => meses.map(m => m.slice(0, 3)).join(', ');

export const textoFaltan = (meses: string[]) => {
  if (!meses.length) return '✓ Al día';
  return meses.length > 3 ? `Faltan ${meses.length} meses` : `Falta ${cortos(meses)}`;
};

export const textoMeses = cortos;
