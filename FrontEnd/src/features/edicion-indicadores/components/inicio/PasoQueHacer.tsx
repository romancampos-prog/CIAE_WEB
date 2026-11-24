// react
import { useState } from 'react';
// propios
import { IconoBuscar, IconoFlechaDerecha, IconoLapiz, IconoMas, IconoModuloAcciones, IconoReloj } from '@/components/icons';
import { coincide, datosDeFuente } from '@/features/edicion-indicadores/utils/inicioEditor';
import type { AccionInicio } from '@/features/edicion-indicadores/utils/inicioEditor';
import type { IndicadorEnLista } from '@/types/api/edicion/edicion';

interface PropsPasoQueHacer {
  indicadores: IndicadorEnLista[];
  recientes: string[];
  ocupado: boolean;
  elegir: (accion: AccionInicio) => void;
  abrir: (clave: string) => void;
  irAAcciones: () => void;
}

const MAX_RESULTADOS = 6;

/** Paso 1: cambiar o agregar un indicador (o ir a Acciones), y un atajo para quien ya sabe la clave. */
const PasoQueHacer = ({ indicadores, recientes, ocupado, elegir, abrir, irAAcciones }: PropsPasoQueHacer) => {
  const [buscar, setBuscar] = useState('');
  const resultados = buscar.trim() ? indicadores.filter(i => coincide(i, buscar)).slice(0, MAX_RESULTADOS) : [];
  const recientesQueExisten = recientes.filter(c => indicadores.some(i => i.clave === c));

  return (
    <>
      <div className="eip-cabecera">
        <div>
          <h1>¿Qué quieres hacer?</h1>
          <p>Escoge una opción. Con los pasos de arriba puedes regresar cuando quieras.</p>
        </div>
      </div>

      <div className="eip-opciones">
        <button type="button" className="eip-opcion" onClick={() => elegir('editar')}>
          <span className="eip-opcion-icono"><IconoLapiz tamano={28} /></span>
          <span className="eip-opcion-texto"><b>Cambiar un indicador</b><span>Columnas, condiciones, fórmula o semáforo de uno que ya existe.</span></span>
          <span className="eip-flecha"><IconoFlechaDerecha tamano={18} /></span>
        </button>
        <button type="button" className="eip-opcion" onClick={() => elegir('nuevo')}>
          <span className="eip-opcion-icono eip-opcion-icono--info"><IconoMas tamano={28} /></span>
          <span className="eip-opcion-texto"><b>Agregar uno nuevo</b><span>En blanco o copiando uno parecido de la misma familia.</span></span>
          <span className="eip-flecha"><IconoFlechaDerecha tamano={18} /></span>
        </button>
        <button type="button" className="eip-opcion" onClick={irAAcciones}>
          <span className="eip-opcion-icono eip-opcion-icono--guinda"><IconoModuloAcciones tamano={30} /></span>
          <span className="eip-opcion-texto"><b>Acciones</b><span>Traer una clave nueva o guardar una columna nueva del OC30.</span></span>
          <span className="eip-flecha"><IconoFlechaDerecha tamano={18} /></span>
        </button>
      </div>

      <div className="eip-atajo">
        <label htmlFor="eip-buscar"><IconoBuscar tamano={15} /> ¿Ya sabes cuál? Escribe su clave y sáltate los pasos</label>
        <input id="eip-buscar" className="ei-inp" type="search" value={buscar} onChange={e => setBuscar(e.target.value)} placeholder="«DM 04», «obesidad», «neumonía»…" />
        {buscar.trim() && (
          <div className="eip-resultados">
            {resultados.map(i => (
              <button key={i.clave} type="button" disabled={ocupado} onClick={() => abrir(i.clave)}>
                <b>{i.clave}</b>
                <span className="eip-resultado-titulo">{i.titulo}</span>
                <span className="eip-etiquetas">
                  <span className={`ei-pildora ei-pildora--${datosDeFuente(i.fuenteNumerador).clase}`}>N · {datosDeFuente(i.fuenteNumerador).texto}</span>
                  <span className={`ei-pildora ei-pildora--${datosDeFuente(i.fuenteDenominador).clase}`}>D · {datosDeFuente(i.fuenteDenominador).texto}</span>
                </span>
              </button>
            ))}
            {!resultados.length && <p className="ei-nota eip-sin-resultados">No encontré ninguno con esa palabra.</p>}
          </div>
        )}
        {recientesQueExisten.length > 0 && (
          <div className="eip-recientes">
            <IconoReloj tamano={14} /><span>Abiertos hace poco:</span>
            {recientesQueExisten.map(c => <button key={c} type="button" className="eip-chip" disabled={ocupado} onClick={() => abrir(c)}>{c}</button>)}
          </div>
        )}
      </div>
    </>
  );
};

export default PasoQueHacer;
