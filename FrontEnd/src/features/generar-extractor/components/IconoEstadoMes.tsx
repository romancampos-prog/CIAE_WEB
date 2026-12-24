// propios
import type { ClaseEstado } from '@/types/pantallas/generarExtractor';
import { IconoGuion, IconoMedioLleno, IconoPalomita, IconoPalomitaAncha, IconoPunto, IconoReloj, IconoSubir } from '@/components/icons';

/** Un ícono por estado del mes: la celda de la tabla no tiene espacio para texto. */
const IconoEstadoMes = ({ clase }: { clase: ClaseEstado }) => {
  if (clase === 'ok') return <IconoPalomitaAncha tamano={16} strokeWidth={2.6} aria-hidden />;
  if (clase === 'oficial') return <IconoPalomita aria-hidden />;
  if (clase === 'parcial') return <IconoMedioLleno aria-hidden />;
  if (clase === 'previo') return <IconoReloj tamano={13} aria-hidden />;
  if (clase === 'falta') return <IconoSubir tamano={16} aria-hidden />;
  if (clase === 'futuro') return <IconoGuion aria-hidden />;
  return <IconoPunto aria-hidden />;
};

export default IconoEstadoMes;
