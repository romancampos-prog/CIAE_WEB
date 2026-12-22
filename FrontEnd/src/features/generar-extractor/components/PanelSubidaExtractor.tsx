// react
import { useState } from 'react';
// propios
import { IconoCerrar, IconoDocumento, IconoPalomitaAncha } from '@/components/icons';
import { DESCRIPCION_ESTADO, ESTADO_MES } from '@/features/generar-extractor/constants/estadosMes';
import { numeroMes, resumenIndicador } from '@/features/generar-extractor/utils/textosExtractor';
import { agruparPorFamilia } from '@/utils/agruparPorFamilia';
import ChipIndicador from './ChipIndicador';
import EtiquetaUso from './EtiquetaUso';
import IconoEstadoMes from './IconoEstadoMes';
import ZonaArchivo from './ZonaArchivo';
import { usePosicionFlotante } from '@/features/generar-extractor/hooks/usePosicionFlotante';
import type { EstadoGenerarExtractor } from '@/features/generar-extractor/hooks/useGenerarExtractor';

/** Panel lateral para subir el archivo del mes elegido y ver qué pasó con cada indicador. */
const VentanaSubida = ({ ex }: { ex: EstadoGenerarExtractor }) => {
  const { panel, archivoDelPanel, estadoDelPanel, resultado, anio } = ex;
  // Se confirma el archivo elegido, no el panel: al cambiar de archivo hay que volver a confirmar.
  const [confirmado, setConfirmado] = useState<File | null>(null);
  const [password, setPassword] = useState('');
  const posicion = usePosicionFlotante(panel?.ancla);
  if (!panel || !archivoDelPanel) return null;

  const elegido = ex.indicadorElegido;
  const aporta = elegido?.archivos.find(a => a.archivo === panel.archivo);
  const estado = estadoDelPanel?.estado;
  const visual = (estado && ESTADO_MES[estado]) || ESTADO_MES.pendiente;
  const yaSubido = estado === 'completo' || estado === 'parcial';
  const veces = Math.max(estadoDelPanel?.veces ?? 0, yaSubido ? 1 : 0);
  // Los archivos que no dicen de qué mes son (INDOQC, IFU) los confirma quien los sube.
  const pideConfirmar = !!archivoDelPanel.confirmarMes;
  const periodo = estadoDelPanel?.periodo;
  const faltaConfirmar = pideConfirmar && confirmado !== ex.archivoSeleccionado;
  // Y reemplazar un mes ya cargado lo autoriza un administrador.
  const pideAdmin = pideConfirmar && yaSubido;

  return (
    <div className={`exa-capa exa-capa--flotante${posicion.lado === 'centro' ? ' exa-capa--centro' : ''}`} onClick={ex.cerrarPanel}>
      {posicion.flecha && <span className={`exa-flecha exa-flecha--${posicion.lado}`} style={posicion.flecha} aria-hidden />}
      <aside
        className="exa-panel"
        style={posicion.ventana}
        role="dialog"
        aria-modal="true"
        aria-labelledby="exa-panel-titulo"
        onClick={e => e.stopPropagation()}
      >
        <header className="exa-panel-header">
          <span className="exv-archivo-icono"><IconoDocumento /></span>
          <div className="exa-panel-titulos">
            <h2 id="exa-panel-titulo">{panel.archivo}</h2>
            <p>{archivoDelPanel.todoElAnio ? `Trae todos los meses de ${anio}` : `${panel.mes} ${anio}`}{yaSubido && ` · ya subido${veces > 1 ? ` ${veces} veces` : ''}`}</p>
          </div>
          <button type="button" className="exa-panel-cerrar" onClick={ex.cerrarPanel} aria-label="Cerrar panel" autoFocus>
            <IconoCerrar tamano={18} strokeWidth="2.4" />
          </button>
        </header>

        <div className="exa-panel-cuerpo">
          {elegido && aporta && <p className="exi-uso-panel"><EtiquetaUso uso={aporta.uso} papel={aporta.papel} /> de {elegido.indicador}</p>}
          {resultado ? (
            <>
              <div className="exa-resultado-encabezado">
                <span className="exa-resultado-ok"><IconoPalomitaAncha /></span>
                <div>
                  <p className="exa-resultado-titulo">{resultado.archivo} de {archivoDelPanel.todoElAnio ? resultado.anio : resultado.mes} procesado</p>
                  {resultado.mensaje && <p className="exa-resultado-sub">{resultado.mensaje}</p>}
                </div>
              </div>
              {Object.entries(resultado.porIndicador).map(([clave, r]) => {
                const { texto, tono } = resumenIndicador(r);
                return (
                  <div key={clave} className={`exv-resultado-fila exv-resultado-fila--${tono}`}>
                    <div className="exv-iconos">{ex.iconoDe[clave] && <img src={ex.iconoDe[clave]} alt="" />}</div>
                    <div>
                      <p className="exv-resultado-titulo">{clave}</p>
                      <p className="exv-resultado-texto">{texto}</p>
                    </div>
                  </div>
                );
              })}
            </>
          ) : (
            <>
              {estado && estado !== 'pendiente' && estado !== 'completo' && (
                <p className={`exa-estado-mes exa-estado-mes--${visual.clase}`}>
                  <IconoEstadoMes clase={visual.clase} />
                  {DESCRIPCION_ESTADO[estado]}
                  {estado === 'parcial' && !!estadoDelPanel?.faltan?.length && ` Falta en ${estadoDelPanel.faltan.join(', ')}.`}
                </p>
              )}

              <div className="exv-alimenta">
                {archivoDelPanel.plataforma && <span>Se baja de <strong>{archivoDelPanel.plataforma}</strong> ·</span>}
                <span>Alimenta a</span>
                {agruparPorFamilia(archivoDelPanel.indicadores).map(g => <ChipIndicador key={g.clave} clave={g.clave} icono={ex.iconoDe[g.primero]} />)}
              </div>

              {yaSubido && (
                <p className="ex-aviso-reemplazo">
                  Ya está subido: al procesarlo se reemplazan sus datos y se recalculan los cortes cerrados.
                </p>
              )}

              {archivoDelPanel.instrucciones && <p className="exv-archivo-uso">{archivoDelPanel.instrucciones}</p>}

              <ZonaArchivo
                sugerido={archivoDelPanel.nombreSugerido.replace('{MM}', numeroMes(panel.mes)).replace('{AAAA}', String(anio))}
                archivo={ex.archivoSeleccionado}
                onSeleccionar={ex.setArchivoSeleccionado}
              />

              {pideConfirmar && (
                <div className="ex-aviso-reemplazo">
                  <p>El archivo no dice de qué mes es: el sistema no puede comprobarlo.</p>
                  <label style={{ display: 'flex', gap: 10, alignItems: 'flex-start', minHeight: 44, marginTop: 8, cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      style={{ width: 18, height: 18, flexShrink: 0 }}
                      checked={!!ex.archivoSeleccionado && !faltaConfirmar}
                      disabled={!ex.archivoSeleccionado}
                      onChange={e => setConfirmado(e.target.checked ? ex.archivoSeleccionado : null)}
                    />
                    <span>
                      Estoy seguro de que {periodo
                        ? <>el reporte es del periodo <strong>{periodo}</strong> ({panel.mes} {anio})</>
                        : <>este archivo es el de <strong>{panel.mes} {anio}</strong></>}.
                    </span>
                  </label>
                  {pideAdmin && (
                    <label style={{ display: 'block', marginTop: 8 }}>
                      {panel.mes} ya está cargado. Contraseña de administrador para reemplazarlo:
                      <input
                        type="password"
                        autoComplete="new-password"
                        value={password}
                        onChange={e => setPassword(e.target.value)}
                        style={{ display: 'block', width: '100%', minHeight: 44, marginTop: 6, padding: '0 10px', borderRadius: 8, border: '1px solid var(--borde-fuerte)' }}
                      />
                    </label>
                  )}
                </div>
              )}

              {ex.error && <p className="ex-error">{ex.error}</p>}
            </>
          )}
        </div>

        <footer className="exa-panel-pie">
          {resultado ? (
            <>
              <button type="button" className="exa-boton-secundario" onClick={ex.subirDeNuevo}>Subir de nuevo</button>
              <button type="button" className="ex-boton-confirmar" onClick={ex.cerrarPanel}>Listo</button>
            </>
          ) : (
            <>
              <button type="button" className="exa-boton-secundario" onClick={ex.cerrarPanel}>Cancelar</button>
              <button
                type="button"
                className="ex-boton-confirmar"
                onClick={() => { ex.procesar(pideAdmin ? password : ''); setPassword(''); }}
                disabled={!ex.archivoSeleccionado || faltaConfirmar || (pideAdmin && !password)}
              >
                Procesar
              </button>
            </>
          )}
        </footer>
      </aside>
    </div>
  );
};

// La key reinicia la confirmación, la contraseña y la posición al tocar otra casilla.
const PanelSubidaExtractor = ({ ex }: { ex: EstadoGenerarExtractor }) =>
  ex.panel ? <VentanaSubida key={`${ex.panel.archivo}-${ex.panel.mes}`} ex={ex} /> : null;

export default PanelSubidaExtractor;
