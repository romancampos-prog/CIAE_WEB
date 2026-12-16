// propios
import { ESTADO_CURSO, ESTADO_FALTA, ESTADO_FUTURO, ESTADO_MES } from '@/features/generar-extractor/constants/estadosMes';
import EtiquetaUso from './EtiquetaUso';
import IconoEstadoMes from './IconoEstadoMes';
import type { ArchivoDeIndicador, ArchivoExtractor, EstadoMesArchivo } from '@/types/api/indicadores/extractor';
import type { EstadoGenerarExtractor } from '@/features/generar-extractor/hooks/useGenerarExtractor';

/** Cada archivo con sus doce meses. Clic en un mes abre la ventana de subida. */
interface Props {
  ex: EstadoGenerarExtractor;
  /** Qué archivos pintar, en este orden; sin esto, todos. */
  archivos?: ArchivoExtractor[];
  /** Lo que aporta cada archivo al indicador elegido. */
  usos?: ArchivoDeIndicador[];
}

const TablaArchivosExtractor = ({ ex, archivos = ex.archivos, usos = [] }: Props) => {
  const visualDe = (mes: string, estado: EstadoMesArchivo) => {
    if (ex.esFuturo(mes)) return ESTADO_FUTURO;
    if (estado === 'pendiente') return ex.mesesCerrados.includes(mes) ? ESTADO_FALTA : ESTADO_CURSO;
    return ESTADO_MES[estado];
  };

  return (
    <div className="exi-archivos">
      {archivos.map(archivo => {
        const cargados = archivo.meses.filter(m => m.estado === 'completo' || m.estado === 'oficial').length;
        const hayOficiales = archivo.meses.some(m => m.estado === 'oficial');
        return (
          <div key={archivo.archivo} className="exi-archivo">
            <div className="exi-archivo-cabeza">
              <div className="exi-archivo-nombre">
                {usos.filter(u => u.archivo === archivo.archivo).map(u => <EtiquetaUso key={u.papel} uso={u.uso} papel={u.papel} />)}
                <strong>{archivo.archivo}</strong>
                <span className={`exv-tag ${archivo.requerido ? 'exv-tag--requerido' : 'exv-tag--opcional'}`}>
                  {archivo.requerido ? 'Obligatorio' : 'Opcional'}
                </span>
                {archivo.plataforma && <span className="exv-plataforma">De {archivo.plataforma}</span>}
              </div>
              <span className="exa-conteo">{cargados}/12</span>
            </div>
            <span className="exa-alimenta" title={`Alimenta a ${archivo.indicadores.join(', ')}`}>
              {archivo.indicadores.map(c => (
                <span key={c} className="exa-mini-ind">{ex.iconoDe[c] && <img src={ex.iconoDe[c]} alt="" />}{c}</span>
              ))}
            </span>
            {archivo.todoElAnio && <p className="exi-aviso">Un solo archivo trae todo el año: al subirlo se calculan los meses cerrados.</p>}

            <div className="exi-meses">
              {archivo.meses.map(({ mes, estado, faltan }) => {
                const visual = visualDe(mes, estado);
                const activo = ex.panel?.archivo === archivo.archivo && ex.panel?.mes === mes;
                const nueva = ex.ultimaSubida?.archivo === archivo.archivo && ex.ultimaSubida?.mes === mes;
                const detalle = estado === 'parcial' && faltan?.length ? ` (falta en ${faltan.join(', ')})` : '';
                return (
                  <button
                    key={mes}
                    type="button"
                    disabled={visual.clase === 'futuro'}
                    title={`${mes}: ${visual.texto}${detalle}`}
                    aria-label={`${archivo.archivo}, ${mes}: ${visual.texto}${detalle}`}
                    onClick={e => ex.abrir(archivo, mes, e.currentTarget)}
                    className={`exa-celda exa-celda--${visual.clase}${activo ? ' exa-celda--activa' : ''}${nueva ? ' exa-celda--nueva' : ''}`}
                  >
                    <span>{mes.slice(0, 3)}</span>
                    <span className="exi-mes-marca">
                      {visual.clase === 'curso' ? 'en curso' : <IconoEstadoMes clase={visual.clase} />}
                      {visual.clase === 'falta' && 'Subir'}
                    </span>
                  </button>
                );
              })}
            </div>
            {hayOficiales && <p className="exi-aviso">Las casillas punteadas en verde traen la cifra del reporte oficial: no hay archivo cargado.</p>}
          </div>
        );
      })}

      <ul className="exa-leyenda">
        {[ESTADO_MES.completo, ESTADO_FALTA, ESTADO_MES.parcial, ESTADO_MES.oficial].map(e => (
          <li key={e.clase}><span className={`exa-celda exa-celda--${e.clase} exa-celda--muestra`}><IconoEstadoMes clase={e.clase} /></span>{e.texto}</li>
        ))}
      </ul>
    </div>
  );
};

export default TablaArchivosExtractor;
