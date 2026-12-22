// react
import { useRef, useState, type KeyboardEvent } from 'react';
// propios
import type { IndicadorGenerarIaas, SesionIaas } from '@/types/api/indicadores/iaas';
import { IconoAlerta, IconoArchivo, IconoCandado, IconoCerrar, IconoChevronAbajo, IconoFlechaDerecha, IconoPalomita, IconoSubirNube } from '@/components/icons';
import ModalConfirmarPassword from '@/components/ui/modal/ModalConfirmarPassword';
import { MESES_LARGOS } from '@/features/indicadores';
import { textoPorFamilia } from '@/utils/agruparPorFamilia';
import { useUnidadTardia } from '@/features/generar-iaas/hooks/useUnidadTardia';
import './modalUnidadTardia.css';

interface Props {
  onClose: () => void;
  anio: string;
  mes: string;
  unidades: string[];
  /** Todos los indicadores IAAS (del backend). */
  todosIndicadores: string[];
  sesion: SesionIaas | null;
  /** Los que capturan denominador, para el rótulo de su columna. */
  indicadoresInfo: IndicadorGenerarIaas[];
  onSuccess: () => void;
}

interface PropsZona {
  etiqueta: string;
  opcional: boolean;
  archivo: File | null;
  onElegir: (archivo: File | undefined) => void;
  onQuitar: () => void;
}

/** Zona para soltar/elegir un Excel, con el chip del archivo elegido. */
const ZonaExcel = ({ etiqueta, opcional, archivo, onElegir, onQuitar }: PropsZona) => {
  const [encima, setEncima] = useState(false);
  const entrada = useRef<HTMLInputElement>(null);
  return (
    <div className="mut-field">
      <p className="mut-label">
        {etiqueta}
        {opcional && <span className="mut-label-opt"> — opcional</span>}
      </p>
      <div
        className={`mut-drop ${encima ? 'mut-drop--over' : ''} ${archivo ? 'mut-drop--done' : ''}`}
        role={archivo ? undefined : 'button'}
        tabIndex={archivo ? undefined : 0}
        onKeyDown={e => { if (!archivo && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); entrada.current?.click(); } }}
        onDragOver={e => { e.preventDefault(); setEncima(true); }}
        onDragLeave={() => setEncima(false)}
        onDrop={e => { e.preventDefault(); setEncima(false); onElegir(e.dataTransfer.files[0]); }}
        onClick={() => !archivo && entrada.current?.click()}
      >
        <input ref={entrada} type="file" accept=".xlsx" hidden onChange={e => onElegir(e.target.files?.[0])} />
        {archivo ? (
          <div className="mut-file-chip">
            <IconoArchivo />
            <span>{archivo.name.replace('.xlsx', '')}</span>
            <button type="button" className="mut-chip-x" aria-label="Quitar archivo" onClick={e => { e.stopPropagation(); onQuitar(); }}><IconoCerrar strokeLinejoin="round" /></button>
          </div>
        ) : (
          <span className="mut-drop-label"><IconoSubirNube /> Subir o arrastrar .xlsx</span>
        )}
      </div>
    </div>
  );
};

// Arriba/abajo entre denominadores: una sola columna, así que se busca la posición real entre
// los visibles (IAAS 01 no tiene este campo y puede quedar en medio de los seleccionados).
const moverEntreDenominadores = (e: KeyboardEvent<HTMLInputElement>) => {
  if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
  e.preventDefault();
  const inputs = document.querySelectorAll<HTMLInputElement>('.mut-den-input');
  const pos    = Array.prototype.indexOf.call(inputs, e.target);
  const next   = e.key === 'ArrowDown' ? pos + 1 : pos - 1;
  inputs[next]?.focus();
};

/** Completar los datos de una unidad que entregó fuera de tiempo. Se monta solo mientras está abierto. */
export default function ModalUnidadTardia({ onClose, anio, mes, unidades, todosIndicadores, sesion, indicadoresInfo, onSuccess }: Props) {
  const tardia = useUnidadTardia({ anio, mes, todosIndicadores, sesion, alTerminar: onSuccess, onClose });
  const { unidad, seleccionados } = tardia;

  const mesLabel = MESES_LARGOS[mes] || mes;
  const otrasUnidades = tardia.otrasUnidades(unidades);
  const indsAMostrar = unidad ? tardia.indicadoresDeUnidad(unidad) : todosIndicadores;

  // Sin unidad elegida, la lista arranca abierta; con unidad, cerrada (se abre al tocarla)
  const [listaAbierta, setListaAbierta] = useState(!unidad);
  const esPendiente = tardia.unidadesPendientes.includes(unidad);
  const todosMarcados = indsAMostrar.every(ind => seleccionados.has(ind));
  const [tipo, numero] = unidad.split(' ');
  /** Lo que la unidad tiene guardado en un indicador, para verlo antes de marcarlo. */
  const loGuardado = (ind: string) => {
    const num = tardia.numeradorGuardado(ind);
    const den = tardia.denominadorGuardado(ind);
    return num != null && den != null ? { falta: false, texto: `${num} / ${den}` }
      : { falta: true, texto: num != null ? 'falta denom.' : den != null ? 'falta numer.' : 'sin datos' };
  };
  const numerosDe = (u: string) => tardia.indicadoresDeUnidad(u).map(ind => ind.replace('IAAS ', ''));

  const filaUnidad = (u: string, conChips: boolean) => (
    <button
      key={u}
      type="button"
      role="option"
      aria-selected={unidad === u}
      className={`mut-unidad-row${unidad === u ? ' mut-unidad-row--sel' : ''}`}
      onClick={() => { tardia.elegirUnidad(u); setListaAbierta(false); }}
    >
      <span className="mut-unidad-name">{u}</span>
      {conChips && (
        <span className="mut-unidad-chips">
          {numerosDe(u).map(n => <span key={n} className="mut-unidad-chip">{n}</span>)}
        </span>
      )}
    </button>
  );

  return (
    <div className="mut-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="mut-modal" role="dialog" aria-modal="true" aria-label="Corregir o completar una unidad">

        {/* Encabezado: la unidad elegida al frente */}
        <div className="mut-header">
          <button type="button" className="mut-close" onClick={onClose} aria-label="Cerrar"><IconoCerrar strokeLinejoin="round" /></button>
          <p className="mut-sub">IAAS — {mesLabel} {anio}</p>
          <p className="mut-title">Corregir o completar una unidad</p>

          <p className="mut-label"><span className="mut-paso">1</span> Unidad</p>
          <div className={`mut-selector${listaAbierta ? ' mut-selector--abierto' : ''}`}>
            <button type="button" className="mut-selector-boton" aria-expanded={listaAbierta} onClick={() => setListaAbierta(a => !a)}>
              {unidad && <span className="mut-avatar" aria-hidden="true"><small>{tipo}</small>{numero}</span>}
              <strong>{unidad || 'Elige una unidad'}</strong>
              {unidad && esPendiente && (
                <span className="mut-unidad-chips">
                  {numerosDe(unidad).map(n => (
                    <span key={n} className={`mut-unidad-chip${seleccionados.has(`IAAS ${n}`) ? ' mut-unidad-chip--elegido' : ''}`}>{n}</span>
                  ))}
                </span>
              )}
              <IconoChevronAbajo className="mut-selector-flecha" />
            </button>
            {listaAbierta && (
              <div className="mut-unidad-lista" role="listbox" aria-label="Unidad">
                {tardia.unidadesPendientes.length > 0 && (
                  <div className="mut-unidad-grupo">
                    <div className="mut-unidad-sep">Pendientes</div>
                    {tardia.unidadesPendientes.map(u => filaUnidad(u, true))}
                  </div>
                )}
                {otrasUnidades.length > 0 && (
                  <div className="mut-unidad-grupo">
                    <div className="mut-unidad-sep">Todas las unidades</div>
                    {otrasUnidades.map(u => filaUnidad(u, false))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="mut-body">

          {/* Indicadores */}
          <div className="mut-field">
            <div className="mut-label-fila">
              <p className="mut-label"><span className="mut-paso">2</span> ¿Qué vas a cambiar?</p>
              <button type="button" className="mut-todos" onClick={() => tardia.marcarTodos(indsAMostrar)}>
                {todosMarcados ? 'Quitar todos' : 'Marcar todos'}
              </button>
            </div>
            <div className="mut-ind-chips">
              {indsAMostrar.map(ind => (
                <label key={ind} className={`mut-ind-chip${seleccionados.has(ind) ? ' mut-ind-chip--on' : ''}`}>
                  <input type="checkbox" className="mut-oculto" checked={seleccionados.has(ind)} onChange={() => tardia.alternarIndicador(ind)} />
                  <span className="mut-ind-marca" aria-hidden="true"><IconoPalomita tamano={12} strokeWidth="3.4" /></span>
                  <span className="mut-ind-texto">
                    <strong>{ind}</strong>
                    {unidad && <small className={loGuardado(ind).falta ? 'mut-ind-falta' : ''}>{loGuardado(ind).texto}</small>}
                  </span>
                </label>
              ))}
            </div>
          </div>

          {/* Datos actuales y Excel, lado a lado en computadora */}
          {seleccionados.size === 0 ? (
            <p className="mut-vacio">Marca arriba los indicadores que vas a cambiar y aquí aparecen sus datos.</p>
          ) : (
          <div className="mut-field">
          <p className="mut-label"><span className="mut-paso">3</span> Datos nuevos</p>
          <div className="mut-fila-datos">
            {seleccionados.size > 0 && (
              <div className="mut-field mut-field--datos">
                <div className="mut-det-table">
                  <div className="mut-det-row mut-det-row--head">
                    <span className="mut-det-ind">Indicador</span>
                    <span>Numerador (Excel)</span>
                    <span>Denominador</span>
                  </div>
                  {[...seleccionados].map(ind => {
                    const numGuardado = tardia.numeradorGuardado(ind);
                    const tieneNum    = numGuardado != null;
                    const esIAAS01    = ind === 'IAAS 01';
                    const info        = indicadoresInfo.find(i => i.indicador === ind);
                    const denGuardado = esIAAS01 ? tardia.denominadorGuardado(ind) : undefined;
                    const tieneDen    = denGuardado != null;
                    return (
                      <div key={ind} className={`mut-det-row${tieneNum ? '' : ' mut-det-row--falta'}`}>
                        <span className="mut-det-ind">{ind}</span>
                        <span className={`mut-ind-num${tieneNum ? '' : ' mut-ind-num--miss'}`} data-titulo="Numerador (Excel)">
                          {tieneNum ? numGuardado : 'falta'}
                        </span>
                        {!esIAAS01 ? (
                          <span className="mut-den-wrap">
                            <input
                              type="text" inputMode="numeric" className="mut-den-input"
                              aria-label={`Denominador de ${ind}`}
                              placeholder={info?.columnaDenominador ? info.columnaDenominador.slice(0, 16) : 'Denominador'}
                              value={tardia.denoms[ind] ?? ''}
                              disabled={tardia.sinDato.has(ind)}
                              onChange={e => { if (/^\d*$/.test(e.target.value)) tardia.capturarDenominador(ind, e.target.value); }}
                              onKeyDown={moverEntreDenominadores}
                            />
                            <label className="mut-sindato" title="Marca si esta unidad no tiene dato para este indicador (queda en Gris)">
                              <input type="checkbox" role="switch" className="mut-switch" checked={tardia.sinDato.has(ind)} onChange={() => tardia.alternarSinDato(ind)} />
                              Sin dato
                            </label>
                          </span>
                        ) : tardia.excelDenIaas01 ? (
                          <span className="mut-ind-den-auto" title="Se recalculará con el Excel de denominador que subiste abajo.">
                            se recalcula ({tardia.excelDenIaas01.name.replace('.xlsx', '')})
                          </span>
                        ) : (
                          <span className="mut-ind-den-auto-wrap" title="Se autocalcula con el Excel del denominador, no se edita a mano.">
                            <span className="mut-ind-den-box">
                              {tieneDen ? denGuardado : '—'}
                            </span>
                            <IconoCandado tamano={11} strokeWidth="2.2" />
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="mut-excel-columna">
              <ZonaExcel
                etiqueta="Excel Numerador"
                opcional={!!unidad && !tardia.excelRequerido}
                archivo={tardia.excelUnidad}
                onElegir={tardia.elegirExcelUnidad}
                onQuitar={tardia.quitarExcelUnidad}
              />

              {/* Excel del denominador — solo para IAAS 01 */}
              {tardia.iaas01Elegido && (
                <ZonaExcel
                  etiqueta="Excel Denominador (IAAS 01)"
                  opcional={!tardia.excelDenRequerido}
                  archivo={tardia.excelDenIaas01}
                  onElegir={tardia.elegirExcelDenIaas01}
                  onQuitar={tardia.quitarExcelDenIaas01}
                />
              )}
            </div>
          </div>
          </div>
          )}

          {tardia.error && <p className="mut-error">{tardia.error}</p>}
        </div>

        {/* Pie: siempre visible */}
        <div className="mut-footer">
          {unidad && (
            <p className="mut-warning">
              <IconoAlerta tamano={14} />
              <span>
                {seleccionados.size === 0 ? 'Elige qué vas a cambiar' : <>Reemplazará {seleccionados.size} indicador{seleccionados.size > 1 ? 'es' : ''} de <strong>{unidad}</strong> en {mesLabel} {anio}</>}
              </span>
            </p>
          )}
          <div className="mut-footer-botones">
            <button type="button" className="mut-btn-cancel" onClick={onClose}>Cancelar</button>
            <button type="button" className="mut-btn-confirm" onClick={tardia.confirmar} disabled={seleccionados.size === 0}>
              Guardar cambios
              <IconoFlechaDerecha tamano={13} />
            </button>
          </div>
        </div>
      </div>

      <ModalConfirmarPassword
        isOpen={tardia.mostrarConfirmar}
        onClose={tardia.cerrarConfirmar}
        onConfirm={tardia.enviar}
        enviando={tardia.enviando}
        error={tardia.errorPassword}
        color="var(--color-tinto-gobierno)"
        confirmLabel={tardia.enviando ? 'Actualizando…' : 'Confirmar'}
        infoRows={[
          { label: 'Unidad', value: unidad },
          { label: 'Indicadores', value: textoPorFamilia([...seleccionados]) },
        ]}
      />
    </div>
  );
}
