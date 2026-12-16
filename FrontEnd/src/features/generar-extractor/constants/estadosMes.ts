// propios
import type { EstadoMesArchivo } from '@/types/api/indicadores/extractor';
import type { ClaseEstado } from '@/types/pantallas/generarExtractor';

// Cómo se ve cada estado de mes que manda /estado-archivos.
export const ESTADO_MES: Record<EstadoMesArchivo, { clase: ClaseEstado; texto: string }> = {
  completo:      { clase: 'ok',       texto: 'Subido' },
  oficial:       { clase: 'oficial',  texto: 'Cifra oficial (sin archivo)' },
  parcial:       { clase: 'parcial',  texto: 'Incompleto' },
  pendiente:     { clase: 'pendiente', texto: 'Pendiente' },
};
// Sin archivo: no es lo mismo un mes que ya cerró (hay que subirlo) que el que va corriendo.
export const ESTADO_FALTA = { clase: 'falta' as ClaseEstado, texto: 'Falta subir' };
export const ESTADO_CURSO = { clase: 'curso' as ClaseEstado, texto: 'En curso, todavía no cierra' };
export const ESTADO_FUTURO = { clase: 'futuro' as ClaseEstado, texto: 'Todavía no llega' };

// Qué dice el panel lateral sobre el mes elegido antes de subir.
export const DESCRIPCION_ESTADO: Record<EstadoMesArchivo, string> = {
  completo:     'Este mes ya está subido.',
  oficial:      'Este mes tiene la cifra del reporte oficial, no un archivo subido: súbelo para calcularlo con tus datos.',
  parcial:      'Este mes está incompleto: vuelve a subirlo para generarlo.',
  pendiente:    'Este mes todavía no se ha subido.',
};
