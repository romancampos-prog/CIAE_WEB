// react
import { Fragment } from 'react';
// propios
import type { CasoError } from '@/types/pantallas/generarFtp';
import { IconoArchivo, IconoCapas, IconoCerrar, IconoHojaExcel, IconoPalomita } from '@/components/icons';
import { marcarDistinto, partirDetalle, partirFecha } from '@/features/generar-ftp/utils/restricciones';
import BotonCopiar from '@/features/generar-ftp/components/VentanaErrores/BotonCopiar';

/** Una fecha con lo que no coincide marcado. */
const FechaMarcada = ({ texto, contra, tono }: { texto: string; contra: string; tono: 'bien' | 'mal' }) => (
  <code className="vef-nombre">
    {marcarDistinto(texto, contra).map((trozo, i) => (
      trozo.distinto ? <span key={i} className={`vef-distinto vef-distinto--${tono}`}>{trozo.texto}</span> : <Fragment key={i}>{trozo.texto}</Fragment>
    ))}
  </code>
);

/** "K3 y K2" → "K3 (columna K, fila 3) y K2 (columna K, fila 2)", para encontrarla rápido en el Excel. */
const dondeEsta = (celda: string) => celda.replace(/([A-Z]+)(\d+)/g, '$1$2 (columna $1, fila $2)');

/** Un archivo con la fecha de otro periodo: lo que debe decir contra lo que trae. */
const TarjetaFecha = ({ caso }: { caso: CasoError }) => {
  const { ruta, detalle } = partirDetalle(caso.ruta);
  const { motivo, dice, debeDecir, hoja, celda } = partirFecha(detalle);
  const faltaLaHoja = debeDecir == null;

  return (
    <li className="vef-tarjeta">
      <div className="vef-tarjeta-titulo">
        <span className="vef-tarjeta-icono" aria-hidden="true"><IconoCapas tamano={15} /></span>
        <strong>{caso.unidad}</strong>
      </div>
      <p className="vef-tarjeta-detalle">{motivo}</p>

      {(debeDecir ?? hoja) && (
        <div className="vef-comparacion vef-comparacion--apilada">
          <span className="vef-rotulo vef-rotulo--bien"><IconoPalomita tamano={13} strokeWidth="3" /> {faltaLaHoja ? 'Debe traer la hoja' : 'Debe decir'}</span>
          <FechaMarcada texto={debeDecir ?? hoja ?? ''} contra={dice ?? debeDecir ?? hoja ?? ''} tono="bien" />
          <span className="vef-rotulo vef-rotulo--mal"><IconoCerrar tamano={12} /> {faltaLaHoja ? 'En el archivo' : celda || !dice ? 'El archivo dice' : 'El nombre dice'}</span>
          {dice && debeDecir
            ? <FechaMarcada texto={dice} contra={debeDecir} tono="mal" />
            : <span className="vef-sin-dato">{faltaLaHoja ? 'No está esa hoja' : 'Sin fecha'}</span>}
        </div>
      )}

      <ul className="vef-datos">
        {hoja && celda && <li><IconoHojaExcel tamano={14} aria-hidden="true" /><span>La fecha se lee en la hoja <strong>{hoja}</strong>, celda <strong>{dondeEsta(celda)}</strong></span></li>}
        <li><IconoArchivo tamano={14} aria-hidden="true" /><span>{ruta.split('/').pop()}</span></li>
      </ul>
      <BotonCopiar texto={ruta} etiqueta="Copiar ruta del archivo" />
    </li>
  );
};

export default TarjetaFecha;
