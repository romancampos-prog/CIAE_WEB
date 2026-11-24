// react
import { useState } from 'react';
// propios
import ModalConfirmarPassword from '@/components/ui/modal/ModalConfirmarPassword';
import { IconoBuscar, IconoMas } from '@/components/icons';
import { mensajeDeError } from '@/api/cliente/mensajeDeError';
import type { EstadoEditorAcciones } from '@/features/edicion-indicadores/hooks/useEditorAcciones';
import type { ClaveDelCatalogo, ReporteDeAccion } from '@/types/api/edicion/acciones';

interface PropsClavesDeAccion {
  acciones: EstadoEditorAcciones;
  reporte: ReporteDeAccion;
  catalogo: ClaveDelCatalogo[];
}

// Colores que todavía no usa ninguna clave se proponen primero
const PALETA = ['#0e7490', '#7c3aed', '#2563eb', '#db2777', '#65a30d', '#ea580c', '#b45309', '#0f766e', '#9333ea', '#be123c', '#4d7c0f', '#1d4ed8'];
const MAX_SUGERENCIAS = 8;

/** Las claves que se traen del reporte (con su color y qué significan) y traer una nueva. */
const ClavesDeAccion = ({ acciones, reporte, catalogo }: PropsClavesDeAccion) => {
  const [abierto, setAbierto] = useState(false);
  const [buscar, setBuscar] = useState('');
  const [clave, setClave] = useState('');
  const [color, setColor] = useState('');
  const [confirmando, setConfirmando] = useState(false);
  const yaSeTraen = new Set(reporte.claves.map(c => c.clave));
  const colorLibre = PALETA.find(p => !reporte.claves.some(c => c.color.toLowerCase() === p)) ?? PALETA[0];
  const colorElegido = color || colorLibre;

  const q = buscar.trim().toLowerCase();
  const sugerencias = q ? catalogo.filter(c => !yaSeTraen.has(c.clave) && `${c.clave} ${c.descripcion} ${c.grupo}`.toLowerCase().includes(q)).slice(0, MAX_SUGERENCIAS) : [];
  const claveLimpia = clave.trim().toUpperCase().replace(/\s+/g, '');
  const delCatalogo = catalogo.find(c => c.clave === claveLimpia);
  const repetida = yaSeTraen.has(claveLimpia);

  const cerrar = () => { setAbierto(false); setBuscar(''); setClave(''); setColor(''); };

  return (
    <section className="eia-tarjeta" aria-labelledby={`eia-claves-${reporte.codigo}`}>
      <header>
        <div>
          <h2 id={`eia-claves-${reporte.codigo}`}>Claves que se traen</h2>
          <p className="ei-nota">Solo las filas con estas claves en la columna {reporte.columnaClaves.letra} «{reporte.columnaClaves.nombre}».</p>
        </div>
        <span className="ei-pildora ei-pildora--gris">{reporte.claves.length}</span>
      </header>

      <ul className="eia-claves">
        {reporte.claves.map(c => (
          <li key={c.clave}>
            <span className="eia-color" style={{ background: c.color || 'var(--borde-fuerte)' }} />
            <b>{c.clave}</b>
            <span className="eia-descripcion" title={c.descripcion}>{c.descripcion || (c.enCatalogo ? '' : 'No está en el catálogo de claves UP')}</span>
          </li>
        ))}
      </ul>

      {!abierto ? (
        <button type="button" className="ei-agregar" onClick={() => setAbierto(true)}><IconoMas tamano={15} /> Traer una clave nueva</button>
      ) : (
        <div className="eia-formulario">
          <label className="ei-campo">
            <span className="ei-lab">Busca en el catálogo de claves UP</span>
            <span className="eia-buscar"><IconoBuscar tamano={14} /><input className="ei-inp" value={buscar} onChange={e => setBuscar(e.target.value)} placeholder="«UP415», «tamiz», «vacuna»…" autoFocus /></span>
          </label>
          {sugerencias.length > 0 && (
            <div className="eia-sugerencias">
              {sugerencias.map(s => (
                <button key={s.clave} type="button" aria-pressed={claveLimpia === s.clave} onClick={() => { setClave(s.clave); setBuscar(''); }}>
                  <b>{s.clave}</b><span>{s.descripcion}</span><small>{s.grupo}</small>
                </button>
              ))}
            </div>
          )}
          {q && !sugerencias.length && <p className="ei-nota">No está en el catálogo. Puedes escribirla abajo tal cual viene en el reporte.</p>}

          <div className="eia-dos">
            <label className="ei-campo"><span className="ei-lab">Clave</span>
              <input className="ei-inp ei-letra" value={clave} onChange={e => setClave(e.target.value)} placeholder="UP415" /></label>
            <label className="ei-campo"><span className="ei-lab">Color en Acciones</span>
              <span className="eia-color-elegir"><input type="color" value={colorElegido} onChange={e => setColor(e.target.value)} aria-label="Color de la clave" /><span className="ei-mono">{colorElegido}</span></span></label>
          </div>
          {claveLimpia && (
            repetida ? <p className="ei-error">{claveLimpia} ya se trae.</p>
              : <p className={`ei-aviso ${delCatalogo ? 'ei-aviso--info' : 'ei-aviso--aviso'}`}>{delCatalogo ? `${claveLimpia}: ${delCatalogo.descripcion}` : `${claveLimpia} no está en el catálogo: en Acciones se verá sin descripción.`}</p>
          )}
          <p className="ei-nota">Se trae desde la próxima extracción; los meses ya extraídos no cambian.</p>
          <div className="eia-acciones">
            <button type="button" className="ei-boton" onClick={cerrar}>Cancelar</button>
            <button type="button" className="ei-boton ei-boton--principal" disabled={!claveLimpia || repetida} onClick={() => setConfirmando(true)}>Traer {claveLimpia || 'clave'}</button>
          </div>
        </div>
      )}

      <ModalConfirmarPassword
        isOpen={confirmando}
        titulo={`Traer ${claveLimpia} en ${reporte.codigo}`}
        subtitulo="Escribe tu contraseña de admin para guardar el cambio en el mapeo de Acciones."
        enviando={acciones.agregarClave.isPending}
        error={acciones.agregarClave.isError ? mensajeDeError(acciones.agregarClave.error) : ''}
        color="#0b5445"
        confirmLabel="Guardar"
        onClose={() => { setConfirmando(false); acciones.agregarClave.reset(); }}
        onConfirm={password => acciones.agregarClave.mutate(
          { reporte: reporte.codigo, clave: claveLimpia, color: colorElegido, password },
          { onSuccess: () => { setConfirmando(false); cerrar(); } },
        )}
      />
    </section>
  );
};

export default ClavesDeAccion;
