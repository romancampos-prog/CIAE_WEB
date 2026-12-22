// react
import { useState } from 'react';
// propios
import { IconoPalomita } from '@/components/icons';
import ExcelGlobalIaas from './ExcelGlobalIaas';
import type { EstadoGenerarIaas } from '@/features/generar-iaas/hooks/useGenerarIaas';

/**
 * El Excel global de IAAS 01, arriba de las unidades: es uno solo para todas, así que va aparte y
 * no como una columna más.
 */
const TarjetaGlobalIaas = ({ iaas }: { iaas: EstadoGenerarIaas }) => {
  const [encima, setEncima] = useState(false);
  const { unidades, infoIaas01, excelGlobal, excelGlobalGuardado } = iaas;
  const puedeSubir = iaas.puedeGenIAAS && !excelGlobalGuardado;

  return (
    <div
      className={`ia-global-card${encima ? ' ia-global-card--over' : ''}`}
      onDragOver={e => { e.preventDefault(); setEncima(true); }}
      onDragLeave={() => setEncima(false)}
      onDrop={e => { e.preventDefault(); setEncima(false); if (puedeSubir) iaas.elegirExcelGlobal(e.dataTransfer.files[0]); }}
    >
      <div className="ia-global-card-titulo">
        <span className="ia-th-ind">IAAS 01</span>
        <small>{infoIaas01?.columnaDenominador}</small>
      </div>
      {excelGlobalGuardado && <span className="ia-guardado"><IconoPalomita tamano={12} strokeWidth="3" /> Guardado para las {unidades.length} unidades</span>}
      {puedeSubir && (
        <ExcelGlobalIaas
          archivo={excelGlobal}
          nota={`Un solo archivo para las ${unidades.length} unidades`}
          onElegir={iaas.elegirExcelGlobal}
        />
      )}
    </div>
  );
};

export default TarjetaGlobalIaas;
