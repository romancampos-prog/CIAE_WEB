// react
import type { KeyboardEvent } from 'react';
// propios
import type { CampoIndoqc, EstadoCapturaIndoqc } from '@/features/generar-indoqc/hooks/useCapturaIndoqc';
import type { ResultadoUnidadIndoqc } from '@/types/api/indicadores/indoqc';

// En el mismo orden que la tabla de INDOQC: primero Solicitudes, luego [<=20].
const CAMPOS: CampoIndoqc[] = ['denominador', 'numerador'];
const CLAVE_TOTAL = 'TOTAL_OOAD';

const ETIQUETA_COLOR: Record<ResultadoUnidadIndoqc['color'], string> = {
  Esperado: 'Esperado', Medio: 'Medio', Bajo: 'Bajo', Gris: 'Sin dato',
};

interface PropsTablaCapturaIndoqc {
  iq: EstadoCapturaIndoqc;
}

/** Flechas arriba/abajo cambian de unidad en la misma columna; Enter baja (como en Excel). */
const moverConTeclado = (e: KeyboardEvent<HTMLInputElement>, fila: number, columna: number) => {
  const destino = e.key === 'ArrowDown' || e.key === 'Enter' ? fila + 1 : e.key === 'ArrowUp' ? fila - 1 : null;
  if (destino === null) return;
  e.preventDefault();
  document.querySelector<HTMLInputElement>(`[data-iq-celda="${destino}-${columna}"]`)?.focus();
};

const Resultado = ({ dato, calculando }: { dato: ResultadoUnidadIndoqc | undefined; calculando: boolean }) => {
  if (!dato) return <span className="iq-resultado iq-resultado--vacio">—</span>;
  return (
    <span className={`iq-resultado ${calculando ? 'iq-resultado--calculando' : ''}`}>
      <span className="iq-porcentaje">{dato.resultado === null ? '—' : `${dato.resultado.toFixed(2)} %`}</span>
      <span className={`iq-semaforo iq-semaforo--${dato.color.toLowerCase()}`}>{ETIQUETA_COLOR[dato.color]}</span>
    </span>
  );
};

/** Una fila por unidad: Solicitudes y [<=20] se capturan; el % y el semáforo los calcula el backend. */
const TablaCapturaIndoqc = ({ iq }: PropsTablaCapturaIndoqc) => {
  const { indicador, vistaPrevia, calculando } = iq;
  if (!indicador) return null;

  const encabezado: Record<CampoIndoqc, string> = {
    denominador: indicador.columnaDenominador,
    numerador:   indicador.columnaNumerador,
  };
  const total = vistaPrevia?.[CLAVE_TOTAL];

  return (
    <div className="iq-tabla-marco">
      <table className="iq-tabla">
        <thead>
          <tr>
            <th scope="col" className="iq-th-unidad">Unidad</th>
            <th scope="col">Denominador<small>{encabezado.denominador}</small></th>
            <th scope="col">Numerador<small>{encabezado.numerador}</small></th>
            <th scope="col" className="iq-th-resultado">Resultado</th>
          </tr>
        </thead>
        <tbody>
          {indicador.unidades.map(({ clave, nombre }, fila) => (
            <tr key={clave}>
              <th scope="row" className="iq-td-unidad">
                <span className="iq-unidad-nombre">{nombre}</span>
                <span className="iq-unidad-clave">{clave}</span>
              </th>
              {CAMPOS.map((campo, columna) => (
                <td key={campo} className="iq-td-valor">
                  <input
                    className="iq-input"
                    inputMode="numeric"
                    autoComplete="off"
                    aria-label={`${encabezado[campo]} de ${nombre}`}
                    data-iq-celda={`${fila}-${columna}`}
                    value={iq.valorDe(nombre, campo)}
                    onChange={e => iq.escribir(nombre, campo, e.target.value)}
                    onKeyDown={e => moverConTeclado(e, fila, columna)}
                    onFocus={e => e.target.select()}
                  />
                </td>
              ))}
              <td><Resultado dato={vistaPrevia?.[nombre]} calculando={calculando} /></td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row" className="iq-td-unidad">TOTAL OOAD</th>
            <td className="iq-td-total">{total?.denominador?.toLocaleString('es-MX') ?? '—'}</td>
            <td className="iq-td-total">{total?.numerador?.toLocaleString('es-MX') ?? '—'}</td>
            <td><Resultado dato={total} calculando={calculando} /></td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
};

export default TablaCapturaIndoqc;
