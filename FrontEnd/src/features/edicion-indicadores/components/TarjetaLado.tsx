// propios
import type { CatalogoReportesFtp, LadoReporte, OpcionesEditor } from '@/types/api/edicion/edicion';
import { ladoVacio, opcionesAvanzadas, tipoDeFuente, type Lado, type TipoFuente } from '@/features/edicion-indicadores/utils/edicionIndicador';
import LadoArchivo from './LadoArchivo';
import LadoFtp from './LadoFtp';
import LadoPoblacion from './LadoPoblacion';

interface Props {
  lado: Lado;
  bloque: LadoReporte | undefined;
  carpeta: string;
  opciones: OpcionesEditor;
  catalogo: CatalogoReportesFtp | undefined;
  onCambiar: (receta: (bloque: LadoReporte) => void) => void;
  onReemplazar: (nuevo: LadoReporte) => void;
}

const FUENTES_ELEGIBLES: { tipo: TipoFuente; clave: string }[] = [
  { tipo: 'ftp', clave: 'ftp' }, { tipo: 'archivo', clave: 'extractor' }, { tipo: 'poblacion', clave: 'poblacionInfoSalud' }, { tipo: 'captura', clave: 'capturaWeb' },
];

/** Numerador o denominador: primero de dónde sale y luego lo propio de esa fuente. */
const TarjetaLado = ({ lado, bloque, carpeta, opciones, catalogo, onCambiar, onReemplazar }: Props) => {
  const actual = bloque ?? {};
  const tipo = tipoDeFuente(bloque);
  const datosFuente = (clave: string) => opciones.fuentes.find(f => f.clave === clave);
  const avanzadas = opcionesAvanzadas(actual);

  return (
    <section className="ei-lado" aria-label={lado}>
      <div className="ei-lado-cab"><h2>{lado === 'numerador' ? 'Numerador' : 'Denominador'}</h2></div>
      <div className="ei-lado-cuerpo">
        <div className="ei-paso"><b>1</b>¿De dónde sale el {lado}?</div>
        <div className="ei-fuentes">
          {FUENTES_ELEGIBLES.map(({ tipo: t, clave }) => {
            const f = datosFuente(clave);
            return (
              <button key={t} type="button" className={`ei-fuente${tipo === t ? ' ei-fuente--on' : ''}`} aria-pressed={tipo === t}
                onClick={() => tipo !== t && onReemplazar(ladoVacio(t, carpeta))}>
                {f?.nombre}<small>{t === 'archivo' ? (carpeta === 'iaas' ? 'Excel de IAAS' : 'Excel del Extractor') : f?.descripcion}</small>
              </button>
            );
          })}
        </div>

        {tipo === 'ftp' && <LadoFtp lado={lado} bloque={actual} catalogo={catalogo} modos={opciones.modosFtp} onCambiar={onCambiar} />}
        {tipo === 'archivo' && <LadoArchivo bloque={actual} opciones={opciones} onCambiar={onCambiar} />}
        {tipo === 'poblacion' && <LadoPoblacion bloque={actual} opciones={opciones} onCambiar={onCambiar} />}
        {tipo === 'captura' && <p className="ei-aviso ei-aviso--info">El dato se escribe a mano por unidad en la página de Generar. No hay nada más que configurar aquí.</p>}
        {tipo === 'censo' && <p className="ei-aviso ei-aviso--info">Sale del Censo de pacientes con DM (se sube en la página del Extractor). Grupos: {(actual.gruposEdad ?? []).join(', ')}.</p>}

        {avanzadas.length > 0 && (
          <p className="ei-aviso ei-aviso--aviso">Este lado también tiene: {avanzadas.join(', ')}. Se conservan tal cual al guardar; por ahora se editan en el JSON del mapeo.</p>
        )}
      </div>
    </section>
  );
};

export default TarjetaLado;
