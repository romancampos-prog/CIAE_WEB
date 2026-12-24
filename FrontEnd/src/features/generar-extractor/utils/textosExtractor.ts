// propios
import type { EstadoMesArchivo, ResultadoIndicadorExtractor } from '@/types/api/indicadores/extractor';
import type { ClaseEstado } from '@/types/pantallas/generarExtractor';
import { MESES_LARGOS_ARR } from '@/features/indicadores';

/** "Junio" -> "06". */
export const numeroMes = (mes: string): string => String(MESES_LARGOS_ARR.indexOf(mes) + 1).padStart(2, '0');

/** "Materna 04 - Cobertura de..." -> "Cobertura de...": la clave ya va arriba en la tarjeta. */
export const tituloSinClave = (titulo = ''): string => titulo.replace(/^[^-–]*?\d+\s*[-–]\s*/, '');

/** "Mensual - Mensual Acumulado: dato de cada mes..." -> "Dato de cada mes...": la periodicidad ya va en la etiqueta. */
export const explicacionPeriodo = (texto = ''): string => {
  const despues = texto.includes(':') ? texto.slice(texto.indexOf(':') + 1).trim() : texto;
  return despues.charAt(0).toUpperCase() + despues.slice(1);
};

/** Qué dice la ventana sobre el mes antes de subirlo; null si no hay nada que avisar. */
export const avisoDelMes = (estado: EstadoMesArchivo | undefined, mesAbierto: boolean): { clase: ClaseEstado; texto: string } | null => {
  if (estado === 'previo') {
    return mesAbierto
      ? { clase: 'previo', texto: 'Este mes solo tiene el avance de una semana. Puedes subir otra semana o, cuando cierre, el definitivo.' }
      : { clase: 'parcial', texto: 'Este mes ya cerró y solo tiene el avance de una semana: sube el definitivo.' };
  }
  if (estado === 'parcial') return { clase: 'parcial', texto: 'Este mes está incompleto: vuelve a subirlo para generarlo.' };
  if (estado === 'oficial') return { clase: 'oficial', texto: 'Este mes tiene la cifra del reporte oficial, no un archivo subido: súbelo para calcularlo con tus datos.' };
  if (estado === 'pendiente' && mesAbierto) return { clase: 'previo', texto: 'Este mes todavía no cierra: al elegir el archivo dirás de qué semana es, o si ya es el definitivo.' };
  return null;
};

/** Lo que pasó con un indicador al procesar el archivo, en una línea y con su tono. */
export const resumenIndicador = (r: ResultadoIndicadorExtractor): { texto: string; tono: 'error' | 'progreso' | 'completo' } => {
  if (r.error) return { texto: r.error, tono: 'error' };
  if (r.pendiente) return { texto: r.pendiente, tono: 'progreso' };
  // Archivo de todo el año: no hay un solo total, solo qué meses quedaron.
  if (r.tipo === 'mensual' && !r.total && r.detalle) return { texto: r.detalle, tono: 'completo' };
  if (r.tipo === 'mensual' && r.total) {
    return { texto: `Mes generado.${r.detalle ? ` ${r.detalle}` : ''}`, tono: 'completo' };
  }
  const casos = Object.values(r.numerador_por_unidad ?? {}).reduce((a, b) => a + b, 0);
  if (r.corte_generado) return { texto: `${casos} casos. Se generó el corte.`, tono: 'completo' };
  const recalc = r.cortes_recalculados?.length ? ` Se recalculó el corte ${r.cortes_recalculados.join(', ')}.` : '';
  return { texto: `${casos} casos. Numerador guardado.${recalc}`, tono: 'completo' };
};
