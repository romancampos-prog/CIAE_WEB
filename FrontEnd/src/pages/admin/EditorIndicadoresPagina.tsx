// react
import { useEffect } from 'react';
// propios
import TopBar from '@/components/TopBar';
import { AccesoEditor, EditorIndicador, InicioEditor, useEditorIndicadores } from '@/features/edicion-indicadores';
import './editorIndicadores.css';
import './inicioEditor.css';

/**
 * Editor del mapeo de indicadores (/CIAE/Admin/EditorIndicadores). Solo el admin ve la tarjeta
 * "Editar indicadores" en el hub de Indicadores, y al entrar confirma otra vez su contraseña.
 */
const EditorIndicadoresPagina = () => {
  const editor = useEditorIndicadores();

  useEffect(() => { document.title = 'Editor de indicadores | CIAE'; }, []);

  return (
    <div className="ei-raiz">
      <TopBar backTo="/CIAE/IndicadoresMedicos" />
      <main className="ei-main">
        {!editor.accesoConfirmado ? <AccesoEditor editor={editor} />
          : editor.edicion ? <EditorIndicador editor={editor} />
          : <InicioEditor editor={editor} />}
      </main>
    </div>
  );
};

export default EditorIndicadoresPagina;
