// propios
import { IconoCarpeta, IconoFlechaDerecha, IconoFlechaIzquierda } from '@/components/icons';
import { datosDeFuente, FUENTES_DE_LEYENDA, fuentesDeFamilia, NOMBRE_CARPETA } from '@/features/edicion-indicadores/utils/inicioEditor';
import type { AccionInicio } from '@/features/edicion-indicadores/utils/inicioEditor';
import type { FamiliaEdicion, IndicadorEnLista } from '@/types/api/edicion/edicion';
import IconoFamilia from './IconoFamilia';

interface PropsPasoFamilia {
  accion: AccionInicio;
  familias: Record<string, FamiliaEdicion>;
  indicadores: IndicadorEnLista[];
  elegir: (familia: string) => void;
  atras: () => void;
}

/** Paso 2: las familias con su ícono, cuántos indicadores tienen, sus carpetas y de dónde salen sus datos. */
const PasoFamilia = ({ accion, familias, indicadores, elegir, atras }: PropsPasoFamilia) => {
  // Las del catálogo y, por si acaso, las que aparezcan en el mapeo sin estar en el catálogo
  const claves = [...new Set([...Object.keys(familias), ...indicadores.map(i => i.familia)])];

  return (
    <>
      <div className="eip-cabecera">
        <button type="button" className="ei-boton" onClick={atras}><IconoFlechaIzquierda tamano={16} /> Atrás</button>
        <div>
          <h1>¿De qué familia?</h1>
          <p>{accion === 'nuevo' ? 'El indicador nuevo queda dentro de esa familia.' : 'Escoge la familia del indicador que quieres cambiar.'}</p>
        </div>
      </div>

      <div className="eip-familias">
        {claves.map(clave => {
          const inds = indicadores.filter(i => i.familia === clave);
          const carpetas = [...new Set(inds.map(i => i.carpeta))];
          const total = inds.length * 2 || 1;
          return (
            <button key={clave} type="button" className="eip-familia" onClick={() => elegir(clave)}>
              <IconoFamilia clave={clave} familia={familias[clave]} />
              <span className="eip-familia-texto">
                <b>{familias[clave]?.nombre ?? clave}</b>
                <span className="eip-familia-meta">
                  <span>{clave} · {inds.length} indicador{inds.length === 1 ? '' : 'es'}</span>
                  {carpetas.length > 0 && <span className="eip-carpetas"><IconoCarpeta tamano={12} /> {carpetas.map(c => NOMBRE_CARPETA[c]?.split(' ')[0] ?? c).join(', ')}</span>}
                </span>
                <span className="eip-barra" title="De dónde salen sus datos">
                  {fuentesDeFamilia(inds).map(([clase, n]) => <i key={clase} className={`eip-barra--${clase}`} style={{ width: `${(n / total) * 100}%` }} />)}
                </span>
              </span>
              <span className="eip-flecha"><IconoFlechaDerecha tamano={18} /></span>
            </button>
          );
        })}
      </div>

      <div className="eip-leyenda">
        <span>La barrita dice de dónde salen sus datos:</span>
        {FUENTES_DE_LEYENDA.map(f => { const d = datosDeFuente(f); return <span key={f}><i className={`eip-barra--${d.clase}`} />{d.texto}</span>; })}
      </div>
    </>
  );
};

export default PasoFamilia;
