// react
import { useState } from 'react';
// propios
import { IconoFlechaIzquierda } from '@/components/icons';
import { coincide } from '@/features/edicion-indicadores/utils/inicioEditor';
import type { FamiliaEdicion, IndicadorEnLista } from '@/types/api/edicion/edicion';
import IconoFamilia from './IconoFamilia';
import TarjetaIndicadorInicio from './TarjetaIndicadorInicio';

interface PropsPasoIndicador {
  claveFamilia: string;
  familia: FamiliaEdicion | undefined;
  indicadores: IndicadorEnLista[];
  ocupado: boolean;
  abrir: (clave: string) => void;
  copiar: (clave: string) => void;
  atras: () => void;
}

const FILTRO_DESDE = 4;

/** Paso 3 (cambiar): las tarjetas de los indicadores de la familia elegida. */
const PasoIndicador = ({ claveFamilia, familia, indicadores, ocupado, abrir, copiar, atras }: PropsPasoIndicador) => {
  const [filtro, setFiltro] = useState('');
  const visibles = indicadores.filter(i => coincide(i, filtro));

  return (
    <>
      <div className="eip-cabecera">
        <button type="button" className="ei-boton" onClick={atras}><IconoFlechaIzquierda tamano={16} /> Atrás</button>
        <IconoFamilia clave={claveFamilia} familia={familia} chico />
        <div>
          <h1>{familia?.nombre ?? claveFamilia}</h1>
          <p>{indicadores.length} indicador{indicadores.length === 1 ? '' : 'es'} · escoge cuál cambiar.</p>
        </div>
        {indicadores.length >= FILTRO_DESDE && (
          <input className="ei-inp eip-filtro" type="search" value={filtro} onChange={e => setFiltro(e.target.value)} placeholder="Filtrar en esta familia…" aria-label="Filtrar indicadores" />
        )}
      </div>

      <div className="eip-tarjetas">
        {visibles.map(i => <TarjetaIndicadorInicio key={i.clave} indicador={i} ocupado={ocupado} editar={() => abrir(i.clave)} copiar={() => copiar(i.clave)} />)}
      </div>
      {!visibles.length && <p className="ei-nota">{indicadores.length ? 'Ninguno coincide con el filtro.' : 'Esta familia todavía no tiene indicadores.'}</p>}
    </>
  );
};

export default PasoIndicador;
