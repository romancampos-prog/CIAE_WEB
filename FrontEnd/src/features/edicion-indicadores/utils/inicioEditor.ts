// react
import type { ComponentType } from 'react';
// propios
import { IconoFuenteArchivo, IconoFuenteCaptura, IconoFuenteFtp, IconoFuentePoblacion, IconoSinFuente } from '@/components/icons';
import type { PropsIcono } from '@/components/icons';
import type { IndicadorEnLista } from '@/types/api/edicion/edicion';

export type AccionInicio = 'editar' | 'nuevo';

export interface DatosFuente { texto: string; clase: string; Icono: ComponentType<PropsIcono> }

// Fuente tal como viene en el mapeo -> etiqueta, color (clase ei-pildora--*) e ícono
const FUENTES: Record<string, DatosFuente> = {
  ftp:                { texto: 'FTP',         clase: 'ftp',       Icono: IconoFuenteFtp },
  extractor:          { texto: 'Archivo',     clase: 'archivo',   Icono: IconoFuenteArchivo },
  xlsxWeb:            { texto: 'Archivo',     clase: 'archivo',   Icono: IconoFuenteArchivo },
  poblacionInfoSalud: { texto: 'Población',   clase: 'poblacion', Icono: IconoFuentePoblacion },
  censoDM:            { texto: 'Censo DM',    clase: 'poblacion', Icono: IconoFuentePoblacion },
  capturaWeb:         { texto: 'Captura',     clase: 'captura',   Icono: IconoFuenteCaptura },
  sinFuente:          { texto: 'Sin generar', clase: 'gris',      Icono: IconoSinFuente },
};

export const datosDeFuente = (fuente: string): DatosFuente => FUENTES[fuente] ?? { texto: fuente, clase: 'gris', Icono: IconoSinFuente };

/** Las que se explican en la leyenda de la barrita de cada familia. */
export const FUENTES_DE_LEYENDA = ['ftp', 'extractor', 'poblacionInfoSalud', 'capturaWeb', 'sinFuente'];

export const NOMBRE_CARPETA: Record<string, string> = {
  ftp: 'FTP', iaas: 'IAAS', extractor: 'Extractor', sin_generar: 'Sin generar (solo ficha)',
};

/** Siguiente número libre de la familia: DM 05 -> "DM 06". */
export function claveSugerida(familia: string, indicadores: IndicadorEnLista[]): string {
  const numeros = indicadores.filter(i => i.familia === familia).map(i => Number(i.clave.split(' ').at(-1)) || 0);
  return `${familia} ${String(Math.max(0, ...numeros) + 1).padStart(2, '0')}`;
}

/** La carpeta donde la familia tiene más indicadores (un indicador nuevo casi siempre va ahí). */
export function carpetaSugerida(familia: string, indicadores: IndicadorEnLista[], carpetas: string[]): string {
  const cuenta: Record<string, number> = {};
  for (const i of indicadores) if (i.familia === familia && i.carpeta !== 'sin_generar') cuenta[i.carpeta] = (cuenta[i.carpeta] ?? 0) + 1;
  const masUsada = Object.entries(cuenta).sort((a, b) => b[1] - a[1])[0]?.[0];
  return masUsada ?? carpetas[0] ?? 'ftp';
}

/** Cuántos lados (num + den) de la familia salen de cada fuente: para la barrita de colores. */
export function fuentesDeFamilia(inds: IndicadorEnLista[]): [string, number][] {
  const cuenta: Record<string, number> = {};
  for (const i of inds) for (const f of [i.fuenteNumerador, i.fuenteDenominador]) {
    const clase = datosDeFuente(f).clase;
    cuenta[clase] = (cuenta[clase] ?? 0) + 1;
  }
  return Object.entries(cuenta);
}

export const coincide = (i: IndicadorEnLista, texto: string) => {
  const q = texto.trim().toLowerCase();
  return !q || `${i.clave} ${i.titulo}`.toLowerCase().includes(q);
};

// Los últimos indicadores abiertos (solo comodidad de este navegador)
const LLAVE_RECIENTES = 'editorIndicadores.recientes';

export function leerRecientes(): string[] {
  try { return JSON.parse(localStorage.getItem(LLAVE_RECIENTES) ?? '[]') as string[]; } catch { return []; }
}

export function guardarReciente(clave: string): string[] {
  const lista = [clave, ...leerRecientes().filter(c => c !== clave)].slice(0, 4);
  try { localStorage.setItem(LLAVE_RECIENTES, JSON.stringify(lista)); } catch { /* sin almacenamiento: no pasa nada */ }
  return lista;
}
