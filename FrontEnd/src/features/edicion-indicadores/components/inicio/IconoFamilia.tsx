// propios
import useTema from '@/hooks/useTema';
import { urlIcono } from '@/features/indicadores';
import type { FamiliaEdicion } from '@/types/api/edicion/edicion';

interface PropsIconoFamilia {
  clave: string;
  familia: FamiliaEdicion | undefined;
  chico?: boolean;
}

/** El ícono de la familia (el mismo de Generar y Gráficas) sobre un cuadro con su color. */
const IconoFamilia = ({ clave, familia, chico = false }: PropsIconoFamilia) => {
  const { esOscuro } = useTema();
  const color = (esOscuro && familia?.colorOscuro) || familia?.color || 'var(--marca-texto)';
  const icono = urlIcono(familia?.imagen);

  return (
    <span className={`eip-icono-familia${chico ? ' eip-icono-familia--chico' : ''}`} style={{ '--tono': color } as React.CSSProperties}>
      {icono ? <img src={icono} alt="" /> : <b>{clave.slice(0, 4)}</b>}
    </span>
  );
};

export default IconoFamilia;
