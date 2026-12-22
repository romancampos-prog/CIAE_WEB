// react
import type { KeyboardEvent } from 'react';
// propios
import { IconoPalomita } from '@/components/icons';
import type { EstadoGenerarIaas } from '@/features/generar-iaas/hooks/useGenerarIaas';

interface Props {
  iaas: EstadoGenerarIaas;
  unidad: string;
  indicador: string;
  onKeyDown?: (e: KeyboardEvent<HTMLInputElement>) => void;
}

/** Un denominador: lo guardado se muestra fijo; lo que falta se escribe (solo enteros). */
const CasillaDenominadorIaas = ({ iaas, unidad, indicador, onKeyDown }: Props) => {
  const guardado = iaas.denominadorGuardado(unidad, indicador);
  if (guardado != null) return <span className="ia-guardado ia-guardado--num"><IconoPalomita tamano={10} strokeWidth="3" /> {guardado}</span>;
  if (!iaas.puedeGenIAAS) return <span className="ia-vacio">—</span>;
  const valor = iaas.denominadorDe(unidad, indicador);
  return (
    <input
      type="text"
      inputMode="numeric"
      aria-label={`${indicador} de ${unidad}`}
      className={`ia-num ${valor !== '' ? 'ia-num--lleno' : ''}`}
      placeholder="—"
      value={valor}
      onChange={e => { if (/^\d*$/.test(e.target.value)) iaas.capturarDenominador(unidad, indicador, e.target.value); }}
      onKeyDown={onKeyDown}
    />
  );
};

export default CasillaDenominadorIaas;
