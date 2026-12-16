// propios
import type { ArchivoDeIndicador } from '@/types/api/indicadores/extractor';

/** Dice qué aporta el archivo (o la fuente) al indicador; el texto y el papel vienen del backend. */
const EtiquetaUso = ({ uso, papel }: Pick<ArchivoDeIndicador, 'uso' | 'papel'>) => (
  <span className={`exi-uso exi-uso--${papel}`}>{uso}</span>
);

export default EtiquetaUso;
