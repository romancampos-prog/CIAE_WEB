/**
 * Verifica si un mes está disponible para selección según el año y la fecha actual.
 * Un mes queda disponible a partir del día 25 del mismo mes.
 */
export function mesDisponible(
  mesNum: number,
  anioSel: string | number,
  { anioActual, mesHoy, diaHoy }: { anioActual: number; mesHoy: number; diaHoy: number },
): boolean {
  if (parseInt(String(anioSel)) < anioActual) return true;
  if (mesNum < mesHoy) return true;
  if (mesNum === mesHoy && diaHoy >= 25) return true;
  return false;
}
