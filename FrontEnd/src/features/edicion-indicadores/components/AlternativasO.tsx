// propios
import type { CondicionFiltro, OpcionConNombre } from '@/types/api/edicion/edicion';
import ListaCondiciones from './ListaCondiciones';

interface Props {
  alternativas: Record<string, CondicionFiltro>[];
  referencia: Record<string, string> | null;
  reglas: OpcionConNombre[];
  onCambiar: (alternativas: Record<string, CondicionFiltro>[]) => void;
}

/**
 * El «o»: además de las condiciones de arriba, la fila debe cumplir al menos una de estas alternativas
 * (cada una con sus propias condiciones). Ej. MT 04: parto con método de parto, o aborto con método de aborto.
 */
const AlternativasO = ({ alternativas, referencia, reglas, onCambiar }: Props) => (
  <>
    {alternativas.map((condiciones, i) => (
      <div key={i} className="ei-alternativa">
        <div className="ei-fila-entre">
          <b>{i === 0 ? 'Alternativa 1' : `o alternativa ${i + 1}`}</b>
          <button type="button" className="ei-quitar" onClick={() => onCambiar(alternativas.filter((_, j) => j !== i))}>Quitar alternativa</button>
        </div>
        <ListaCondiciones condiciones={condiciones} referencia={referencia} reglas={reglas}
          onCambiar={nuevas => onCambiar(alternativas.map((a, j) => (j === i ? nuevas : a)))} />
      </div>
    ))}
    <button type="button" className="ei-agregar" onClick={() => onCambiar([...alternativas, {}])}>＋ Agregar una alternativa («o»)</button>
  </>
);

export default AlternativasO;
