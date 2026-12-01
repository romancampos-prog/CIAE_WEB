// Lo que responde src/api/indicadores/extractorApi.ts (copia de los modelos del backend).

export interface ArchivoDeIndicador {
  /** Nombre legible ("SUI-13"). */
  archivo: string;
  requerido: boolean;
  uso: string;
}

/** GET /Indicadores/extractor/indicadores. */
export interface IndicadorGenerarExtractor {
  indicador: string;
  categoria: string;
  nombreCategoria: string;
  titulo: string;
  periodicidad: string;
  descripcionPeriodicidad?: string | null;
  imagen: string;
  color: string;
  /** Tono apagado para modo oscuro (el fuerte no se lee sobre fondo oscuro). */
  colorOscuro: string;
  tipo: 'corte' | 'mensual';
  agrupacion: string;
  denominador: string;
  archivos: ArchivoDeIndicador[];
}

export type EstadoMesArchivo = 'completo' | 'parcial' | 'pendiente';

/** GET /Indicadores/extractor/estado-archivos: un archivo y su estado en cada mes. */
export interface ArchivoExtractor {
  archivo: string;
  prefijoArchivo: string;
  /** Cómo conviene llamar el archivo, con {MM} y {AAAA} por llenar (catalogos/archivos_extractor.json). */
  nombreSugerido: string;
  requerido: boolean;
  uso: string;
  indicadores: string[];
  meses: { mes: string; estado: EstadoMesArchivo; faltan?: string[] }[];
}

/** GET /Indicadores/extractor/estado-cortes: cada ventana de corte ("Junio 2026", ...). */
export interface EstadoCorte {
  mesCorte: string;
  anioCorte: number;
  mesesSubidos: number;
  mesesTotales: number;
  completo: boolean;
  corteYaGenerado: boolean;
  detalle: { mes: string; anio: number; subido: boolean }[];
}

/** Una unidad (o el total) en la vista previa: lo del archivo, lo que se reemplaza y el mes anterior. */
export interface ConteoUnidadVistaPrevia {
  unidad: string;
  archivo: number;
  /** null = ese mes no se había subido. */
  guardado: number | null;
  /** null = el mes anterior no está subido. */
  mesAnterior: number | null;
  /** Cambio fuerte contra el mes anterior (la regla viene en reglaAlerta). */
  alerta: boolean;
}

/** Un lado (numerador o denominador) de un indicador que sale del archivo. */
export interface LadoVistaPrevia {
  indicador: string;
  lado: 'numerador' | 'denominador';
  filasQueCuentan: number | null;
  /** Pasan los filtros pero su unidad no es del catálogo (otra delegación o vacía). */
  fueraDeCatalogo: number | null;
  /** Solo en los que se acomodan por fecha de ingreso. */
  sinFecha: number | null;
  unidades: ConteoUnidadVistaPrevia[];
  total: ConteoUnidadVistaPrevia | null;
  alertas: number;
  /** Lo que haría fallar a Generar con este archivo. */
  error: string | null;
}

/** POST /Indicadores/extractor/vista-previa: lo que trae el archivo, sin guardar nada. */
export interface VistaPreviaExtractor {
  archivo: string;
  nombreArchivo: string;
  anio: number;
  mes: string;
  /** "Febrero 2026". */
  mesAnterior: string;
  reglaAlerta: string;
  filasLeidas: number | null;
  periodo: { mes: number; anio: number; porcentaje: number } | null;
  /** null = el archivo no trae columnas de mes/año: no se pudo revisar. */
  periodoCoincide: boolean | null;
  yaSubido: boolean;
  errorArchivo: string | null;
  lados: LadoVistaPrevia[];
}

/** Lo que pasó con un indicador al procesar un archivo (POST /generar). */
export interface ResultadoIndicadorExtractor {
  indicador?: string;
  tipo?: 'corte' | 'mensual';
  error?: string;
  pendiente?: string;
  detalle?: string;
  total?: { numerador: number | null; denominador: number | null; '%': number | null; desempeno: string };
  numerador_por_unidad?: Record<string, number>;
  corte_generado?: boolean;
  cortes_recalculados?: string[];
}
