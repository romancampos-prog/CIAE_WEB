// propios
import { IconoDescargar } from '@/components/icons';
import { FichaTecnicaBoton } from '@/features/indicadores';
import iconoIaas from '@/assets/icono_iaas.png';
import SelectorPeriodoIaas from './SelectorPeriodoIaas';
import type { EstadoGenerarIaas } from '@/features/generar-iaas/hooks/useGenerarIaas';

/** Ícono, periodo, descarga y ficha; abajo, cuántas unidades van completas en el mes. */
const EncabezadoIaas = ({ iaas }: { iaas: EstadoGenerarIaas }) => {
  const { periodo, unidades, completos, capturadas } = iaas;
  const lista = iaas.todosIndicadores.map(i => i.indicador);
  const avance = unidades.length ? completos / unidades.length : 0;
  const sinNada = unidades.filter(u => iaas.avanceUnidad(u).estado === 'vacia').length;
  const incompletas = unidades.length - completos - capturadas - sinNada;

  return (
    <header className="ia-cabeza">
      <div className="ia-cabeza-fila">
        <span className="ia-cabeza-icono" aria-hidden="true"><img src={iconoIaas} alt="" /></span>
        <div className="ia-cabeza-texto">
          <h1>IAAS · {periodo.mesNombre} {periodo.anio}</h1>
          <p>Infecciones Asociadas a la Atención de la Salud</p>
        </div>
        <SelectorPeriodoIaas periodo={periodo} />
        <FichaTecnicaBoton indicador={lista} color="#7a1f42" iconos={Object.fromEntries(lista.map(ind => [ind, iconoIaas]))} />
        <button className="ia-btn-sec" onClick={iaas.descargarExcel} disabled={!iaas.sesion || iaas.descargando}>
          <IconoDescargar /> {iaas.descargando ? 'Descargando…' : 'Descargar Excel'}
        </button>
      </div>

      <div className="ia-resumen">
        <span className="ia-anillo" style={{ '--avance': `${avance * 360}deg` }} aria-hidden="true"><b>{completos}</b></span>
        <p><strong>{completos} de {unidades.length} unidades completas</strong>Sube el Excel de cada unidad y escribe sus denominadores.</p>
        <span className="ia-estado ia-estado--completa">Completas {completos}</span>
        {capturadas > 0 && <span className="ia-estado ia-estado--capturando">Por guardar {capturadas}</span>}
        {incompletas > 0 && <span className="ia-estado ia-estado--parcial">Incompletas {incompletas}</span>}
        <span className="ia-estado ia-estado--vacia">Sin entregar {sinNada}</span>
      </div>
    </header>
  );
};

export default EncabezadoIaas;
