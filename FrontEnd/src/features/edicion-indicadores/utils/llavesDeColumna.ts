/*
 * Las condiciones y los grupos se guardan como {letra: dato}. Dos entradas no pueden tener la misma letra:
 * mientras no tenga letra, o la que se escribe ya sea de otra (al teclear "AB" se pasa por "A"), la entrada
 * lleva una llave provisional "_<n>" o "_<n>:A". Así nunca se fusionan ni se pierde una.
 */

export const letraDeLlave = (llave: string): string => (llave.startsWith('_') ? llave.split(':')[1] ?? '' : llave);

export const letraRepetida = (llave: string): boolean => llave.startsWith('_') && llave.includes(':');

/** Llave provisional que no choque con ninguna ("_0", "_1:A"…). */
export function llaveLibre(objeto: Record<string, unknown>, letra = ''): string {
  const ocupados = new Set(Object.keys(objeto).map(k => k.split(':')[0]));
  let n = 0;
  while (ocupados.has(`_${n}`)) n += 1;
  return letra ? `_${n}:${letra}` : `_${n}`;
}

/** Las que esperaban una letra que ya quedó libre la toman. */
function tomarLetrasLibres<T>(objeto: Record<string, T>): Record<string, T> {
  const usadas = new Set(Object.keys(objeto));
  return Object.fromEntries(Object.entries(objeto).map(([llave, dato]) => {
    const letra = letraDeLlave(llave);
    if (!letraRepetida(llave) || usadas.has(letra)) return [llave, dato];
    usadas.add(letra);
    return [letra, dato];
  }));
}

/** Cambia la letra de una entrada sin moverla de lugar y sin pisar a ninguna otra. */
export function cambiarLetra<T>(objeto: Record<string, T>, llave: string, letra: string, dato: T): Record<string, T> {
  const deOtra = Object.keys(objeto).some(k => k !== llave && k === letra);
  const nueva = letra && !deOtra ? letra : llaveLibre(objeto, letra);
  const final = letraDeLlave(llave) === letra ? llave : nueva;
  return tomarLetrasLibres(Object.fromEntries(Object.entries(objeto).map(([k, v]) => (k === llave ? [final, dato] : [k, v]))));
}

export function quitarLlave<T>(objeto: Record<string, T>, llave: string): Record<string, T> {
  return tomarLetrasLibres(Object.fromEntries(Object.entries(objeto).filter(([k]) => k !== llave)));
}
