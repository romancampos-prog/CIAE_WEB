// react
import { useState } from 'react';
// propios
import type { ConteoUnidadVistaPrevia, LadoVistaPrevia, VistaPreviaExtractor } from '@/types/api/indicadores/extractor';
import { IconoAlerta, IconoChevronAbajo, IconoError, IconoExito } from '@/components/icons';
import { MESES_LARGOS_ARR } from '@/features/indicadores';

interface Props {
  vista: VistaPreviaExtractor;
  iconoDe: Record<string, string | null>;
}

const NOMBRE_LADO = { numerador: 'Numerador', denominador: 'Denominador' } as const;

const numero = (valor: number | null | undefined) => (valor === null || valor === undefined ? '—' : valor.toLocaleString('es-MX'));
const conSigno = (valor: number) => (valor > 0 ? `+${numero(valor)}` : numero(valor));
const diferencia = (u: ConteoUnidadVistaPrevia) => (u.mesAnterior === null ? null : u.archivo - u.mesAnterior);
const sinCasos = (u: ConteoUnidadVistaPrevia) => u.archivo === 0 && !u.guardado && !u.mesAnterior;

/** Lo que dicen las columnas de mes/año del propio archivo contra el mes que se eligió. */
function AvisoPeriodo({ vista }: { vista: VistaPreviaExtractor }) {
  const { periodo, periodoCoincide, mes, anio } = vista;

  if (!periodo) {
    return (
      <p className="exr-aviso exr-aviso--alerta"><IconoAlerta tamano={18} />
        El archivo no trae columnas de mes y año: no se pudo confirmar que sea de {mes} {anio}. Revisa los conteos antes de guardar.</p>
    );
  }

  const delArchivo = `${MESES_LARGOS_ARR[periodo.mes - 1]} ${periodo.anio}`;
  return periodoCoincide ? (
    <p className="exr-aviso exr-aviso--ok"><IconoExito tamano={18} />
      El archivo es de {delArchivo} ({periodo.porcentaje} % de sus filas).</p>
  ) : (
    <p className="exr-aviso exr-aviso--error"><IconoError tamano={18} />
      El archivo es de {delArchivo}, no de {mes} {anio}. Elige el archivo correcto o cambia de mes.</p>
  );
}

/** Un lado de un indicador: total en el encabezado y, al abrirlo, unidad por unidad. */
function TarjetaLado({ lado, vista, icono, soloAlertas }: { lado: LadoVistaPrevia; vista: VistaPreviaExtractor; icono: string | null; soloAlertas: boolean }) {
  const { total } = lado;
  const hayGuardado = total?.guardado !== null && total?.guardado !== undefined;
  const hayAnterior = total?.mesAnterior !== null && total?.mesAnterior !== undefined;
  const visibles = lado.unidades.filter(u => (soloAlertas ? u.alerta : !sinCasos(u)));
  const ocultas = lado.unidades.length - visibles.length;
  const clase = lado.error ? 'exr-lado--error' : lado.alertas ? 'exr-lado--alerta' : '';

  return (
    <details className={`exr-lado ${clase}`} open={!!lado.error || lado.alertas > 0}>
      <summary>
        {icono && <img src={icono} alt="" className="exr-lado-icono" />}
        <span className="exr-lado-titulo"><b>{lado.indicador}</b> · {NOMBRE_LADO[lado.lado]}</span>
        <span className="exr-lado-resumen">
          {lado.error ? <span className="exr-chip exr-chip--error">No se puede guardar</span> : (
            <>
              <b>{numero(total?.archivo)}</b> casos
              {hayAnterior && <span className="exr-tenue"> · {vista.mesAnterior}: {numero(total?.mesAnterior)}</span>}
              {lado.alertas > 0 && <span className="exr-chip exr-chip--alerta">{lado.alertas} con cambio fuerte</span>}
            </>
          )}
        </span>
        <IconoChevronAbajo tamano={16} className="exr-flecha" />
      </summary>

      {lado.error ? <p className="exr-error-lado">{lado.error}</p> : (
        <div className="exr-lado-cuerpo">
          <p className="exr-tenue">
            {numero(lado.filasQueCuentan)} filas cumplen las condiciones del indicador
            {!!lado.fueraDeCatalogo && ` · ${numero(lado.fueraDeCatalogo)} son de unidades fuera del catálogo (otra delegación o sin unidad) y no van a ninguna unidad`}
            {lado.sinFecha !== null && ` · ${numero(lado.sinFecha)} sin fecha de ingreso`}.
          </p>
          {visibles.length === 0 ? <p className="exr-tenue">{soloAlertas ? 'Ninguna unidad con cambio fuerte.' : 'Ninguna unidad tiene casos.'}</p> : (
            <div className="exr-tabla-scroll">
              <table className="exr-tabla">
                <thead>
                  <tr>
                    <th>Unidad</th>
                    <th>Este archivo</th>
                    {hayGuardado && <th>Guardado de {vista.mes}</th>}
                    {hayAnterior && <th>{vista.mesAnterior}</th>}
                    {hayAnterior && <th>Cambio</th>}
                  </tr>
                </thead>
                <tbody>
                  {visibles.map(u => {
                    const cambio = diferencia(u);
                    return (
                      <tr key={u.unidad} className={u.alerta ? 'exr-fila-alerta' : undefined}>
                        <td>{u.alerta && <IconoAlerta tamano={14} aria-label="Cambio fuerte" />}{u.unidad}</td>
                        <td>{numero(u.archivo)}</td>
                        {hayGuardado && <td className={u.guardado !== u.archivo ? 'exr-distinto' : undefined}>{numero(u.guardado)}</td>}
                        {hayAnterior && <td>{numero(u.mesAnterior)}</td>}
                        {hayAnterior && <td className="exr-cambio">{cambio === null ? '—' : conSigno(cambio)}</td>}
                      </tr>
                    );
                  })}
                </tbody>
                {total && (
                  <tfoot>
                    <tr>
                      <td>Total</td>
                      <td>{numero(total.archivo)}</td>
                      {hayGuardado && <td>{numero(total.guardado)}</td>}
                      {hayAnterior && <td>{numero(total.mesAnterior)}</td>}
                      {hayAnterior && <td className="exr-cambio">{conSigno(total.archivo - (total.mesAnterior ?? 0))}</td>}
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          )}
          {!soloAlertas && ocultas > 0 && <p className="exr-tenue">{ocultas} unidades sin casos en ningún mes no se muestran.</p>}
        </div>
      )}
    </details>
  );
}

/**
 * Lo que trae el archivo antes de guardarlo: si es del mes elegido, cuántas filas cuentan y los
 * casos por unidad de cada indicador junto a lo ya guardado y al mes anterior (los cambios
 * fuertes se marcan con la regla que manda el backend).
 */
const VistaPreviaArchivo = ({ vista, iconoDe }: Props) => {
  const [soloAlertas, setSoloAlertas] = useState(false);

  if (vista.errorArchivo) return <p className="ex-error exr-multilinea">{vista.errorArchivo}</p>;

  const conError = vista.lados.filter(l => l.error);
  const errorDeTodos = conError.length === vista.lados.length && new Set(conError.map(l => l.error)).size === 1 ? conError[0]?.error : null;
  const alertas = vista.lados.reduce((suma, l) => suma + l.alertas, 0);

  return (
    <div className="exr">
      <AvisoPeriodo vista={vista} />
      <p className="exr-tenue">{numero(vista.filasLeidas)} filas leídas. Todavía no se ha guardado nada.</p>
      {vista.yaSubido && (
        <p className="ex-aviso-reemplazo">
          {vista.mes} {vista.anio} ya estaba subido: al guardar se reemplaza lo de la columna «Guardado de {vista.mes}» y se recalculan los cortes cerrados que lo incluyan.
        </p>
      )}

      {errorDeTodos ? (
        vista.periodoCoincide !== false && <p className="ex-error exr-multilinea">{errorDeTodos}</p>
      ) : (
        <>
          {conError.length > 0 && (
            <p className="exr-aviso exr-aviso--alerta"><IconoAlerta tamano={18} />
              {conError.length} de {vista.lados.length} no se podrán guardar con este archivo; los demás sí.</p>
          )}
          {alertas > 0 && (
            <div className="exr-barra">
              <label className="exr-check">
                <input type="checkbox" checked={soloAlertas} onChange={e => setSoloAlertas(e.target.checked)} />
                Solo unidades con cambio fuerte ({alertas})
              </label>
              <span className="exr-tenue">{vista.reglaAlerta}</span>
            </div>
          )}
          {vista.lados.map(lado => (
            <TarjetaLado key={`${lado.indicador}-${lado.lado}`} lado={lado} vista={vista} icono={iconoDe[lado.indicador] ?? null} soloAlertas={soloAlertas} />
          ))}
        </>
      )}
    </div>
  );
};

export default VistaPreviaArchivo;
