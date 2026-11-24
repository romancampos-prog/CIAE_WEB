// react
import { useState, type FormEvent } from 'react';
// propios
import { IconoCandado } from '@/components/icons';
import { mensajeDeError } from '@/api/cliente/mensajeDeError';
import type { EstadoEditorIndicadores } from '@/features/edicion-indicadores/hooks/useEditorIndicadores';

/** La entrada al editor: aunque ya haya sesión de admin, se confirma otra vez la contraseña. */
const AccesoEditor = ({ editor }: { editor: EstadoEditorIndicadores }) => {
  const [password, setPassword] = useState('');
  const enviar = (e: FormEvent) => { e.preventDefault(); if (password) editor.acceso.mutate(password); };

  return (
    <form className="ei-acceso" onSubmit={enviar}>
      <span className="ei-acceso-icono"><IconoCandado tamano={22} /></span>
      <h1>Editor de indicadores</h1>
      <p className="ei-sub">Aquí se cambia de dónde sale cada indicador. Confirma tu contraseña para entrar.</p>
      <label className="ei-campo"><span className="ei-lab">Contraseña</span>
        <input className="ei-inp" type="password" autoFocus autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} /></label>
      {editor.acceso.isError && <p className="ei-error">{mensajeDeError(editor.acceso.error, 'No se pudo confirmar.')}</p>}
      <button type="submit" className="ei-boton ei-boton--principal" disabled={!password || editor.acceso.isPending}>{editor.acceso.isPending ? 'Revisando…' : 'Entrar'}</button>
    </form>
  );
};

export default AccesoEditor;
