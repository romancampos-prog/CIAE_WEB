// propios
import ArchivoUnidadIaas from './ArchivoUnidadIaas';
import CasillaDenominadorIaas from './CasillaDenominadorIaas';
import PuntosAvanceIaas from './PuntosAvanceIaas';
import type { EstadoGenerarIaas } from '@/features/generar-iaas/hooks/useGenerarIaas';

/**
 * Captura en mobile: una tarjeta por unidad en vez de la tabla ancha (mismos datos, solo cambia
 * el markup; .ia-mobile-cards está oculto fuera de mobile).
 */
const TarjetasCapturaIaas = ({ iaas }: { iaas: EstadoGenerarIaas }) => (
  <div className="ia-mobile-cards">
    {iaas.unidades.map(u => (
      <div key={u} className="ia-mcard">
        <div className="ia-mcard-header">
          <span className="ia-unit-name">{u}</span>
          <PuntosAvanceIaas iaas={iaas} unidad={u} />
        </div>
        <ArchivoUnidadIaas
          archivo={iaas.archivosUnidad[u]}
          guardado={iaas.excelGuardado(u)}
          soloLectura={!iaas.puedeGenIAAS}
          textoSubir="Subir Excel numerador"
          onElegir={archivo => iaas.elegirArchivoUnidad(u, archivo)}
          onQuitar={() => iaas.quitarArchivoUnidad(u)}
        />
        <div className="ia-mcard-denoms">
          {iaas.indicadores.map(d => (
            <div key={d.indicador} className="ia-mcard-denom-field">
              <span className="ia-mcard-denom-label" title={d.columnaDenominador}>{d.indicador}</span>
              <CasillaDenominadorIaas iaas={iaas} unidad={u} indicador={d.indicador} />
            </div>
          ))}
        </div>
      </div>
    ))}
  </div>
);

export default TarjetasCapturaIaas;
