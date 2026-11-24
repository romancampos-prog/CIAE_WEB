// react
import { useState } from 'react';
// propios
import type { CatalogoReportesFtp, LadoReporte, OpcionConNombre } from '@/types/api/edicion/edicion';
import { reportesFtp } from '@/features/edicion-indicadores/utils/edicionIndicador';
import ModalReportesFtp from './ModalReportesFtp';
import TarjetaReporteFtp from './TarjetaReporteFtp';

interface Props {
  lado: string;
  bloque: LadoReporte;
  catalogo: CatalogoReportesFtp | undefined;
  modos: OpcionConNombre[];
  onCambiar: (receta: (bloque: LadoReporte) => void) => void;
}

/** El lado sale de uno o varios reportes del FTP (si son varios, se suman). */
const LadoFtp = ({ lado, bloque, catalogo, modos, onCambiar }: Props) => {
  const [eligiendo, setEligiendo] = useState(false);
  const reportes = Object.entries(reportesFtp(bloque));
  const datosDe = (codigo: string) => {
    const base = codigo.split('_')[0].toUpperCase();
    for (const c of catalogo?.carpetas ?? []) {
      const r = c.reportes.find(x => x.codigo === base);
      if (r) return { nombre: r.nombre, carpeta: c.carpeta };
    }
    return { nombre: '', carpeta: '' };
  };

  const elegir = (codigo: string) => {
    onCambiar(b => {
      const actuales = reportesFtp(b);
      if (!actuales[codigo]) b.archivo = { ...actuales, [codigo]: { hoja: '', modoExtraccion: 'INTERSECCION_COLUMNA', columna: '', buscar: 'TOTAL DE LA UNIDAD', columna_dato: [''] } };
    });
    setEligiendo(false);
  };

  return (
    <>
      <div className="ei-paso"><b>2</b>{reportes.length > 1 ? 'Reportes que se suman' : 'Reporte del FTP'}</div>
      {reportes.length > 1 && <p className="ei-ayuda">El {lado} es la suma de lo que sale de estos {reportes.length} reportes.</p>}
      {reportes.map(([codigo, detalle]) => {
        const { nombre, carpeta } = datosDe(codigo);
        return (
          <TarjetaReporteFtp key={codigo} codigo={codigo} detalle={detalle} nombreReporte={nombre} carpetaFtp={carpeta} modos={modos}
            onCambiar={receta => onCambiar(b => { const r = reportesFtp(b); receta(r[codigo]); b.archivo = { ...r }; })}
            onQuitar={() => onCambiar(b => { const r = { ...reportesFtp(b) }; delete r[codigo]; b.archivo = r; })} />
        );
      })}
      <button type="button" className="ei-agregar" onClick={() => setEligiendo(true)}>＋ {reportes.length ? 'Sumar otro reporte del FTP' : 'Elegir el reporte del FTP'}</button>
      {eligiendo && <ModalReportesFtp catalogo={catalogo} lado={lado} onElegir={elegir} onCerrar={() => setEligiendo(false)} />}
    </>
  );
};

export default LadoFtp;
