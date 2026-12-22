// propios
import TopBar from '@/components/TopBar';
import ModalLoading from '@/components/ui/modal/ModalCargando';
import {
  CabeceraExtractor, DetalleIndicadorExtractor, ListaIndicadoresExtractor, PanelSubidaExtractor, useGenerarExtractor,
} from '@/features/generar-extractor';
import './generarExtractor.css';

/** Carga de archivos (módulo Extractor): a la izquierda se elige el indicador y a la derecha se suben sus reportes; se ve lo que falta. */
const GenerarExtractorPagina = () => {
  const ex = useGenerarExtractor();

  return (
    <div className="ex-root">
      <div className="ex-bg" aria-hidden>
        <div className="ex-orb ex-orb-1" />
        <div className="ex-orb ex-orb-2" />
        <div className="ciae-grid" />
      </div>

      <TopBar backTo="/CIAE/IndicadoresMedicos/Generar" />

      <main className="ex-page-main exv-main">
        <CabeceraExtractor ex={ex} />

        {ex.errorCarga || ex.errorEstado ? (
          <div className="exi-falla" role="alert">
            <strong>No se pudo consultar el avance</strong>
            <p>{ex.errorCarga || 'No sabemos qué meses faltan.'} Revisa tu conexión.</p>
            <button type="button" onClick={ex.reintentar}>Reintentar</button>
          </div>
        ) : ex.consultando ? (
          <div className="exi-pagina" role="status" aria-label="Consultando los meses cargados">
            <div className="exi-silueta exi-silueta--lista" />
            <div className="exi-detalle">
              <div className="exi-silueta" />
              <div className="exi-silueta" />
            </div>
          </div>
        ) : (
          <div className="exi-pagina">
            <ListaIndicadoresExtractor ex={ex} />
            <DetalleIndicadorExtractor key={ex.indicadorElegido?.indicador} ex={ex} />
          </div>
        )}
      </main>

      <PanelSubidaExtractor ex={ex} />

      <ModalLoading isOpen={ex.subiendo} nota={`Procesando el ${ex.panel?.archivo ?? 'archivo'} para los indicadores del Extractor...`} />
    </div>
  );
};

export default GenerarExtractorPagina;
