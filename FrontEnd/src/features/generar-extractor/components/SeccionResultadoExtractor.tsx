// propios
import { IconoDescargar } from '@/components/icons';
import { MESES_LARGOS_ARR } from '@/features/indicadores';
import { numeroMes } from '@/features/generar-extractor/utils/textosExtractor';
import { useResultadoIndicador } from '@/features/generar-extractor/hooks/useResultadoIndicador';
import AnilloProgreso from './AnilloProgreso';
import type { IndicadorExtractor } from '@/types/pantallas/generarExtractor';
import type { EstadoGenerarExtractor } from '@/features/generar-extractor/hooks/useGenerarExtractor';

interface Props {
  ex: EstadoGenerarExtractor;
  ind: IndicadorExtractor;
}

/** La cifra total del OOAD de cada mes o corte, con el color de su semáforo, y su Excel. */
const SeccionResultadoExtractor = ({ ex, ind }: Props) => {
  const { anio, descargando, descargar } = ex;
  const resultadoDe = useResultadoIndicador(ind.indicador, anio);
  const generados = (ex.mesesGenerados[ind.indicador] ?? []);

  return (
    <section className="exi-tarjeta">
      <h3>2. Resultado y Excel</h3>
      {ind.tipo === 'mensual' ? (
        <>
          <div className="exi-resultados">
            {MESES_LARGOS_ARR.filter(m => !ex.esFuturo(m)).map(mes => {
              const clave = `${ind.indicador}-${mes}`;
              const total = resultadoDe(mes);
              return generados.includes(numeroMes(mes)) ? (
                <button key={mes} type="button" className={`exi-mes-resultado exi-sem--${total?.desempeno ?? 'Gris'}`}
                  title={`Descargar el Excel de ${mes} ${anio}${total ? ` · ${total.desempeno}` : ''}`}
                  onClick={() => descargar(clave, [ind.indicador], anio, mes)} disabled={descargando === clave}>
                  <span>{mes.slice(0, 3)}</span>
                  <strong>{descargando === clave ? '…' : total?.['%'] ?? '✓'}</strong>
                </button>
              ) : (
                <span key={mes} className="exi-mes-resultado exi-mes-resultado--vacio" title={`${mes}: sin generar`}>
                  <span>{mes.slice(0, 3)}</span><strong>–</strong>
                </span>
              );
            })}
          </div>
          <p className="exv-nota-mes">{generados.length ? 'Toca un mes para bajar su Excel.' : `Sin meses generados en ${anio}.`}</p>
        </>
      ) : (
        <div className="exv-cortes">
          {ex.cortesDelAnio.length === 0 && <p className="ex-cargando">Sin cortes para {anio}.</p>}
          {ex.cortesDelAnio.map(([clave, info]) => {
            const claveBoton = `${ind.indicador}-${clave}`;
            const total = info.corteYaGenerado ? resultadoDe(info.mesCorte) : undefined;
            return (
              <div key={clave} className="exv-corte">
                <AnilloProgreso subidos={info.mesesSubidos} total={info.mesesTotales} />
                <div className="exv-corte-info">
                  <p className="exv-corte-titulo">Corte {clave}</p>
                  {total && total['%'] != null ? (
                    <p className={`exi-cifra exi-sem--${total.desempeno}`}><strong>{total['%']}</strong><span>{total.desempeno}</span></p>
                  ) : (
                    <span className={`ex-badge ex-badge--${info.corteYaGenerado ? 'completo' : info.mesesSubidos ? 'progreso' : 'vacio'} exv-badge`}>
                      {info.corteYaGenerado ? 'Generado' : info.mesesSubidos ? `Faltan ${info.mesesTotales - info.mesesSubidos} meses` : 'Sin iniciar'}
                    </span>
                  )}
                </div>
                {info.corteYaGenerado && (
                  <button type="button" className="exv-boton-excel" disabled={descargando === claveBoton}
                    onClick={() => descargar(claveBoton, [ind.indicador], info.anioCorte, info.mesCorte)}>
                    <IconoDescargar strokeWidth="2" /> {descargando === claveBoton ? 'Descargando…' : 'Excel'}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
      {ex.error && !ex.panel && <p className="ex-error">{ex.error}</p>}
    </section>
  );
};

export default SeccionResultadoExtractor;
