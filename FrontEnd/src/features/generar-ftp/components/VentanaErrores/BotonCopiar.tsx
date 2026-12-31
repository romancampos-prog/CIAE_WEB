// react
import { useState } from 'react';
// propios
import { IconoCopiar, IconoPalomita } from '@/components/icons';

/** Copia la ruta; el portapapeles puede no estar disponible (sitio sin HTTPS). */
const BotonCopiar = ({ texto, etiqueta }: { texto: string; etiqueta: string }) => {
  const [resultado, setResultado] = useState<'copiada' | 'fallo' | null>(null);

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(texto);
      setResultado('copiada');
    } catch {
      setResultado('fallo');
    }
    setTimeout(() => setResultado(null), 1800);
  };

  return (
    <button type="button" className="vef-copiar" onClick={copiar}>
      {resultado === 'copiada' ? <IconoPalomita tamano={12} strokeWidth="3" /> : <IconoCopiar tamano={13} />}
      {resultado === 'copiada' ? 'Copiada' : resultado === 'fallo' ? 'No se pudo' : etiqueta}
    </button>
  );
};

export default BotonCopiar;
