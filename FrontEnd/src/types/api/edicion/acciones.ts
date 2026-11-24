// Tipos de /edicion/acciones (BackEnd/edicion/Controller/edicion_acciones_Controller.py).

export interface ClaveDeAccion {
  clave: string;
  descripcion: string;
  grupo: string;
  /** "#0e7490"; vacío si no tiene (se ve gris en Acciones). */
  color: string;
  enCatalogo: boolean;
}

export interface ColumnaDeAccion {
  letra: string;
  /** Tal cual el encabezado del reporte: la extracción lo exige igual. */
  nombre: string;
  icono: string;
  etiqueta: string;
  esFecha: boolean;
  esClave: boolean;
}

export interface ReporteDeAccion {
  codigo: string;
  /** Renglón de Excel donde están los encabezados (1 = el primero). */
  encabezado: number;
  columnaClaves: { letra: string; nombre: string };
  claves: ClaveDeAccion[];
  columnas: ColumnaDeAccion[];
}

export interface ClaveDelCatalogo {
  clave: string;
  descripcion: string;
  grupo: string;
}

export interface AccionesParaEditar {
  extraccion: string;
  reportes: ReporteDeAccion[];
  catalogoClaves: ClaveDelCatalogo[];
  iconos: string[];
}

export interface CambioDeAcciones {
  version: string;
  cambios: string[];
}

export interface NuevaClaveAccion {
  extraccion: string;
  reporte: string;
  clave: string;
  color: string | null;
  password: string;
}

export interface NuevaColumnaAccion {
  extraccion: string;
  reporte: string;
  letra: string;
  nombre: string;
  icono: string | null;
  etiqueta: string | null;
  password: string;
}
