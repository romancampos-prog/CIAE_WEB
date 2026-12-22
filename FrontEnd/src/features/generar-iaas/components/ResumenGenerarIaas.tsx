// propios
import { IconoFlechaDerecha, IconoReloj } from '@/components/icons';
import type { EstadoGenerarIaas } from '@/features/generar-iaas/hooks/useGenerarIaas';

/** Barra de acción fija abajo: qué se va a guardar, corregir lo guardado y guardar. */
const ResumenGenerarIaas = ({ iaas }: { iaas: EstadoGenerarIaas }) => {
  const { capturadas, hayCaptura, excelGlobal } = iaas;
  if (!iaas.puedeGenIAAS) return null;
  const partes = [
    capturadas > 0 ? `${capturadas} unidad${capturadas > 1 ? 'es' : ''}` : '',
    excelGlobal ? 'Excel global de IAAS 01' : '',
  ].filter(Boolean);

  return (
    <div className="ia-barra">
      <div className="ia-barra-texto">
        <strong>{hayCaptura ? `Por guardar: ${partes.join(' y ')}` : 'Sube un Excel o escribe un denominador'}</strong>
        <small>Lo que ya está guardado no se modifica.</small>
      </div>
      {iaas.sesion && (
        <button className="ia-btn-sec" onClick={iaas.abrirModalTardia}>
          <IconoReloj tamano={14} /> Corregir lo guardado
        </button>
      )}
      <button className="ia-btn-gen" onClick={iaas.generar} disabled={!hayCaptura || iaas.generando}>
        Guardar lo capturado <IconoFlechaDerecha tamano={14} />
      </button>
    </div>
  );
};

export default ResumenGenerarIaas;
