// react
import type { ChangeEvent, FormEvent, KeyboardEvent } from 'react';
// propios
import type { CredencialesLogin } from '@/types/api/auth';
import { IconoCandado, IconoFlechaDerecha, IconoInfo, IconoOjo, IconoOjoTachado, IconoUsuario } from '@/components/icons';

const IconEye = ({ open }: { open: boolean }) => open ? (
  <IconoOjoTachado tamano={17} />
) : (
  <IconoOjo tamano={17} />
);

interface Props {
  credenciales: CredencialesLogin;
  cambiarCampo: (e: ChangeEvent<HTMLInputElement>) => void;
  enviar: (e: FormEvent<HTMLFormElement>) => void;
  verContrasena: boolean;
  alternarVerContrasena: () => void;
  revisarMayusculas: (e: KeyboardEvent<HTMLInputElement>) => void;
  mayusculas: boolean;
  faltan: { usuario: boolean; contrasena: boolean };
  entrando: boolean;
  error: string;
}

/** Formulario de usuario/contraseña (los estilos cl-* están en pages/login/login.css). */
const FormularioLogin = ({ credenciales, cambiarCampo, enviar, verContrasena, alternarVerContrasena, revisarMayusculas, mayusculas, faltan, entrando, error }: Props) => (
  <div className="cl-form-wrap">

    <div className="cl-form-header">
      <p className="cl-form-eyebrow">Acceso al sistema</p>
      <h2 className="cl-form-title">Iniciar sesión</h2>
      <span className="cl-form-linea" aria-hidden="true" />
      <p className="cl-form-hint">Ingrese sus credenciales para continuar</p>
    </div>

    <form onSubmit={enviar} className="cl-form" noValidate>

      <div className="cl-field">
        <label className="cl-label" htmlFor="cl-usuario">Usuario</label>
        <div className="cl-input-wrap">
          <span className="cl-icon cl-icon-left"><IconoUsuario /></span>
          <input
            id="cl-usuario"
            type="text"
            name="usuario"
            className="cl-input"
            placeholder="Usuario institucional"
            value={credenciales.usuario}
            onChange={cambiarCampo}
            required
            autoComplete="username"
            aria-invalid={faltan.usuario}
            aria-describedby={faltan.usuario ? 'cl-falta-usuario' : undefined}
          />
        </div>
        {faltan.usuario && <p id="cl-falta-usuario" className="cl-falta" role="alert">Escriba su usuario</p>}
      </div>

      <div className="cl-field">
        <label className="cl-label" htmlFor="cl-contrasena">Contraseña</label>
        <div className="cl-input-wrap">
          <span className="cl-icon cl-icon-left"><IconoCandado tamano={17} /></span>
          <input
            id="cl-contrasena"
            type={verContrasena ? 'text' : 'password'}
            name="contrasena"
            className="cl-input"
            placeholder="Contraseña"
            value={credenciales.contrasena}
            onChange={cambiarCampo}
            required
            autoComplete="current-password"
            onKeyDown={revisarMayusculas}
            onKeyUp={revisarMayusculas}
            aria-invalid={faltan.contrasena}
            aria-describedby={faltan.contrasena ? 'cl-falta-contrasena' : undefined}
          />
          <button
            type="button"
            className="cl-eye-btn"
            aria-label={verContrasena ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            onClick={alternarVerContrasena}
            tabIndex={-1}
          >
            <IconEye open={verContrasena} />
          </button>
        </div>
        {faltan.contrasena && <p id="cl-falta-contrasena" className="cl-falta" role="alert">Escriba su contraseña</p>}
        {mayusculas && <p className="cl-mayusculas" role="status"><IconoInfo />Bloq Mayús está activado</p>}
      </div>

      {error && (
        <div className="cl-error" role="alert">
          <IconoInfo />
          {error}
        </div>
      )}

      <button type="submit" className="cl-btn" disabled={entrando}>
        <span className="cl-btn-shimmer" />
        <span className="cl-btn-label">
          {entrando
            ? <><span className="cl-spinner" /><span>Verificando…</span></>
            : <><span>Ingresar al sistema</span><span className="cl-arrow" aria-hidden="true"><IconoFlechaDerecha tamano={16} /></span></>
          }
        </span>
      </button>

    </form>

  </div>
);

export default FormularioLogin;
