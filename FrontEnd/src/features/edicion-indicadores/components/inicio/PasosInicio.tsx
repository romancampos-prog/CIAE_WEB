// propios
import { IconoCarpeta, IconoLapiz, IconoMas, IconoPalomita, IconoRuta } from '@/components/icons';
import type { AccionInicio } from '@/features/edicion-indicadores/utils/inicioEditor';

interface PropsPasosInicio {
  paso: number;
  accion: AccionInicio | null;
  nombreFamilia: string;
  irAPaso: (paso: number) => void;
}

/** Los tres pasos de arriba: el actual en verde, los hechos con palomita y lo que se eligió. */
const PasosInicio = ({ paso, accion, nombreFamilia, irAPaso }: PropsPasosInicio) => {
  const pasos = [
    { Icono: IconoRuta, titulo: '¿Qué quieres hacer?', detalle: accion ? (accion === 'editar' ? 'Cambiar uno' : 'Agregar uno') : 'Elige una opción' },
    { Icono: IconoCarpeta, titulo: 'Familia', detalle: paso > 2 && nombreFamilia ? nombreFamilia : 'Elige la familia' },
    accion === 'nuevo'
      ? { Icono: IconoMas, titulo: 'Indicador nuevo', detalle: 'Clave y cómo empezar' }
      : { Icono: IconoLapiz, titulo: 'Indicador', detalle: 'Elige cuál' },
  ];

  return (
    <ol className="eip-pasos" aria-label="Pasos">
      {pasos.map(({ Icono, titulo, detalle }, i) => {
        const numero = i + 1;
        const estado = numero < paso ? 'hecho' : numero === paso ? 'activo' : '';
        return (
          <li key={numero} className={estado ? `eip-paso--${estado}` : undefined}>
            <button type="button" disabled={numero > paso} aria-current={numero === paso ? 'step' : undefined} onClick={() => irAPaso(numero)}>
              <span className="eip-circulo">{numero < paso ? <IconoPalomita tamano={16} /> : <Icono tamano={18} />}</span>
              <span className="eip-paso-texto">
                <small>Paso {numero} de 3</small>
                <b>{titulo}</b>
                <span>{detalle}</span>
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
};

export default PasosInicio;
