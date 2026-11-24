// react
import { useState } from 'react';
// propios
import { IconoCopiar, IconoFlechaDerecha, IconoFlechaIzquierda, IconoHojaEnBlanco } from '@/components/icons';
import { carpetaSugerida, claveSugerida, NOMBRE_CARPETA } from '@/features/edicion-indicadores/utils/inicioEditor';
import type { FamiliaEdicion, IndicadorEnLista } from '@/types/api/edicion/edicion';
import IconoFamilia from './IconoFamilia';

interface PropsPasoNuevoIndicador {
  claveFamilia: string;
  familia: FamiliaEdicion | undefined;
  todos: IndicadorEnLista[];
  carpetas: string[];
  /** Si se llegó con "Copiar" desde una tarjeta, ya viene elegido. */
  copiaInicial: string;
  ocupado: boolean;
  crear: (clave: string, carpeta: string, claveBase: string) => void;
  atras: () => void;
}

/** Paso 3 (agregar): clave, dónde se genera y si empieza en blanco o copiando otro de la familia. */
const PasoNuevoIndicador = ({ claveFamilia, familia, todos, carpetas, copiaInicial, ocupado, crear, atras }: PropsPasoNuevoIndicador) => {
  const deLaFamilia = todos.filter(i => i.familia === claveFamilia);
  const [clave, setClave] = useState(() => claveSugerida(claveFamilia, todos));
  const [base, setBase] = useState(copiaInicial);
  const [carpeta, setCarpeta] = useState(() => todos.find(i => i.clave === copiaInicial)?.carpeta ?? carpetaSugerida(claveFamilia, todos, carpetas));
  const claveLimpia = clave.trim().replace(/\s+/g, ' ');
  const ocupada = todos.some(i => i.clave.toLowerCase() === claveLimpia.toLowerCase());

  const elegirBase = (nueva: string) => {
    setBase(nueva);
    const carpetaDeLaBase = todos.find(i => i.clave === nueva)?.carpeta;
    if (carpetaDeLaBase) setCarpeta(carpetaDeLaBase);
  };

  return (
    <>
      <div className="eip-cabecera">
        <button type="button" className="ei-boton" onClick={atras}><IconoFlechaIzquierda tamano={16} /> Atrás</button>
        <IconoFamilia clave={claveFamilia} familia={familia} chico />
        <div>
          <h1>Nuevo indicador en {familia?.nombre ?? claveFamilia}</h1>
          <p>Ponle clave, dime dónde se genera y cómo empezar.</p>
        </div>
      </div>

      <div className="eip-nuevo">
        <section className="eip-bloque">
          <label className="ei-campo"><span className="ei-lab">Clave</span>
            <input className="ei-inp" value={clave} onChange={e => setClave(e.target.value)} /></label>
          {ocupada && <p className="ei-error">{claveLimpia} ya existe.</p>}
          <div className="ei-campo">
            <span className="ei-lab">Se genera en</span>
            <div className="eip-chips">
              {carpetas.map(c => <button key={c} type="button" className="eip-chip" aria-pressed={carpeta === c} onClick={() => setCarpeta(c)}>{NOMBRE_CARPETA[c] ?? c}</button>)}
            </div>
          </div>
        </section>

        <section className="eip-bloque">
          <span className="ei-lab">Empezar desde</span>
          <div className="eip-opciones eip-opciones--chicas">
            <button type="button" className="eip-opcion" aria-pressed={base === ''} onClick={() => elegirBase('')}>
              <span className="eip-opcion-icono"><IconoHojaEnBlanco tamano={24} /></span>
              <span className="eip-opcion-texto"><b>En blanco</b><span>Llenas todo desde cero.</span></span>
            </button>
            {deLaFamilia.length > 0 && (
              <button type="button" className="eip-opcion" aria-pressed={base !== ''} onClick={() => elegirBase(base || deLaFamilia[0].clave)}>
                <span className="eip-opcion-icono eip-opcion-icono--info"><IconoCopiar tamano={24} /></span>
                <span className="eip-opcion-texto"><b>Copiar uno parecido</b><span>Y cambias solo lo que sea distinto.</span></span>
              </button>
            )}
          </div>
          {base !== '' && (
            <div className="eip-chips">
              {deLaFamilia.map(i => <button key={i.clave} type="button" className="eip-chip" aria-pressed={base === i.clave} onClick={() => elegirBase(i.clave)}>{i.clave}</button>)}
            </div>
          )}
        </section>
      </div>

      <button type="button" className="ei-boton ei-boton--principal ei-alinear-inicio" disabled={!claveLimpia || ocupada || ocupado} onClick={() => crear(claveLimpia, carpeta, base)}>
        Crear {claveLimpia || 'indicador'}{base ? ` copiando ${base}` : ''} <IconoFlechaDerecha tamano={16} />
      </button>
    </>
  );
};

export default PasoNuevoIndicador;
