// propios
import { partirDuplicados, partirFecha } from '@/features/generar-ftp/utils/restricciones';
import type { AccionDuplicado } from '@/features/generar-ftp/utils/restricciones';

const TONO: Record<AccionDuplicado, string> = { 'Se usó': 'bien', Borrar: 'mal', Revisar: 'parecida' };

/** De los que sobran basta el motivo y la fecha que traen; la que deben decir ya la tiene el que se usó. */
const porQueSobra = (nota: string) => {
  const { motivo, dice } = partirFecha(nota);
  return dice ? `${motivo}: dice «${dice}»` : motivo;
};

/** Los archivos repetidos de una unidad: cuál se usó y qué hacer con los demás. */
const ArchivosDuplicados = ({ detalle }: { detalle: string }) => (
  <ul className="vef-duplicados">
    {partirDuplicados(detalle).map(({ accion, archivo, nota }) => (
      <li key={archivo}>
        <span className={`vef-rotulo vef-rotulo--${TONO[accion]}`}>{accion}</span>
        <div>
          <code>{archivo}</code>
          {nota && <p>{accion === 'Borrar' ? porQueSobra(nota) : nota}</p>}
        </div>
      </li>
    ))}
  </ul>
);

export default ArchivosDuplicados;
