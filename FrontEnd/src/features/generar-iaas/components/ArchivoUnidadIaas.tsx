// propios
import { IconoCerrar, IconoPalomita, IconoSubirNube } from '@/components/icons';

interface Props {
  archivo: File | undefined;
  /** El numerador de la unidad ya está en la base: no se vuelve a subir aquí. */
  guardado: boolean;
  soloLectura: boolean;
  textoSubir: string;
  onElegir: (archivo: File | undefined) => void;
  onQuitar: () => void;
}

/** El Excel numerador de una unidad: guardado, elegido (con botón para quitarlo) o el botón para subirlo. */
const ArchivoUnidadIaas = ({ archivo, guardado, soloLectura, textoSubir, onElegir, onQuitar }: Props) => {
  if (guardado) return <span className="ia-guardado"><IconoPalomita tamano={12} strokeWidth="3" /> Guardado</span>;
  if (archivo) {
    return (
      <div className="ia-mini-archivo">
        <span title={archivo.name}>{archivo.name}</span>
        <button title="Quitar archivo" aria-label="Quitar archivo" onClick={onQuitar}>
          <IconoCerrar strokeLinejoin="round" />
        </button>
      </div>
    );
  }
  if (soloLectura) return <span className="ia-vacio">—</span>;
  return (
    <label className="ia-mini-subir">
      <input type="file" accept=".xlsx" className="ia-oculto" onChange={e => { onElegir(e.target.files?.[0]); e.target.value = ''; }} />
      <IconoSubirNube /><span>{textoSubir}</span>
    </label>
  );
};

export default ArchivoUnidadIaas;
