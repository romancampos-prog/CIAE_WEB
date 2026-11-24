// react
import { useState } from 'react';
// propios
import ModalConfirmarPassword from '@/components/ui/modal/ModalConfirmarPassword';
import { IconoCerrar } from '@/components/icons';
import { mensajeDeError } from '@/api/cliente/mensajeDeError';
import type { EstadoEditorIndicadores } from '@/features/edicion-indicadores/hooks/useEditorIndicadores';
import type { VersionHistorial } from '@/types/api/edicion/edicion';

interface Props {
  editor: EstadoEditorIndicadores;
  onCerrar: () => void;
}

/** Quién cambió el indicador, cuándo y qué; cada cambio se puede deshacer (pide contraseña). */
const HistorialIndicador = ({ editor, onCerrar }: Props) => {
  const [deshaciendo, setDeshaciendo] = useState<VersionHistorial | null>(null);
  const versiones = editor.historial.data ?? [];

  return (
    <div className="ei-capa" onClick={e => e.target === e.currentTarget && onCerrar()}>
      <div className="ei-modal ei-modal--ancho" role="dialog" aria-modal="true" aria-labelledby="ei-hist-t">
        <div className="ei-modal-cab">
          <h2 id="ei-hist-t">Historial de {editor.edicion?.clave}</h2>
          <button type="button" className="ei-x" onClick={onCerrar} aria-label="Cerrar"><IconoCerrar tamano={16} /></button>
        </div>
        <div className="ei-modal-cuerpo">
          {editor.historial.isLoading && <p className="ei-nota">Cargando…</p>}
          {!editor.historial.isLoading && !versiones.length && <p className="ei-nota">Todavía no se ha cambiado desde el editor.</p>}
          {versiones.map(v => (
            <div key={v.version} className="ei-version">
              <div className="ei-fila-entre">
                <span><b>{v.fecha}</b> · {v.usuario}</span>
                <button type="button" className="ei-boton ei-chico" onClick={() => setDeshaciendo(v)}>Deshacer este cambio</button>
              </div>
              <ul className="ei-lista-cambios">{v.resumen.slice(0, 8).map((r, i) => <li key={i}>{r}</li>)}</ul>
              {v.resumen.length > 8 && <p className="ei-nota">y {v.resumen.length - 8} más</p>}
            </div>
          ))}
        </div>
      </div>
      <ModalConfirmarPassword
        isOpen={!!deshaciendo}
        titulo="Deshacer este cambio"
        subtitulo={`${editor.edicion?.clave} vuelve a como estaba antes del ${deshaciendo?.fecha}. El regreso también queda en el historial.`}
        enviando={editor.deshacer.isPending}
        error={editor.deshacer.isError ? mensajeDeError(editor.deshacer.error) : ''}
        color="#0b5445"
        confirmLabel="Deshacer"
        onClose={() => { setDeshaciendo(null); editor.deshacer.reset(); }}
        onConfirm={password => deshaciendo && editor.deshacer.mutate({ version: deshaciendo.version, password }, { onSuccess: () => { setDeshaciendo(null); onCerrar(); } })}
      />
    </div>
  );
};

export default HistorialIndicador;
