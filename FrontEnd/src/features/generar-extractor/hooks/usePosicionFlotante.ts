// react
import { useEffect, useState } from 'react';
import type { CSSProperties } from 'react';

const ANCHO = 440;
const SEPARACION = 12;
const ALTO_COMODO = 380;

/**
 * Coloca la ventana junto a la casilla que se tocó: abajo si cabe, si no arriba; en pantallas
 * angostas o sin lugar, al centro. Se recalcula al desplazar la página.
 */
const calcular = (ancla?: HTMLElement | null): { ventana: CSSProperties; flecha?: CSSProperties; lado: 'abajo' | 'arriba' | 'centro' } => {
  const centrada = { ventana: {}, lado: 'centro' as const };
  if (!ancla?.isConnected || window.innerWidth <= 768) return centrada;

  const r = ancla.getBoundingClientRect();
  if (r.bottom < 0 || r.top > window.innerHeight) return centrada;
  const abajo = window.innerHeight - r.bottom - SEPARACION * 2;
  const arriba = r.top - SEPARACION * 2;
  if (Math.max(abajo, arriba) < 300) return centrada;

  const ancho = Math.min(ANCHO, window.innerWidth - SEPARACION * 2);
  const medio = r.left + r.width / 2;
  const left = Math.min(Math.max(medio - ancho / 2, SEPARACION), window.innerWidth - ancho - SEPARACION);
  const flecha = { left: medio - 7 };

  return abajo >= ALTO_COMODO || abajo >= arriba
    ? { lado: 'abajo', ventana: { left, width: ancho, top: r.bottom + SEPARACION, maxHeight: abajo }, flecha: { ...flecha, top: r.bottom + SEPARACION - 7 } }
    : { lado: 'arriba', ventana: { left, width: ancho, bottom: window.innerHeight - r.top + SEPARACION, maxHeight: arriba }, flecha: { ...flecha, top: r.top - SEPARACION - 7 } };
};

export function usePosicionFlotante(ancla?: HTMLElement | null) {
  const [posicion, setPosicion] = useState(() => calcular(ancla));

  useEffect(() => {
    const recalcular = () => setPosicion(calcular(ancla));
    window.addEventListener('resize', recalcular);
    window.addEventListener('scroll', recalcular, true);
    return () => {
      window.removeEventListener('resize', recalcular);
      window.removeEventListener('scroll', recalcular, true);
    };
  }, [ancla]);

  return posicion;
}
