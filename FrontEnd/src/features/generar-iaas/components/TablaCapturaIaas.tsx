// react
import { useState, type KeyboardEvent } from 'react';
// propios
import ArchivoUnidadIaas from './ArchivoUnidadIaas';
import CasillaDenominadorIaas from './CasillaDenominadorIaas';
import PuntosAvanceIaas from './PuntosAvanceIaas';
import type { EstadoGenerarIaas } from '@/features/generar-iaas/hooks/useGenerarIaas';

/**
 * Flechas para moverse por la cuadrícula de denominadores sin soltar el teclado: arriba/abajo
 * cambian de unidad (mismo indicador); izquierda/derecha se quedan en la misma unidad.
 */
const moverEnCuadricula = (e: KeyboardEvent<HTMLInputElement>, fila: number, columna: number, columnas: number) => {
  const esVertical   = e.key === 'ArrowDown' || e.key === 'ArrowUp';
  const esHorizontal = e.key === 'ArrowLeft' || e.key === 'ArrowRight';
  if (!esVertical && !esHorizontal) return;
  if (e.key === 'ArrowRight' && columna >= columnas - 1) return;
  if (e.key === 'ArrowLeft'  && columna <= 0) return;

  e.preventDefault();
  // Las casillas guardadas no son inputs: se salta a la siguiente que se pueda escribir.
  const pasoFila = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0;
  const pasoColumna = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
  for (let f = fila + pasoFila, c = columna + pasoColumna; f >= 0 && c >= 0 && c < columnas; f += pasoFila, c += pasoColumna) {
    const celda = document.querySelector(`[data-celda="${f}-${c}"]`);
    if (!celda) return;
    const input = celda.querySelector('input');
    if (input) { input.focus(); return; }
  }
};

/** Captura en escritorio: unidades × (Excel numerador | denominadores IAAS 02–06). El Excel global de IAAS 01 va arriba (TarjetaGlobalIaas). */
const TablaCapturaIaas = ({ iaas }: { iaas: EstadoGenerarIaas }) => {
  const [sobreUnidad, setSobreUnidad]   = useState<string | null>(null);
  const { unidades, indicadores, archivosUnidad } = iaas;

  return (
    <table className="ia-table">
      <thead>
        <tr>
          <th className="ia-col-unidad">Unidad</th>
          <th>Excel numerador<small>IAAS 01 – 06</small></th>
          {indicadores.map(d => (
            <th key={d.indicador}>
              <span className="ia-th-ind">{d.indicador}</span>
              <small>{d.columnaDenominador}</small>
            </th>
          ))}
          <th>Avance</th>
        </tr>
      </thead>
      <tbody>
        {unidades.map((u, i) => {
          const [tipo, numero] = u.split(' ');
          return (
            <tr key={u} className={`ia-tr ia-tr--${iaas.avanceUnidad(u).estado}`}>
              <td>
                <div className="ia-unidad">
                  <span className="ia-avatar" aria-hidden="true"><small>{tipo}</small>{numero}</span>
                  <span className="ia-unit-name">{u}</span>
                </div>
              </td>

              <td
                className={sobreUnidad === u ? 'ia-td-num--over' : ''}
                onDragOver={e => { e.preventDefault(); setSobreUnidad(u); }}
                onDragLeave={() => setSobreUnidad(null)}
                onDrop={e => { e.preventDefault(); setSobreUnidad(null); if (iaas.puedeGenIAAS && !iaas.excelGuardado(u)) iaas.elegirArchivoUnidad(u, e.dataTransfer.files[0]); }}
              >
                <ArchivoUnidadIaas
                  archivo={archivosUnidad[u]}
                  guardado={iaas.excelGuardado(u)}
                  soloLectura={!iaas.puedeGenIAAS}
                  textoSubir="Subir"
                  onElegir={archivo => iaas.elegirArchivoUnidad(u, archivo)}
                  onQuitar={() => iaas.quitarArchivoUnidad(u)}
                />
              </td>

              {indicadores.map((d, j) => (
                <td key={d.indicador} data-celda={`${i}-${j}`}>
                  <CasillaDenominadorIaas iaas={iaas} unidad={u} indicador={d.indicador}
                    onKeyDown={e => moverEnCuadricula(e, i, j, indicadores.length)} />
                </td>
              ))}

              <td><PuntosAvanceIaas iaas={iaas} unidad={u} /></td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
};

export default TablaCapturaIaas;
