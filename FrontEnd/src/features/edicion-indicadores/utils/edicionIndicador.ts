// propios
import type { BloqueIndicador, CondicionFiltro, DetalleFtp, LadoReporte } from '@/types/api/edicion/edicion';

export type Lado = 'numerador' | 'denominador';
export const LADOS: Lado[] = ['numerador', 'denominador'];

/** Las cuatro formas en que el usuario piensa la fuente; "archivo" junta extractor (Extractor) y xlsxWeb (IAAS). */
export type TipoFuente = 'ftp' | 'archivo' | 'poblacion' | 'captura' | 'censo';

export function tipoDeFuente(lado: LadoReporte | undefined): TipoFuente {
  switch (lado?.fuente) {
    case 'ftp': return 'ftp';
    case 'poblacionInfoSalud': return 'poblacion';
    case 'capturaWeb': return 'captura';
    case 'censoDM': return 'censo';
    case 'extractor': case 'xlsxWeb': return 'archivo';
    default: return 'captura';
  }
}

/** Lado nuevo vacío al cambiar de fuente. El archivo es de IAAS (xlsxWeb) si el indicador vive en iaas/. */
export function ladoVacio(tipo: TipoFuente, carpeta: string): LadoReporte {
  if (tipo === 'ftp') return { fuente: 'ftp', archivo: {} };
  if (tipo === 'poblacion') return { fuente: 'poblacionInfoSalud', sexo: { Todos: [] } };
  if (tipo === 'archivo') {
    return carpeta === 'iaas'
      ? { fuente: 'xlsxWeb', nombreArchivo: '', modoExtraccion: 'FILTRO_CONTEO', encabezado: 1, filtroColumna: {} }
      : { fuente: 'extractor', archivo: 'SUI_13', modoExtraccion: 'FILTRO_CONTEO', encabezado: 1, agrupacion: '', filtroColumna: {} };
  }
  return { fuente: 'capturaWeb' };
}

export function reportesFtp(lado: LadoReporte): Record<string, DetalleFtp> {
  return typeof lado.archivo === 'object' && lado.archivo ? lado.archivo : {};
}

export function valoresDeFiltro(condicion: CondicionFiltro): (string | number)[] {
  const { filtro } = condicion;
  if (Array.isArray(filtro)) return filtro as (string | number)[];
  return filtro === null || filtro === undefined || filtro === '' ? [] : [filtro as string | number];
}

/** Lo que el editor todavía no muestra pero sí se conserva al guardar (se ve en el aviso del lado). */
const AVANZADOS: Record<string, string> = {
  filtroGrupoColumnas: 'grupos de columnas (alguna / ninguna cumple)',
  filtroAlternativas: 'condiciones alternativas («o»)',
  catalogoUnidades: 'catálogo de unidades',
  columnasPeriodo: 'columnas de mes y año para validar el periodo',
  mesDelReporte: 'reglas de mes por nacimiento o defunción',
  ceroEsSinDato: 'cero cuenta como «sin dato»',
  columnaUnidad: 'columna de unidad',
  tomarValor: 'tomar valor por unidad',
};

export function opcionesAvanzadas(lado: LadoReporte): string[] {
  return Object.keys(AVANZADOS).filter(clave => clave in lado).map(clave => AVANZADOS[clave]);
}

const LETRA = /^[A-Z]{1,3}$/;
export const esLetraDeColumna = (texto: string) => LETRA.test(texto);
const normalizar = (texto: string) => texto.trim().toUpperCase().replace(/\s+/g, ' ');

export interface EstadoColumna { tono: 'ok' | 'aviso' | 'neutro'; texto: string }

/** Compara letra + nombre contra los encabezados de referencia (si los hay). */
export function estadoDeColumna(letra: string, nombre: string, referencia: Record<string, string> | null): EstadoColumna {
  if (!letra) return { tono: 'neutro', texto: 'falta la letra' };
  if (!esLetraDeColumna(letra)) return { tono: 'aviso', texto: 'letra no válida' };
  if (!referencia) return { tono: 'neutro', texto: nombre ? 'se revisa al generar' : 'sin nombre' };
  const real = referencia[letra];
  if (real === undefined) return { tono: 'aviso', texto: 'esa letra no tiene encabezado' };
  if (!nombre) return { tono: 'aviso', texto: 'falta el nombre' };
  if (normalizar(real) === normalizar(nombre)) return { tono: 'ok', texto: '✓ coincide' };
  const otra = Object.entries(referencia).find(([, texto]) => normalizar(texto) === normalizar(nombre));
  return { tono: 'aviso', texto: otra ? `ese nombre está en ${otra[0]}` : `en ${letra} dice «${real.slice(0, 40)}»` };
}

/** Fórmula sencilla: round((numerador / denominador) * factor, decimales). null si es especial. */
export function leerFormulaSencilla(resultado: string): { factor: string; decimales: string } | null {
  const m = /^round\(\(numerador \/ denominador\)(?: \* (\d+))?, (\d+)\)$/.exec(resultado.trim());
  return m ? { factor: m[1] ?? '1', decimales: m[2] } : null;
}

export function armarFormulaSencilla(factor: string, decimales: string): string {
  return `round((numerador / denominador)${factor === '1' ? '' : ` * ${factor}`}, ${decimales})`;
}

/** Resultado de ejemplo de la fórmula con numerador 37 y denominador 54,812 (solo fórmulas sencillas). */
export function ejemploDeFormula(resultado: string): string {
  const sencilla = leerFormulaSencilla(resultado);
  if (!sencilla) return 'se calcula al generar';
  const valor = (37 / 54812) * Number(sencilla.factor);
  return valor.toLocaleString('es-MX', { maximumFractionDigits: Number(sencilla.decimales), minimumFractionDigits: Number(sencilla.decimales) });
}

/** Una línea por dato que cambió entre dos versiones del indicador (igual que el historial del backend). */
export function resumenDeCambios(antes: unknown, despues: unknown, ruta = '', salida: string[] = []): string[] {
  if (JSON.stringify(antes) === JSON.stringify(despues)) return salida;
  const esObjeto = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
  if (esObjeto(antes) && esObjeto(despues)) {
    for (const clave of new Set([...Object.keys(antes), ...Object.keys(despues)])) {
      if (clave !== 'fechaModificacion') resumenDeCambios(antes[clave], despues[clave], ruta ? `${ruta}.${clave}` : clave, salida);
    }
    return salida;
  }
  const corto = (v: unknown) => { const t = v === undefined ? '—' : JSON.stringify(v); return t.length > 80 ? `${t.slice(0, 77)}…` : t; };
  salida.push(`${ruta}: ${corto(antes)} → ${corto(despues)}`);
  return salida;
}

export const copiaProfunda = <T,>(valor: T): T => structuredClone(valor);

/** Indicador nuevo en blanco (o copia de otro) listo para editar. */
export function indicadorNuevo(clave: string, base: BloqueIndicador | null, periodicidad: string): BloqueIndicador {
  if (base) {
    const copia = copiaProfunda(base);
    const titulo = copia.informacion?.titulo ?? '';
    copia.informacion = { ...copia.informacion, titulo: titulo.replace(/^[^-]+-/, `${clave} -`) };
    return copia;
  }
  return {
    periodicidad,
    informacion: { titulo: `${clave} - ` },
    reporte: {
      numerador: { fuente: 'ftp', archivo: {} },
      denominador: { fuente: 'ftp', archivo: {} },
      operacion: { numerador: 'numerador', denominador: 'denominador', resultado: armarFormulaSencilla('100', '2') },
    },
    semaforo: { Esperado: '', Medio: null, Bajo: '' },
  };
}
