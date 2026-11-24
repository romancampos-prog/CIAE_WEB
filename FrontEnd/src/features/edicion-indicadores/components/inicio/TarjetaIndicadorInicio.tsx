// propios
import { IconoCopiar, IconoLapiz, IconoReloj } from '@/components/icons';
import { datosDeFuente, NOMBRE_CARPETA } from '@/features/edicion-indicadores/utils/inicioEditor';
import type { IndicadorEnLista } from '@/types/api/edicion/edicion';

interface PropsTarjetaIndicadorInicio {
  indicador: IndicadorEnLista;
  ocupado: boolean;
  editar: () => void;
  copiar: () => void;
}

/** Un indicador del paso 3: qué cuenta y entre qué, con el ícono de cada fuente. */
const TarjetaIndicadorInicio = ({ indicador: i, ocupado, editar, copiar }: PropsTarjetaIndicadorInicio) => {
  const lados = [
    { rotulo: 'Cuenta', fuente: datosDeFuente(i.fuenteNumerador), resumen: i.resumenNumerador },
    { rotulo: 'Entre', fuente: datosDeFuente(i.fuenteDenominador), resumen: i.resumenDenominador },
  ];

  return (
    <article className="eip-tarjeta">
      <header>
        <b>{i.clave}</b>
        <span className="ei-pildora ei-pildora--gris">{NOMBRE_CARPETA[i.carpeta]?.split(' ')[0] ?? i.carpeta}</span>
      </header>
      <p className="eip-tarjeta-titulo" title={i.titulo}>{i.titulo || 'Sin título'}</p>
      <div className="eip-lados">
        {lados.map(({ rotulo, fuente: { Icono, texto, clase }, resumen }) => (
          <div key={rotulo}>
            <span className={`eip-lado-icono eip-lado-icono--${clase}`} title={texto}><Icono tamano={18} /></span>
            <span><em>{rotulo}</em>{resumen}</span>
          </div>
        ))}
      </div>
      <footer>
        <span className="eip-fecha">{i.fechaModificacion && <><IconoReloj tamano={12} /> {i.fechaModificacion}</>}</span>
        <button type="button" className="ei-boton ei-chico" disabled={ocupado} onClick={copiar}><IconoCopiar tamano={14} /> Copiar</button>
        <button type="button" className="ei-boton ei-boton--principal ei-chico" disabled={ocupado} onClick={editar}><IconoLapiz tamano={14} /> Editar</button>
      </footer>
    </article>
  );
};

export default TarjetaIndicadorInicio;
