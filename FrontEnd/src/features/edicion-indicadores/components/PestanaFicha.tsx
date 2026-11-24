// propios
import type { BloqueIndicador } from '@/types/api/edicion/edicion';

interface Props {
  indicador: BloqueIndicador;
  periodicidades: string[];
  onCambiar: (receta: (b: BloqueIndicador) => void) => void;
}

const CAMPOS: { clave: string; etiqueta: string; largo?: boolean }[] = [
  { clave: 'titulo', etiqueta: 'Título' },
  { clave: 'objetivo', etiqueta: 'Objetivo', largo: true },
  { clave: 'descNum', etiqueta: 'Qué cuenta el numerador', largo: true },
  { clave: 'descDen', etiqueta: 'Qué cuenta el denominador', largo: true },
];

/** Los textos de la ficha técnica y la periodicidad. */
const PestanaFicha = ({ indicador, periodicidades, onCambiar }: Props) => {
  const info = indicador.informacion ?? {};
  const cambiar = (clave: string, valor: string) => onCambiar(b => { b.informacion = { ...(b.informacion ?? {}), [clave]: valor }; });

  return (
    <div className="ei-panel">
      {CAMPOS.map(({ clave, etiqueta, largo }) => (
        <label key={clave} className="ei-campo"><span className="ei-lab">{etiqueta}</span>
          {largo
            ? <textarea className="ei-inp" value={info[clave] ?? ''} onChange={e => cambiar(clave, e.target.value)} />
            : <input className="ei-inp" value={info[clave] ?? ''} onChange={e => cambiar(clave, e.target.value)} />}
        </label>
      ))}
      <label className="ei-campo ei-angosto"><span className="ei-lab">Periodicidad</span>
        <select className="ei-inp" value={indicador.periodicidad ?? ''} onChange={e => onCambiar(b => { b.periodicidad = e.target.value; })}>
          {indicador.periodicidad && !periodicidades.includes(indicador.periodicidad) && <option>{indicador.periodicidad}</option>}
          {periodicidades.map(p => <option key={p} value={p}>{p}</option>)}
        </select></label>
    </div>
  );
};

export default PestanaFicha;
