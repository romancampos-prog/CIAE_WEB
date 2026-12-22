// react
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
// propios
import { IconoCalendario, IconoChevronAbajo } from '@/components/icons';

interface Props {
  /** Todas las casillas de la rejilla en orden de calendario; las no disponibles salen apagadas. */
  casillas: { clave: string; corto: string; largo: string; disponible: boolean }[];
  elegida: string;
  /** Texto del botón cerrado, ej. «Hasta junio» o «Corte Junio». */
  texto: string;
  anio: number;
  /** Con meses (acumulado) se tiñen los anteriores al elegido; los cortes son independientes. */
  acumulado: boolean;
  alElegir: (clave: string) => void;
}

/** Botón que abre una rejilla para elegir hasta qué mes o corte se descarga el Excel. */
const SelectorPeriodoExcel = ({ casillas, elegida, texto, anio, acumulado, alElegir }: Props) => {
  const [abierto, setAbierto] = useState(false);
  const raiz = useRef<HTMLDivElement>(null);
  const boton = useRef<HTMLButtonElement>(null);
  const posElegida = casillas.findIndex(c => c.clave === elegida);
  const columnas = acumulado ? 4 : 2;

  useEffect(() => {
    if (!abierto) return;
    raiz.current?.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus();
    const fuera = (e: PointerEvent) => {
      if (!raiz.current?.contains(e.target as Node)) setAbierto(false);
    };
    document.addEventListener('pointerdown', fuera);
    return () => document.removeEventListener('pointerdown', fuera);
  }, [abierto]);

  const cerrar = () => {
    setAbierto(false);
    boton.current?.focus();
  };

  const alTeclear = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Escape') {
      cerrar();
      return;
    }
    const salto = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -columnas, ArrowDown: columnas }[e.key];
    const desde = (e.target as HTMLElement).dataset.pos;
    if (!salto || desde === undefined) return;
    e.preventDefault();
    let pos = Number(desde) + salto;
    while (casillas[pos] && !casillas[pos].disponible) pos += salto;
    raiz.current?.querySelector<HTMLButtonElement>(`[data-pos="${pos}"]`)?.focus();
  };

  return (
    <div className="exi-periodo" ref={raiz}
      onKeyDown={abierto ? alTeclear : undefined}
      onBlur={e => { if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setAbierto(false); }}>
      <button type="button" ref={boton} className="exi-periodo-boton" aria-haspopup="dialog" aria-expanded={abierto}
        aria-label={`Hasta qué periodo descargar: ${texto}`} onClick={() => setAbierto(!abierto)}>
        <IconoCalendario tamano={16} />
        {texto}
        <IconoChevronAbajo tamano={14} className="exi-periodo-flecha" />
      </button>
      {abierto && (
        <div className="exi-periodo-panel" role="dialog" aria-label="Elegir periodo del Excel" tabIndex={-1}>
          <p className="exi-periodo-titulo">
            <span>{acumulado ? 'Descargar hasta' : 'Descargar el corte'}</span>
            <strong>{anio}</strong>
          </p>
          <div className={`exi-periodo-rejilla${acumulado ? '' : ' exi-periodo-rejilla--cortes'}`}>
            {casillas.map((c, pos) => (
              <button key={c.clave} type="button" data-pos={pos} disabled={!c.disponible}
                className={`exi-periodo-casilla${acumulado && c.disponible && pos < posElegida ? ' exi-periodo-casilla--incluida' : ''}`}
                aria-pressed={c.clave === elegida} tabIndex={c.clave === elegida ? 0 : -1}
                aria-label={c.disponible ? c.largo : `${c.largo}, sin generar`} title={c.disponible ? c.largo : `${c.largo}: sin generar`}
                onClick={() => { alElegir(c.clave); cerrar(); }}>
                {c.corto}
              </button>
            ))}
          </div>
          {acumulado && (
            <p className="exi-periodo-leyenda">
              <span className="exi-periodo-muestra" /> Disponible
              <span className="exi-periodo-muestra exi-periodo-muestra--no" /> Sin generar
            </p>
          )}
        </div>
      )}
    </div>
  );
};

export default SelectorPeriodoExcel;
