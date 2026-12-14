// react
import { useEffect } from 'react';
// propios
import TopBar from '@/components/TopBar';
import { IconoAlerta, IconoExito, IconoError } from '@/components/icons';
import { GuiaConsultaIndoqc, SelectorPeriodoIndoqc, TablaCapturaIndoqc, useCapturaIndoqc } from '@/features/generar-indoqc';
import { FichaTecnicaBoton } from '@/features/indicadores';
import './capturaIndoqc.css';

const ICONO_AVISO = { exito: IconoExito, error: IconoError, aviso: IconoAlerta };

/**
 * INDOQC: se elige el mes, se consulta el reporte en INDOQ Central y se captura (o se pega la
 * tabla) por unidad. Se guarda el mes; el mensual acumulado lo arman la gráfica y el Excel.
 */
const CapturaIndoqcPagina = () => {
  const iq = useCapturaIndoqc();
  const { indicador } = iq;

  useEffect(() => { document.title = 'INDOQC | CIAE'; }, []);

  const IconoAviso = iq.aviso ? ICONO_AVISO[iq.aviso.tipo] : null;
  const estado = iq.hayCambios ? 'Cambios sin guardar' : iq.captura?.guardado ? 'Mes guardado' : 'Mes sin capturar';

  return (
    <div className="iq-root">
      <div className="iq-bg" aria-hidden>
        <div className="iq-orb iq-orb-1" />
        <div className="iq-orb iq-orb-2" />
        <div className="ciae-grid" />
      </div>

      <TopBar backTo="/CIAE/IndicadoresMedicos/Generar" />

      <main className="iq-main">
        <header className="iq-hero">
          <div>
            <p className="iq-eyebrow">INDOQ Central · captura mensual</p>
            <h1 className="iq-titulo">INDOQC</h1>
            <p className="iq-sub">
              Elige el mes, consulta el reporte en INDOQ Central y captura cada unidad (o pega la tabla). Se guarda el mes;
              el acumulado se calcula solo con los meses guardados.
            </p>
          </div>
          {indicador && <FichaTecnicaBoton indicador={[indicador.indicador]} color="#0b5445" />}
        </header>

        {iq.errorCarga && <p className="iq-aviso iq-aviso--error" role="alert">{iq.errorCarga}</p>}

        {iq.indicadores.length > 1 && (
          <div className="iq-indicadores" role="tablist" aria-label="Indicador">
            {iq.indicadores.map(i => (
              <button
                key={i.indicador}
                type="button"
                role="tab"
                aria-selected={i.indicador === indicador?.indicador}
                className={`iq-indicador ${i.indicador === indicador?.indicador ? 'iq-indicador--activo' : ''}`}
                onClick={() => iq.elegirIndicador(i.indicador)}
              >
                {i.indicador}
              </button>
            ))}
          </div>
        )}

        {indicador && (
          <>
            <section className="iq-encabezado-indicador">
              <span className="iq-chip-indicador">{indicador.indicador}</span>
              <p>{indicador.titulo.replace(`${indicador.indicador} - `, '')}</p>
            </section>

            <SelectorPeriodoIndoqc iq={iq} />

            <div className="iq-cuerpo">
              <GuiaConsultaIndoqc iq={iq} />

              <section className="iq-captura" aria-busy={iq.cargandoCaptura}>
                <TablaCapturaIndoqc iq={iq} />

                {iq.aviso && IconoAviso && (
                  <p className={`iq-aviso iq-aviso--${iq.aviso.tipo}`} role={iq.aviso.tipo === 'error' ? 'alert' : 'status'}>
                    <IconoAviso tamano={16} /> {iq.aviso.texto}
                  </p>
                )}

                <div className="iq-acciones">
                  <span className={`iq-estado ${iq.hayCambios ? 'iq-estado--pendiente' : ''}`}>{estado}</span>
                  {iq.hayCambios && (
                    <button type="button" className="iq-boton iq-boton--texto" onClick={iq.descartarCambios} disabled={iq.guardando}>
                      Descartar cambios
                    </button>
                  )}
                  <button
                    type="button"
                    className="iq-boton iq-boton--primario"
                    disabled={!iq.hayCambios || !iq.hayAlgo || iq.guardando}
                    onClick={iq.guardar}
                  >
                    {iq.guardando ? 'Guardando…' : 'Guardar mes'}
                  </button>
                </div>
              </section>
            </div>
          </>
        )}
      </main>
    </div>
  );
};

export default CapturaIndoqcPagina;
