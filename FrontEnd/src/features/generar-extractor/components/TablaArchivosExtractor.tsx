// propios
import { MESES_LARGOS_ARR } from '@/features/indicadores';
import { agruparPorFamilia, textoPorFamilia } from '@/utils/agruparPorFamilia';
import { ESTADO_CURSO, ESTADO_FALTA, ESTADO_FALTA_DEFINITIVO, ESTADO_FUTURO, ESTADO_MES } from '@/features/generar-extractor/constants/estadosMes';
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
    const cerrado = ex.mesesCerrados.includes(mes);
    if (estado === 'pendiente') return cerrado ? ESTADO_FALTA : ESTADO_CURSO;
    if (estado === 'previo' && cerrado) return ESTADO_FALTA_DEFINITIVO;
    return ESTADO_MES[estado];
  };

  return (
    <div className="exi-archivos">
      {archivos.map(archivo => {
        const cargados = archivo.meses.filter(m => m.estado === 'completo' || m.estado === 'oficial').length;
        const hayOficiales = archivo.meses.some(m => m.estado === 'oficial');
        // Archivo anual (Parte II): una sola subida; se cuenta contra los meses que ya cerraron.
        // El periodo IMSS cierra el día 25: desde ese día ya se espera el mes en curso.
        const hoy = new Date();
        const esperados = hoy.getFullYear() === ex.anio && hoy.getDate() >= 25 ? [...ex.mesesCerrados, MESES_LARGOS_ARR[hoy.getMonth()]] : ex.mesesCerrados;
        const cerradosCargados = archivo.meses.filter(m => esperados.includes(m.mes) && m.estado === 'completo').length;
        const alDia = esperados.length > 0 && cerradosCargados >= esperados.length;
        // Hasta qué mes llegó lo subido y cuál es el primero cerrado que aún no trae.
        const ultimoCargado = [...archivo.meses].reverse().find(m => m.estado === 'completo')?.mes;
        const primerFaltante = esperados.find(m => archivo.meses.find(x => x.mes === m)?.estado !== 'completo');
        const mesAlAbrir = esperados[esperados.length - 1] ?? archivo.meses[0].mes;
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
              <span className="exa-conteo">{archivo.todoElAnio ? `${cerradosCargados}/${esperados.length}` : `${cargados}/12`}</span>
            </div>
            <span className="exa-alimenta" title={`Alimenta a ${textoPorFamilia(archivo.indicadores)}`}>
              {agruparPorFamilia(archivo.indicadores).map(g => (
                <span key={g.clave} className="exa-mini-ind">{ex.iconoDe[g.primero] && <img src={ex.iconoDe[g.primero] ?? undefined} alt="" />}{g.clave}</span>
              ))}
            </span>
            {archivo.reportes?.map(reporte => (
              <p key={reporte} className="exi-reporte">Reporte a elegir: <strong>{reporte}</strong></p>
            ))}
            {archivo.todoElAnio && <p className="exi-aviso">Un solo archivo trae todo el año: al subirlo se calculan los meses cerrados. Cada vez que lo actualices, súbelo de nuevo y se reemplaza.</p>}

            {archivo.todoElAnio ? (
              <button
                type="button"
                className={`exi-anual exi-anual--${alDia ? 'ok' : 'falta'}`}
                onClick={e => ex.abrir(archivo, mesAlAbrir, e.currentTarget)}
                aria-label={`${archivo.archivo} de ${ex.anio}: ${alDia ? 'al día, subir versión nueva' : 'falta subir'}`}
              >
                <span className="exi-anual-icono"><IconoEstadoMes clase={alDia ? 'ok' : 'falta'} /></span>
                <span className="exi-anual-texto">
                  <strong>{alDia ? `${archivo.archivo} ${ex.anio} al día` : ultimoCargado ? `Actualiza ${archivo.archivo} ${ex.anio}` : `Subir ${archivo.archivo} ${ex.anio}`}</strong>
                  <small>
                    {ultimoCargado ? `Cargada hasta ${ultimoCargado}. ` : ''}
                    {alDia ? `Al día. Se pide el siguiente el 25 de ${MESES_LARGOS_ARR[esperados.length % 12]?.toLowerCase() ?? 'cada mes'}.` : primerFaltante ? `Ya cerró ${primerFaltante}: sube la versión más nueva.` : ''}
                  </small>
                </span>
              </button>
            ) : (
            <div className="exi-meses">
              {archivo.meses.map(({ mes, estado, semana, faltan, veces }) => {
                const visual = visualDe(mes, estado);
                const activo = ex.panel?.archivo === archivo.archivo && ex.panel?.mes === mes;
                const nueva = ex.ultimaSubida?.archivo === archivo.archivo && ex.ultimaSubida?.mes === mes;
                const detalle = (semana ? ` · semana ${semana}` : '')
                  + ((estado === 'parcial' || estado === 'previo') && faltan?.length ? ` (falta en ${faltan.join(', ')})` : '')
                  + (veces && veces > 1 ? ` · subido ${veces} veces` : '');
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
                      {visual.clase === 'previo' && `Sem ${semana}`}
                    </span>
                  </button>
                );
              })}
            </div>
            )}
            {hayOficiales && <p className="exi-aviso">Las casillas punteadas en verde traen la cifra del reporte oficial: no hay archivo cargado.</p>}
          </div>
        );
      })}

      <ul className="exa-leyenda">
        {[ESTADO_MES.completo, ESTADO_MES.previo, ESTADO_FALTA, ESTADO_MES.parcial, ESTADO_MES.oficial].map(e => (
          <li key={e.clase}><span className={`exa-celda exa-celda--${e.clase} exa-celda--muestra`}><IconoEstadoMes clase={e.clase} /></span>{e.texto}</li>
        ))}
      </ul>
    </div>
  );
};

export default TablaArchivosExtractor;
