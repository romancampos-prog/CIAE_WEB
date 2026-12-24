// propios
import { IconoPalomita } from '@/components/icons';
import type { SemanaODefinitivo } from '@/types/pantallas/generarExtractor';

interface Props {
  mes: string;
  /** null = todavía no se elige. */
  elegida: SemanaODefinitivo | null;
  alElegir: (semana: SemanaODefinitivo) => void;
}

const OPCIONES: SemanaODefinitivo[] = [1, 2, 3, 4, 5, 'definitivo'];

/** Qué cambia según lo elegido, para que no haya sorpresas al guardar. */
const consecuencia = (mes: string, elegida: SemanaODefinitivo | null) => {
  if (elegida === null) return 'Elige una opción para poder guardar.';
  if (elegida === 'definitivo') return `Queda como el dato de ${mes.toLowerCase()} y ya cuenta en los acumulados y los cortes.`;
  return 'Se guarda aparte, como avance: no cuenta como mes cerrado y lo reemplaza la siguiente semana o el definitivo.';
};

/** De qué semana es el archivo de un mes que todavía no cierra, o si ya es el definitivo. */
const SelectorSemana = ({ mes, elegida, alElegir }: Props) => (
  <div className="exs" role="radiogroup" aria-labelledby="exs-titulo" aria-describedby="exs-ayuda">
    <p id="exs-titulo" className="exs-titulo">¿De qué semana de {mes.toLowerCase()} es este archivo?</p>
    <p id="exs-ayuda" className="exs-ayuda">La última semana que trae el archivo, o definitivo si ya es el del mes completo.</p>
    <div className="exs-opciones">
      {OPCIONES.map(opcion => (
        <label key={opcion} className={`exs-opcion${opcion === 'definitivo' ? ' exs-opcion--definitivo' : ''}`}>
          <input type="radio" name="exs-semana" checked={elegida === opcion} onChange={() => alElegir(opcion)} />
          <span className="exs-tecla">
            <small>{opcion === 'definitivo' ? 'El mes ya cerró' : 'Semana'}</small>
            <strong>{elegida === opcion && <IconoPalomita tamano={13} strokeWidth="3" aria-hidden />}{opcion === 'definitivo' ? 'Definitivo' : opcion}</strong>
          </span>
        </label>
      ))}
    </div>
    <p className="exs-nota" role="status">{consecuencia(mes, elegida)}</p>
  </div>
);

export default SelectorSemana;
