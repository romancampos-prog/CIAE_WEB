// react
import { useEffect, useState } from 'react';

/** El valor, pero solo cuando dejó de cambiar `ms` milisegundos (para no pedir la vista previa en cada tecla). */
export function useValorRetrasado<T>(valor: T, ms: number): T {
  const [retrasado, setRetrasado] = useState(valor);

  useEffect(() => {
    const espera = setTimeout(() => setRetrasado(valor), ms);
    return () => clearTimeout(espera);
  }, [valor, ms]);

  return retrasado;
}
