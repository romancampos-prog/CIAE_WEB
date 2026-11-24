// propios
import type { LadoReporte, OpcionesEditor } from '@/types/api/edicion/edicion';

interface Props {
  bloque: LadoReporte;
  opciones: OpcionesEditor;
  onCambiar: (receta: (bloque: LadoReporte) => void) => void;
}

/** El lado es la población InfoSalud: un sexo y los grupos de edad que se suman. */
const LadoPoblacion = ({ bloque, opciones, onCambiar }: Props) => {
  const sexo = Object.keys(bloque.sexo ?? {})[0] ?? opciones.sexos[0] ?? 'Todos';
  const grupos = bloque.sexo?.[sexo] ?? [];

  const alternar = (grupo: string) => onCambiar(b => {
    const actuales = b.sexo?.[sexo] ?? [];
    const nuevos = actuales.includes(grupo) ? actuales.filter(g => g !== grupo) : opciones.gruposEdad.filter(g => actuales.includes(g) || g === grupo);
    b.sexo = { [sexo]: nuevos };
  });

  return (
    <>
      <div className="ei-paso"><b>2</b>¿Qué población?</div>
      <label className="ei-campo"><span className="ei-lab">Sexo</span>
        <select className="ei-inp" value={sexo} onChange={e => onCambiar(b => { b.sexo = { [e.target.value]: b.sexo?.[sexo] ?? [] }; })}>
          {opciones.sexos.map(s => <option key={s} value={s}>{s}</option>)}
        </select></label>
      <div className="ei-campo">
        <span className="ei-lab">Grupos de edad: toca para agregar o quitar ({grupos.length} elegidos)</span>
        <div className="ei-grupos">
          {opciones.gruposEdad.map(g => (
            <button key={g} type="button" className={`ei-grupo${grupos.includes(g) ? ' ei-grupo--on' : ''}`} aria-pressed={grupos.includes(g)} onClick={() => alternar(g)}>
              {g.replace(/\s+/g, ' ')}
            </button>
          ))}
        </div>
      </div>
      <p className="ei-nota">Se suma la población de los grupos elegidos.</p>
    </>
  );
};

export default LadoPoblacion;
