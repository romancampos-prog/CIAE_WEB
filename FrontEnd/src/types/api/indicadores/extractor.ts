// Lo que responde src/api/indicadores/extractorApi.ts (copia de los modelos del backend).

/** Lo que aporta un archivo a un indicador. */
export type PapelArchivo = 'numerador' | 'denominador' | 'ambos';

export interface ArchivoDeIndicador {
  /** Nombre legible ("SUI-13"). */
  archivo: string;
  /** De qué plataforma se baja ("InfoSalud / IFU", "Extractor", "INDOQ"). */
  plataforma?: string | null;
  requerido: boolean;
  uso: string;
  papel: PapelArchivo;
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
  /** Ya en orden: primero el del numerador. */
  archivos: ArchivoDeIndicador[];
  /** De dónde sale el denominador cuando no es de un archivo (población, censo). */
  denominadorSinArchivo: string | null;
  /** Su denominador es el Censo de pacientes con DM, que se sube aparte. */
  usaCensoDm?: boolean;
}

/**
 * 'oficial': sin archivo subido, pero el mes tiene la cifra del reporte oficial.
 * 'previo': todavía sin definitivo, solo el avance de una semana.
 */
export type EstadoMesArchivo = 'completo' | 'parcial' | 'pendiente' | 'oficial' | 'previo';

/** Un mes de un archivo en /estado-archivos. */
export interface MesArchivo {
  mes: string;
  estado: EstadoMesArchivo;
  /** Solo en 'previo': de qué semana es lo que se subió. */
  semana?: number | null;
  faltan?: string[];
  periodo?: string | null;
  veces?: number;
}

/** GET /Indicadores/extractor/estado-archivos: un archivo y su estado en cada mes. */
export interface ArchivoExtractor {
  archivo: string;
  prefijoArchivo: string;
  /** Cómo conviene llamar el archivo, con {MM} y {AAAA} por llenar (catalogos/archivos_extractor.json). */
  nombreSugerido: string;
  requerido: boolean;
  /** Un solo archivo trae todos los meses (Parte II): al subirlo se generan los meses cerrados. */
  todoElAnio?: boolean;
  /** El archivo no dice de qué mes es: se confirma al subirlo y reemplazarlo pide contraseña de administrador. */
  confirmarMes?: boolean;
  /** Se puede subir por semana mientras su mes no cierra (el IFU y la Parte II no). */
  admitePrevio?: boolean;
  uso: string;
  indicadores: string[];
  plataforma?: string | null;
  /** Pasos para bajar el archivo, si hace falta decirlos (INDOQC). */
  instrucciones?: string | null;
  /** Nombre exacto del reporte en la plataforma de origen, para no elegir otro parecido. */
  reportes?: string[] | null;
  meses: MesArchivo[];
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
