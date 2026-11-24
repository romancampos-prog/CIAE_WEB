// react
import { useState, type FormEvent } from 'react';
// propios
import { IconoCerrar } from '@/components/icons';

interface Props {
  clave: string;
  esNuevo: boolean;
  carpeta: string;
  cambios: string[];
  enviando: boolean;
  error: string;
  onConfirmar: (password: string) => void;
  onCerrar: () => void;
}

/** Antes de guardar: qué cambió, el aviso de que lo generado no se recalcula y la contraseña del admin. */
const ModalGuardarCambios = ({ clave, esNuevo, carpeta, cambios, enviando, error, onConfirmar, onCerrar }: Props) => {
  const [password, setPassword] = useState('');
  const enviar = (e: FormEvent) => { e.preventDefault(); if (password) onConfirmar(password); };

  return (
    <div className="ei-capa" onClick={e => e.target === e.currentTarget && !enviando && onCerrar()}>
      <form className="ei-modal" role="dialog" aria-modal="true" aria-labelledby="ei-guardar-t" onSubmit={enviar}>
        <div className="ei-modal-cab">
          <h2 id="ei-guardar-t">{esNuevo ? `Crear ${clave} en ${carpeta}/` : `Guardar cambios en ${clave}`}</h2>
          <button type="button" className="ei-x" onClick={onCerrar} aria-label="Cerrar" disabled={enviando}><IconoCerrar tamano={16} /></button>
        </div>
        <div className="ei-modal-cuerpo">
          {!esNuevo && (
            <>
              <span className="ei-lab">Qué cambió ({cambios.length})</span>
              <ul className="ei-lista-cambios">{cambios.slice(0, 40).map((c, i) => <li key={i}>{c}</li>)}</ul>
              {cambios.length > 40 && <p className="ei-nota">y {cambios.length - 40} más</p>}
            </>
          )}
          <p className="ei-aviso ei-aviso--aviso">Aplica a lo que generes desde ahora. Los meses ya guardados se quedan como están; si quieres que cambien, vuelve a generarlos.</p>
          <label className="ei-campo"><span className="ei-lab">Tu contraseña</span>
            <input className="ei-inp" type="password" autoFocus autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} /></label>
          {error && <p className="ei-error">{error}</p>}
        </div>
        <div className="ei-modal-pie">
          <button type="button" className="ei-boton" onClick={onCerrar} disabled={enviando}>Cancelar</button>
          <button type="submit" className="ei-boton ei-boton--principal" disabled={!password || enviando}>{enviando ? 'Guardando…' : esNuevo ? 'Crear indicador' : 'Confirmar y guardar'}</button>
        </div>
      </form>
    </div>
  );
};

export default ModalGuardarCambios;
