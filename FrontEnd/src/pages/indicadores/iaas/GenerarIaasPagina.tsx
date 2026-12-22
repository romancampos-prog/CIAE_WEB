// propios
import { IconoCandado } from '@/components/icons';
import TopBar from '@/components/TopBar';
import ModalLoading from '@/components/ui/modal/ModalCargando';
import {
  AvisoErroresIaas, EncabezadoIaas, ModalUnidadTardia, PanelValidacionIaas, ResumenGenerarIaas,
  TablaCapturaIaas, TarjetaGlobalIaas, TarjetasCapturaIaas, useGenerarIaas,
} from '@/features/generar-iaas';
import './generarIaas.css';

/** Generar IAAS: Excel por unidad, Excel global de IAAS 01 y denominadores, para los reportes del mes. */
const GenerarIaasPagina = () => {
  const iaas = useGenerarIaas();
  const { periodo } = iaas;
  const listaIaas = iaas.todosIndicadores.map(i => i.indicador);

  return (
    <>
      <div className="ia-root">
        <div className="ia-bg" aria-hidden>
          <div className="ia-orb ia-orb-1" />
          <div className="ia-orb ia-orb-2" />
          <div className="ia-orb ia-orb-3" />
          <div className="ciae-grid" />
        </div>

        <TopBar backTo="/CIAE/IndicadoresMedicos/Generar">
          <span className="ia-legal-note" title="Este sistema solo extrae los valores de los Excel que subes para generar el reporte — no modifica ni altera los archivos originales en ningún momento.">
            <IconoCandado />
          </span>
        </TopBar>

        <main className="ia-main">
          {iaas.cargando ? (
            <div className="ia-shimmer-stack">
              {[1,2,3,4].map(i => <div key={i} className="ia-shimmer-row" />)}
            </div>
          ) : (
            <>
              <EncabezadoIaas iaas={iaas} />
              <TarjetaGlobalIaas iaas={iaas} />
              <div className="ia-table-wrap"><TablaCapturaIaas iaas={iaas} /></div>
              <TarjetasCapturaIaas iaas={iaas} />
              <ResumenGenerarIaas iaas={iaas} />
            </>
          )}
        </main>
      </div>

      <ModalLoading
        isOpen={iaas.generando}
        nota={<>Este proceso <strong>solo extrae</strong> los valores del Excel que subes para generar el reporte — <strong>no modifica ni altera</strong> el archivo original.</>}
      />
      <AvisoErroresIaas mensaje={iaas.errorMensaje} trigger={iaas.errorTrigger} />
      <PanelValidacionIaas errores={iaas.errorLista} trigger={iaas.errorListaTrigger} />

      {iaas.modalTardia && (
        <ModalUnidadTardia
          onClose={iaas.cerrarModalTardia}
          anio={periodo.anio}
          mes={periodo.mes}
          unidades={iaas.unidades}
          todosIndicadores={listaIaas}
          sesion={iaas.sesion}
          indicadoresInfo={iaas.indicadores}
          onSuccess={iaas.alCompletarTardia}
        />
      )}
    </>
  );
};

export default GenerarIaasPagina;
