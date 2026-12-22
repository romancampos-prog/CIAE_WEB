/** ["HOSP 01", "HOSP 04", "DM 04"] -> [{ clave: "HOSP 01 · 04", primero: "HOSP 01" }, { clave: "DM 04", primero: "DM 04" }]: la familia se dice una sola vez. */
export const agruparPorFamilia = (claves: string[]): { clave: string; primero: string }[] => {
  const grupos = new Map<string, string[]>();
  for (const clave of claves) {
    const corte = clave.lastIndexOf(' ');
    const familia = corte > 0 ? clave.slice(0, corte) : clave;
    grupos.set(familia, [...(grupos.get(familia) ?? []), corte > 0 ? clave.slice(corte + 1) : '']);
  }
  return [...grupos].map(([familia, numeros]) => ({
    clave: numeros[0] ? `${familia} ${numeros.join(' · ')}` : familia,
    primero: numeros[0] ? `${familia} ${numeros[0]}` : familia,
  }));
};

/** Lo mismo en una sola línea de texto: "HOSP 01 · 04 · 05, DM 04". */
export const textoPorFamilia = (claves: string[]): string => agruparPorFamilia(claves).map(g => g.clave).join(', ');
