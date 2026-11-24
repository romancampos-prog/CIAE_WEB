// react
import { useState } from 'react';
// propios
import { IconoCerrar } from '@/components/icons';
import type { CatalogoReportesFtp } from '@/types/api/edicion/edicion';

interface Props {
  catalogo: CatalogoReportesFtp | undefined;
  lado: string;
  onElegir: (codigo: string) => void;
  onCerrar: () => void;
}

/** Los reportes del FTP agrupados por su carpeta, con buscador y cuántos indicadores usan cada uno. */
const ModalReportesFtp = ({ catalogo, lado, onElegir, onCerrar }: Props) => {
  const [buscar, setBuscar] = useState('');
  const [abiertas, setAbiertas] = useState<Record<string, boolean>>({});
  const q = buscar.trim().toLowerCase();

  return (
    <div className="ei-capa" onClick={e => e.target === e.currentTarget && onCerrar()}>
      <div className="ei-modal" role="dialog" aria-modal="true" aria-labelledby="ei-rep-t">
        <div className="ei-modal-cab">
          <h2 id="ei-rep-t">Elegir el reporte del FTP · {lado}</h2>
          <button type="button" className="ei-x" onClick={onCerrar} aria-label="Cerrar"><IconoCerrar tamano={16} /></button>
        </div>
        <div className="ei-modal-cuerpo">
          <input className="ei-inp" autoFocus placeholder="Código o nombre: CP02, vacunación…" value={buscar} onChange={e => setBuscar(e.target.value)} aria-label="Buscar reporte" />
          {!catalogo && <p className="ei-nota">Cargando el catálogo…</p>}
          {catalogo?.carpetas.map(({ carpeta, reportes }) => {
            const visibles = reportes.filter(r => !q || r.codigo.toLowerCase().includes(q) || r.nombre.toLowerCase().includes(q));
            if (!visibles.length) return null;
            const abierta = !!q || abiertas[carpeta];
            return (
              <div key={carpeta} className="ei-carpeta">
                <button type="button" className="ei-carpeta-cab" aria-expanded={abierta} onClick={() => setAbiertas(a => ({ ...a, [carpeta]: !a[carpeta] }))}>
                  <span>{abierta ? '▾' : '▸'} {carpeta}</span><span className="ei-nota">{visibles.length}</span>
                </button>
                {abierta && visibles.map(r => (
                  <button key={r.codigo} type="button" className="ei-reporte-op" onClick={() => onElegir(r.codigo)}>
                    <code>{r.codigo}</code>
                    <span>{r.nombre || '(sin nombre en el catálogo)'}</span>
                    <span className="ei-nota">{r.usadoEn.length ? `usado en ${r.usadoEn.length}` : ''}{r.conEncabezados ? ' · con encabezados' : ''}</span>
                  </button>
                ))}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default ModalReportesFtp;
