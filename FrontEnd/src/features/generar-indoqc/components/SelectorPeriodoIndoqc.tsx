// propios
import { IconoPalomita } from '@/components/icons';
import type { EstadoCapturaIndoqc } from '@/features/generar-indoqc/hooks/useCapturaIndoqc';

const MESES_CORTOS = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

interface PropsSelectorPeriodoIndoqc {
  iq: EstadoCapturaIndoqc;
}

/** Año y los 12 meses; la palomita marca los meses que ya tienen captura guardada. */
const SelectorPeriodoIndoqc = ({ iq }: PropsSelectorPeriodoIndoqc) => {
  const guardados = iq.captura?.mesesGuardados ?? [];

  return (
    <div className="iq-periodo">
      <label className="iq-anio">
        <span>Año</span>
        <select value={iq.anio} onChange={e => iq.cambiarPeriodo(Number(e.target.value), iq.mes)}>
          {iq.aniosDisponibles.map(a => <option key={a} value={a}>{a}</option>)}
        </select>
      </label>

      <div className="iq-meses" role="group" aria-label="Mes a capturar">
        {MESES_CORTOS.map((nombre, i) => {
          const numero = i + 1;
          const guardado = guardados.includes(String(numero).padStart(2, '0'));
          const activo = numero === iq.mes;
          return (
            <button
              key={nombre}
              type="button"
              className={`iq-mes ${activo ? 'iq-mes--activo' : ''} ${guardado ? 'iq-mes--guardado' : ''}`}
              aria-pressed={activo}
              aria-label={`${nombre}${guardado ? ', capturado' : ''}`}
              onClick={() => iq.cambiarPeriodo(iq.anio, numero)}
            >
              {nombre}
              {guardado && <IconoPalomita tamano={10} className="iq-mes-palomita" />}
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default SelectorPeriodoIndoqc;
