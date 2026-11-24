// react
import { useState } from 'react';
// propios
import type { EstadoEditorIndicadores } from '@/features/edicion-indicadores/hooks/useEditorIndicadores';
import { guardarReciente, leerRecientes } from '@/features/edicion-indicadores/utils/inicioEditor';
import type { AccionInicio } from '@/features/edicion-indicadores/utils/inicioEditor';
import EditorAcciones from './acciones/EditorAcciones';
import PasoFamilia from './inicio/PasoFamilia';
import PasoIndicador from './inicio/PasoIndicador';
import PasoNuevoIndicador from './inicio/PasoNuevoIndicador';
import PasoQueHacer from './inicio/PasoQueHacer';
import PasosInicio from './inicio/PasosInicio';

/**
 * Inicio del editor, paso a paso: 1) cambiar o agregar, 2) familia, 3) el indicador (o la clave del nuevo).
 * Quien ya sabe la clave la escribe en el paso 1 y se salta los pasos. Desde el paso 1 también se va a Acciones.
 */
const InicioEditor = ({ editor }: { editor: EstadoEditorIndicadores }) => {
  const [paso, setPaso] = useState(1);
  const [accion, setAccion] = useState<AccionInicio | null>(null);
  const [familia, setFamilia] = useState('');
  const [copiaInicial, setCopiaInicial] = useState('');
  const [recientes, setRecientes] = useState(leerRecientes);
  const [enAcciones, setEnAcciones] = useState(false);
  const datos = editor.lista.data;
  const indicadores = datos?.indicadores ?? [];
  const familias = datos?.familias ?? {};

  const abrir = (clave: string) => { setRecientes(guardarReciente(clave)); editor.abrir(clave); };
  const copiar = (clave: string) => { setCopiaInicial(clave); setAccion('nuevo'); };
  const irAPaso = (n: number) => { setPaso(n); if (n < 3) setCopiaInicial(''); };

  if (enAcciones) return <EditorAcciones onVolver={() => setEnAcciones(false)} />;
  if (editor.lista.isLoading) return <p className="ei-nota">Cargando indicadores…</p>;

  return (
    <div className="eip-raiz">
      <PasosInicio paso={paso} accion={accion} nombreFamilia={familias[familia]?.nombre ?? familia} irAPaso={irAPaso} />
      {editor.errorAbrir && <p className="ei-error">{editor.errorAbrir}</p>}

      {paso === 1 && (
        <PasoQueHacer indicadores={indicadores} recientes={recientes} ocupado={editor.abriendo}
          elegir={a => { setAccion(a); setPaso(2); }} abrir={abrir} irAAcciones={() => setEnAcciones(true)} />
      )}
      {paso === 2 && accion && (
        <PasoFamilia accion={accion} familias={familias} indicadores={indicadores}
          elegir={f => { setFamilia(f); setPaso(3); }} atras={() => irAPaso(1)} />
      )}
      {paso === 3 && accion === 'editar' && (
        <PasoIndicador claveFamilia={familia} familia={familias[familia]} indicadores={indicadores.filter(i => i.familia === familia)}
          ocupado={editor.abriendo} abrir={abrir} copiar={copiar} atras={() => irAPaso(2)} />
      )}
      {paso === 3 && accion === 'nuevo' && (
        <PasoNuevoIndicador key={`${familia}-${copiaInicial}`} claveFamilia={familia} familia={familias[familia]} todos={indicadores}
          carpetas={editor.opciones.data?.carpetas ?? []} copiaInicial={copiaInicial} ocupado={editor.abriendo}
          crear={editor.empezarNuevo} atras={() => irAPaso(2)} />
      )}
    </div>
  );
};

export default InicioEditor;
