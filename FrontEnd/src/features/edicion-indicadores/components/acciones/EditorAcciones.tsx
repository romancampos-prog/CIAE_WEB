// react
import { useState } from 'react';
// propios
import ModalConfirmarPassword from '@/components/ui/modal/ModalConfirmarPassword';
import { IconoCerrar, IconoFlechaIzquierda, IconoModuloAcciones, IconoReloj } from '@/components/icons';
import { mensajeDeError } from '@/api/cliente/mensajeDeError';
import { useEditorAcciones } from '@/features/edicion-indicadores/hooks/useEditorAcciones';
import type { VersionHistorial } from '@/types/api/edicion/edicion';
import ClavesDeAccion from './ClavesDeAccion';
import ColumnasDeAccion from './ColumnasDeAccion';

const CAMBIOS_VISIBLES = 5;

/**
 * Apartado de Acciones (epidemiología) del editor. A propósito solo deja dos cosas: traer una clave
 * nueva o guardar una columna nueva del reporte; cualquiera se puede deshacer desde "Últimos cambios".
 */
const EditorAcciones = ({ onVolver }: { onVolver: () => void }) => {
  const acciones = useEditorAcciones();
  const [deshaciendo, setDeshaciendo] = useState<VersionHistorial | null>(null);
  const datos = acciones.datos.data;
  const cambios = acciones.historial.data ?? [];

  return (
    <div className="eip-raiz">
      <div className="eip-cabecera">
        <button type="button" className="ei-boton" onClick={onVolver}><IconoFlechaIzquierda tamano={16} /> Atrás</button>
        <span className="eia-icono"><IconoModuloAcciones tamano={30} /></span>
        <div>
          <h1>Acciones</h1>
          <p>Solo se puede traer una clave nueva o guardar una columna nueva del reporte.</p>
        </div>
        {(acciones.lista.data?.length ?? 0) > 1 && (
          <select className="ei-inp eip-filtro" value={acciones.extraccion} onChange={e => acciones.elegir(e.target.value)} aria-label="Extracción">
            {acciones.lista.data!.map(x => <option key={x} value={x}>{x}</option>)}
          </select>
        )}
      </div>

      {acciones.aviso && (
        <p className="ei-aviso ei-aviso--ok eia-aviso">{acciones.aviso}<button type="button" className="ei-x" onClick={acciones.quitarAviso} aria-label="Cerrar aviso"><IconoCerrar tamano={14} /></button></p>
      )}
      {(acciones.lista.isLoading || acciones.datos.isLoading) && <p className="ei-nota">Cargando…</p>}
      {acciones.datos.isError && <p className="ei-error">{mensajeDeError(acciones.datos.error, 'No pude leer el mapeo de Acciones.')}</p>}

      {datos?.reportes.map(reporte => (
        <div key={reporte.codigo} className="eia-reporte">
          {datos.reportes.length > 1 && <h2 className="eia-reporte-titulo">Reporte {reporte.codigo}</h2>}
          <div className="eia-rejilla">
            <ClavesDeAccion acciones={acciones} reporte={reporte} catalogo={datos.catalogoClaves} />
            <ColumnasDeAccion acciones={acciones} reporte={reporte} iconos={datos.iconos} />
          </div>
        </div>
      ))}

      {cambios.length > 0 && (
        <section className="eia-tarjeta" aria-labelledby="eia-cambios">
          <header><h2 id="eia-cambios"><IconoReloj tamano={15} /> Últimos cambios</h2></header>
          <div className="eia-historial">
            {cambios.slice(0, CAMBIOS_VISIBLES).map(v => (
              <div key={v.version}>
                <span className="eia-historial-fecha">{v.fecha} · {v.usuario}</span>
                <span className="eia-historial-que">{v.resumen.join(' · ')}</span>
                <button type="button" className="ei-boton ei-chico" onClick={() => setDeshaciendo(v)}>Deshacer</button>
              </div>
            ))}
          </div>
        </section>
      )}

      <ModalConfirmarPassword
        isOpen={!!deshaciendo}
        titulo="Deshacer este cambio"
        subtitulo={`${acciones.extraccion} vuelve a como estaba antes del ${deshaciendo?.fecha}. El regreso también queda en el historial.`}
        enviando={acciones.deshacer.isPending}
        error={acciones.deshacer.isError ? mensajeDeError(acciones.deshacer.error) : ''}
        color="#0b5445"
        confirmLabel="Deshacer"
        onClose={() => { setDeshaciendo(null); acciones.deshacer.reset(); }}
        onConfirm={password => deshaciendo && acciones.deshacer.mutate({ version: deshaciendo.version, password }, { onSuccess: () => setDeshaciendo(null) })}
      />
    </div>
  );
};

export default EditorAcciones;
