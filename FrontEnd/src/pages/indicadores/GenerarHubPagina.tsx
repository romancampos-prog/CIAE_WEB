import './indicadores.css';
import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useRol } from '@/features/auth';
import TarjetaModulo from '@/components/ui/TarjetaModulo';
import { IlustracionCarga, IlustracionFtp, IlustracionIaas } from '@/components/ilustraciones';
import TopBar from '@/components/TopBar';
// propios

/**
 * Hub de selección de módulo de generación.
 * Muestra las tarjetas FTP, IAAS y Extractor; las deshabilita si el usuario no tiene permiso.
 */
const GenerarHubPagina = () => {
  const navigate = useNavigate();
  const { puedeGenFTP, puedeGenIAAS, puedeGenExtractor } = useRol();

  useEffect(() => { document.title = 'Generar | CIAE'; }, []);

  return (
    <div className="ftp-screen-container">

      <div className="ftp-bg-decor" aria-hidden="true">
        <div className="ftp-circle ftp-c1" />
        <div className="ftp-circle ftp-c2" />
        <div className="ciae-grid" />
      </div>

      <TopBar backTo="/CIAE/IndicadoresMedicos" />

      <main className="ftp-main-content ftp-hub-main">

        <div className="ftp-hero-hub">
          <h1 className="ftp-hub-title-main">Generar indicadores</h1>
          <p className="ftp-hub-sub">Selecciona el módulo a generar</p>
        </div>

        <div className="tm-fila tm-fila--tres">
          <TarjetaModulo titulo="FTP" frase="Desde los reportes SIAIS" tono="azul" orden={0} disabled={!puedeGenFTP} onClick={() => navigate('/CIAE/IndicadoresMedicos/FTP/Generar')}>
            <IlustracionFtp />
          </TarjetaModulo>
          <TarjetaModulo titulo="IAAS" frase="Infecciones asociadas" tono="dorado" orden={1} disabled={!puedeGenIAAS} onClick={() => navigate('/CIAE/IndicadoresMedicos/IAAS/Reporte')}>
            <IlustracionIaas />
          </TarjetaModulo>
          <TarjetaModulo titulo="Carga de archivos" frase="Sube los del mes" tono="tinto" orden={2} disabled={!puedeGenExtractor} onClick={() => navigate('/CIAE/IndicadoresMedicos/Extractor/Generar')}>
            <IlustracionCarga />
          </TarjetaModulo>
        </div>
      </main>
    </div>
  );
};

export default GenerarHubPagina;
