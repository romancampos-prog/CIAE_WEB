// Pantalla de Generar Extractor: indicador con su ícono, panel de subida y estados de cada mes.

// propios
import type { IndicadorGenerarExtractor, ResultadoIndicadorExtractor } from '@/types/api/indicadores/extractor';

/** El indicador con la URL de su ícono ya resuelta. */
export interface IndicadorExtractor extends IndicadorGenerarExtractor {
  icono: string | null;
}

/** El archivo y mes elegidos en la tabla, para el panel de subida. */
export interface PanelSubida {
  /** Casilla que abrió la ventana. */
  ancla?: HTMLElement;
  archivo: string;
  prefijo: string;
  mes: string;
}

// Tipos propios de la pantalla (lo que responde el backend está en src/api/).

export interface ResultadoSubida {
  archivo: string;
  mes: string;
  anio: number;
  porIndicador: Record<string, ResultadoIndicadorExtractor>;
  mensaje: string;
}

export type ClaseEstado = 'ok' | 'oficial' | 'parcial' | 'pendiente' | 'falta' | 'curso' | 'futuro';

/** Lo último que se subió, para avisarlo fuera de la ventana de subida. */
export interface UltimaSubida {
  archivo: string;
  mes: string;
  indicadores: string[];
  /** 1 = primera vez; 2 o más = el mes se regeneró. */
  veces: number;
}
