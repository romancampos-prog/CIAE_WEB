// Lo que responden src/api/edicion/*Api.ts (BackEnd/edicion/). El bloque de un indicador va tal cual
// está en el mapeo: solo se tipa lo que el editor toca; lo demás se conserva (índice [clave: string]).

import type { Restricciones } from '@/types/api/indicadores/ftp';

export interface DetalleFtp {
  hoja?: string;
  modoExtraccion?: string;
  columna?: string;
  buscar?: string;
  columna_dato?: string[];
  fila?: number[];
  encabezado?: number;
  /** Nombre del encabezado de cada letra usada, para validar que la columna no se movió. */
  nombresColumna?: Record<string, string>;
  [clave: string]: unknown;
}

export interface CondicionFiltro {
  tipo?: string;
  filtro?: unknown;
  nombreColumna?: string;
  [clave: string]: unknown;
}

/** La misma condición revisada en varias columnas: pasa si alguna cumple (CUALQUIERA) o si ninguna (NINGUNA). */
export interface GrupoColumnas {
  coincidencia: 'CUALQUIERA' | 'NINGUNA';
  tipo: string;
  filtro: unknown;
  /** {letra: nombre del encabezado}. */
  columnas: Record<string, string>;
}

/** Neonatal 04: cada defunción cuenta en el mes del reporte de su nacimiento (el denominador solo lleva desfaseMeses). */
export interface MesDelReporte {
  columnaFechaNacimiento?: string;
  columnaFechaDefuncion?: string;
  diaDeCorte?: number;
  desfaseMeses?: number;
  edadMaximaDias?: number;
}

export interface LadoReporte {
  fuente?: string;
  /** FTP: {código: detalle}; Extractor: clave del archivo ("SUI_13"). */
  archivo?: Record<string, DetalleFtp> | string;
  nombreArchivo?: string;
  modoExtraccion?: string;
  encabezado?: number;
  agrupacion?: string;
  columnaMesDeConteo?: string;
  filtroColumna?: Record<string, CondicionFiltro>;
  filtroGrupoColumnas?: GrupoColumnas[];
  /** Cada alternativa es un juego de condiciones; la fila cuenta si cumple al menos una. */
  filtroAlternativas?: Record<string, CondicionFiltro>[];
  catalogoUnidades?: string;
  columnasPeriodo?: { mes: string; anio: string };
  mesDelReporte?: MesDelReporte;
  ceroEsSinDato?: boolean;
  /** Tomar un valor por unidad (IAAS): {letra: {filtro: catálogo, nombreColumna}} y {letra: nombre}. */
  columnaUnidad?: Record<string, CondicionFiltro>;
  tomarValor?: Record<string, string>;
  sexo?: Record<string, string[]>;
  gruposEdad?: string[];
  [clave: string]: unknown;
}

export interface Operacion {
  numerador: string;
  denominador: string;
  resultado: string;
  [clave: string]: unknown;
}

export interface ReporteIndicador {
  numerador?: LadoReporte;
  denominador?: LadoReporte;
  operacion?: Operacion;
  [clave: string]: unknown;
}

export type ReglasSemaforo = Record<string, string | null>;
/** {nivel: regla} para todo el año, o {mes / tipo de unidad: {nivel: regla}}. */
export type Semaforo = Record<string, string | null | ReglasSemaforo>;

export interface BloqueIndicador {
  periodicidad?: string;
  informacion?: Record<string, string>;
  reporte?: ReporteIndicador;
  semaforo?: Semaforo;
  [clave: string]: unknown;
}

export interface IndicadorEnLista {
  clave: string;
  familia: string;
  carpeta: string;
  titulo: string;
  fuenteNumerador: string;
  fuenteDenominador: string;
  /** En palabras, para las tarjetas: "CP02 · columna CQ", "SUI_13 · filtra por edadAnios y tipoIngreso". */
  resumenNumerador: string;
  resumenDenominador: string;
  /** dd/mm/aaaa; vacío si nunca se ha cambiado. */
  fechaModificacion: string;
}

export interface FamiliaEdicion {
  nombre: string;
  /** Nombre del ícono de la familia ("icono_dm.png"); se traduce con urlIcono. */
  imagen: string;
  color: string;
  colorOscuro: string;
}

export interface ListaEdicion {
  indicadores: IndicadorEnLista[];
  familias: Record<string, FamiliaEdicion>;
}

export interface IndicadorAbierto {
  clave: string;
  carpeta: string;
  archivo: string;
  indicador: BloqueIndicador;
}

export interface ResultadoGuardado {
  clave: string;
  version?: string;
  cambios?: string[];
}

export interface VersionHistorial {
  version: string;
  fecha: string;
  usuario: string;
  resumen: string[];
}

export interface ReporteDelCatalogo {
  codigo: string;
  nombre: string;
  usadoEn: string[];
  conEncabezados: boolean;
}

export interface CatalogoReportesFtp {
  carpetas: { carpeta: string; reportes: ReporteDelCatalogo[] }[];
}

export interface EncabezadosReporte {
  reporte: string;
  hojas: Record<string, { primeraFilaDatos: number | null; columnas: Record<string, string> }>;
}

export interface EncabezadosEjemplo {
  archivo: string;
  fila: number;
  hojas: Record<string, Record<string, string>>;
}

export interface OpcionConNombre {
  clave: string;
  nombre: string;
  descripcion?: string;
}

export interface OpcionesEditor {
  fuentes: OpcionConNombre[];
  modosFtp: OpcionConNombre[];
  /** Cómo se saca el dato de un Excel que se sube: contar filas o tomar un valor por unidad. */
  modosArchivo: OpcionConNombre[];
  catalogosUnidades: OpcionConNombre[];
  reglasFiltro: OpcionConNombre[];
  periodicidades: string[];
  gruposEdad: string[];
  sexos: string[];
  archivosExtractor: OpcionConNombre[];
  carpetas: string[];
}

/** Una unidad en «Probar con un mes»: lo que saldría con lo editado y lo que ya está generado de ese mes. */
export interface UnidadProbada {
  unidad: string;
  numerador: number | null;
  denominador: number | null;
  resultado: number | null;
  color: string;
  guardado: { numerador: number | null; denominador: number | null; resultado: number | null; color: string | null } | null;
  errorCalculo: string | null;
}

/** POST /edicion/indicadores/probar: no guarda nada. */
export interface ResultadoPrueba {
  mes: string;
  ano: number;
  hayGuardado: boolean;
  cambian: number;
  unidades: UnidadProbada[];
  restricciones: Restricciones;
}

