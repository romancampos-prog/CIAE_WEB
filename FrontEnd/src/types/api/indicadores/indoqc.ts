// Lo que responde src/api/indicadores/indoqcApi.ts (copia de los modelos del backend).

/** Una unidad que se captura: la clave como sale en INDOQC y el nombre con que se guarda. */
export interface UnidadIndoqc {
  clave: string;
  nombre: string;
}

/** GET /Indicadores/indoqc/indicadores. */
export interface IndicadorGenerarIndoqc {
  indicador: string;
  categoria: string;
  nombreCategoria: string;
  titulo: string;
  periodicidad: string;
  descripcionPeriodicidad: string | null;
  imagen: string;
  color: string;
  colorOscuro: string;
  /** En qué menú de INDOQ Central está, qué reporte elegir y con qué filtro de unidades. */
  menu: string;
  tipoReporte: string;
  filtroUnidades: string;
  /** Encabezados de las columnas de INDOQC de donde sale cada valor. */
  columnaNumerador: string;
  columnaDenominador: string;
  unidades: UnidadIndoqc[];
}

/** Valores de una unidad; null = sin capturar. */
export interface ValoresUnidadIndoqc {
  numerador: number | null;
  denominador: number | null;
}

/** GET /Indicadores/indoqc/captura: lo guardado del mes y las fechas a poner en INDOQC. */
export interface CapturaMesIndoqc {
  fechaInicial: string;
  fechaFinal: string;
  guardado: boolean;
  valores: Record<string, ValoresUnidadIndoqc>;
  /** Meses del año con captura, "01".."12". */
  mesesGuardados: string[];
}

export type ColorSemaforo = 'Esperado' | 'Medio' | 'Bajo' | 'Gris';

/** POST vista-previa / guardar: resultado por unidad (y TOTAL_OOAD). */
export interface ResultadoUnidadIndoqc extends ValoresUnidadIndoqc {
  resultado: number | null;
  color: ColorSemaforo;
}

/** POST /Indicadores/indoqc/leer-tabla. */
export interface TablaPegadaIndoqc {
  valores: Record<string, ValoresUnidadIndoqc>;
  /** Claves con datos que no son de este indicador. */
  noReconocidas: string[];
  /** Unidades del indicador que no venían en la tabla. */
  faltantes: string[];
}
