// propios
import type { BloqueIndicador, ReglasSemaforo, Semaforo } from '@/types/api/edicion/edicion';

interface Props {
  indicador: BloqueIndicador;
  onCambiar: (receta: (b: BloqueIndicador) => void) => void;
}

const NIVELES = ['Esperado', 'Medio', 'Bajo'] as const;

/** {nivel: regla} o, cuando cambia por mes / tipo de unidad, {grupo: {nivel: regla}}. */
const esPorGrupo = (s: Semaforo) => Object.values(s).some(v => v !== null && typeof v === 'object');

/** Las reglas de color del resultado; una fila por mes o tipo de unidad si así viene en el mapeo. */
const PestanaSemaforo = ({ indicador, onCambiar }: Props) => {
  const semaforo: Semaforo = indicador.semaforo ?? { Esperado: '', Medio: null, Bajo: '' };
  const porGrupo = esPorGrupo(semaforo);
  const filas: [string, ReglasSemaforo][] = porGrupo
    ? Object.entries(semaforo).map(([grupo, reglas]) => [grupo, (reglas ?? {}) as ReglasSemaforo])
    : [['Todo el año', semaforo as ReglasSemaforo]];

  const cambiar = (grupo: string, nivel: string, valor: string) => onCambiar(b => {
    const s = structuredClone(b.semaforo ?? {}) as Semaforo;
    const regla = valor.trim() === '' ? null : valor;
    if (porGrupo) s[grupo] = { ...((s[grupo] ?? {}) as ReglasSemaforo), [nivel]: regla };
    else s[nivel] = regla;
    b.semaforo = s;
  });

  return (
    <div className="ei-panel">
      <div className="ei-paso"><b>1</b>¿De qué color sale el resultado?</div>
      <p className="ei-ayuda">Escribe la regla de cada color: <code>&gt;= 80</code>, <code>&lt;= 67.53</code>, <code>&gt; 1.7 a &lt; 2.3</code> o <code>&lt; 1 o &gt; 7</code>. Esperado y Bajo son obligatorios; Medio vacío = no aplica.{porGrupo ? ' Este indicador cambia por mes o por tipo de unidad: una fila por cada uno.' : ''}</p>
      <div className="ei-tabla-scroll">
        <table className="ei-tabla-semaforo">
          <thead><tr><th>{porGrupo ? 'Mes / tipo' : ''}</th>{NIVELES.map(n => <th key={n}><span className={`ei-punto ei-punto--${n.toLowerCase()}`} />{n}</th>)}</tr></thead>
          <tbody>
            {filas.map(([grupo, reglas]) => (
              <tr key={grupo}>
                <th scope="row">{grupo}</th>
                {NIVELES.map(n => (
                  <td key={n}><input className="ei-inp ei-mono" aria-label={`${grupo} · ${n}`} value={reglas[n] ?? ''} placeholder={n === 'Medio' ? 'no aplica' : 'obligatorio'} onChange={e => cambiar(grupo, n, e.target.value)} /></td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default PestanaSemaforo;
