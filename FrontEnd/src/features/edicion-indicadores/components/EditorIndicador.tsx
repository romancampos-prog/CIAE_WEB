// react
import { useState } from 'react';
// propios
import { mensajeDeError } from '@/api/cliente/mensajeDeError';
import type { EstadoEditorIndicadores } from '@/features/edicion-indicadores/hooks/useEditorIndicadores';
import { LADOS } from '@/features/edicion-indicadores/utils/edicionIndicador';
import HistorialIndicador from './HistorialIndicador';
import IconoFamilia from './inicio/IconoFamilia';
import ModalGuardarCambios from './ModalGuardarCambios';
import PestanaFicha from './PestanaFicha';
import PestanaFormula from './PestanaFormula';
import PestanaSemaforo from './PestanaSemaforo';
import ProbarConUnMes from './ProbarConUnMes';
import TarjetaLado from './TarjetaLado';

type Pestana = 'fuentes' | 'ficha' | 'formula' | 'semaforo';
const PESTANAS: [Pestana, string][] = [['fuentes', 'Numerador y denominador'], ['ficha', 'Ficha técnica'], ['formula', 'Fórmula'], ['semaforo', 'Semáforo']];

/** Un indicador abierto: pestañas, la vista del JSON que quedaría y la barra para guardar. */
const EditorIndicador = ({ editor }: { editor: EstadoEditorIndicadores }) => {
  const [pestana, setPestana] = useState<Pestana>(PESTANAS[0][0]);
  const [guardando, setGuardando] = useState(false);
  const [viendoHistorial, setViendoHistorial] = useState(false);
  const [probando, setProbando] = useState(false);
  const edicion = editor.edicion!;
  const opciones = editor.opciones.data;
  const { borrador } = edicion;
  const familia = edicion.clave.split(' ').slice(0, -1).join(' ');
  const datosFamilia = editor.lista.data?.familias[familia];
  const sinGenerar = edicion.carpeta === 'sin_generar';
  const hayCambios = edicion.esNuevo || editor.cambios.length > 0;

  if (!opciones) return <p className="ei-nota">Cargando opciones…</p>;

  return (
    <>
      <div className="ei-cabecera">
        <IconoFamilia clave={familia} familia={datosFamilia} />
        <div className="ei-cabecera-texto">
          <h1>{edicion.clave}{edicion.esNuevo && <span className="ei-pildora ei-pildora--aviso">nuevo</span>}</h1>
          <p className="ei-sub">{borrador.informacion?.titulo || 'Sin título todavía: llénalo en «Ficha técnica».'}</p>
        </div>
        <div className="ei-cabecera-acciones">
          <span className="ei-pildora ei-pildora--gris">Se genera en: {edicion.carpeta}</span>
          {!edicion.esNuevo && <button type="button" className="ei-boton ei-chico" onClick={() => setViendoHistorial(true)}>Historial</button>}
          <button type="button" className="ei-boton ei-chico" onClick={editor.cerrar}>← Otro indicador</button>
        </div>
      </div>

      <div className="ei-pestanas" role="tablist">
        {PESTANAS.map(([clave, texto]) => (
          <button key={clave} type="button" role="tab" aria-selected={pestana === clave} className={`ei-pestana${pestana === clave ? ' ei-pestana--on' : ''}`} onClick={() => setPestana(clave)}>{texto}</button>
        ))}
      </div>

      {pestana === 'fuentes' && (sinGenerar
        ? <p className="ei-aviso ei-aviso--info">Este indicador todavía no se genera (carpeta sin_generar): aquí solo se edita su ficha. Para que se genere hay que darle numerador y denominador y moverlo a su módulo.</p>
        : (
          <div className="ei-lados">
            {LADOS.map(lado => (
              <TarjetaLado key={lado} lado={lado} bloque={borrador.reporte?.[lado]} carpeta={edicion.carpeta} opciones={opciones} catalogo={editor.catalogoFtp.data}
                onCambiar={receta => editor.editar(b => { b.reporte = { ...(b.reporte ?? {}) }; const l = { ...(b.reporte[lado] ?? {}) }; receta(l); b.reporte[lado] = l; })}
                onReemplazar={nuevo => editor.editar(b => { b.reporte = { ...(b.reporte ?? {}), [lado]: nuevo }; })} />
            ))}
          </div>
        ))}
      {pestana === 'ficha' && <PestanaFicha indicador={borrador} periodicidades={opciones.periodicidades} onCambiar={editor.editar} />}
      {pestana === 'formula' && !sinGenerar && <PestanaFormula indicador={borrador} onCambiar={editor.editar} />}
      {pestana === 'semaforo' && <PestanaSemaforo indicador={borrador} onCambiar={editor.editar} />}
      {pestana === 'formula' && sinGenerar && <p className="ei-aviso ei-aviso--info">La fórmula se define cuando el indicador tenga numerador y denominador.</p>}

      <details className="ei-json">
        <summary>Así quedaría en el mapeo (JSON) <span className="ei-nota">se actualiza mientras editas</span></summary>
        <pre>{JSON.stringify({ [edicion.clave]: borrador }, null, 2)}</pre>
      </details>

      <div className="ei-barra-guardar">
        <span className={hayCambios ? 'ei-cambios' : 'ei-nota'}>
          {edicion.esNuevo ? 'Indicador nuevo sin guardar' : editor.cambios.length ? `${editor.cambios.length} cambio${editor.cambios.length > 1 ? 's' : ''} sin guardar` : 'Sin cambios'}
        </span>
        <span className="ei-espacio" />
        {edicion.carpeta === 'ftp' && <button type="button" className="ei-boton" onClick={() => setProbando(true)} title="Corre lo editado con un mes del FTP sin guardar">Probar con un mes</button>}
        <button type="button" className="ei-boton" disabled={!hayCambios} onClick={editor.descartar}>Descartar</button>
        <button type="button" className="ei-boton ei-boton--principal" disabled={!hayCambios} onClick={() => { editor.guardado.reset(); setGuardando(true); }}>
          {edicion.esNuevo ? 'Crear indicador' : 'Guardar cambios'}
        </button>
      </div>
      {editor.guardado.isSuccess && !guardando && <p className="ei-aviso ei-aviso--ok">{editor.guardado.data?.message}</p>}

      {guardando && (
        <ModalGuardarCambios clave={edicion.clave} esNuevo={edicion.esNuevo} carpeta={edicion.carpeta} cambios={editor.cambios}
          enviando={editor.guardado.isPending} error={editor.guardado.isError ? mensajeDeError(editor.guardado.error) : ''}
          onConfirmar={password => editor.guardado.mutate(password, { onSuccess: () => setGuardando(false) })}
          onCerrar={() => setGuardando(false)} />
      )}
      {probando && <ProbarConUnMes clave={edicion.clave} carpeta={edicion.carpeta} borrador={borrador} onCerrar={() => setProbando(false)} />}
      {viendoHistorial && <HistorialIndicador editor={editor} onCerrar={() => setViendoHistorial(false)} />}
    </>
  );
};

export default EditorIndicador;
