// propios
import { textoPorFamilia } from '@/utils/agruparPorFamilia';
import { IconoCapas, IconoCerrar, IconoTendencia } from '@/components/icons';
import useTema from '@/hooks/useTema';
import { FichaTecnicaBoton } from '@/features/indicadores';
import { tituloSinClave } from '@/features/generar-extractor/utils/textosExtractor';
import EtiquetaUso from './EtiquetaUso';
import SeccionCensoDm from './SeccionCensoDm';
import SelectorExcelExtractor from './SelectorExcelExtractor';
import TablaArchivosExtractor from './TablaArchivosExtractor';
import type { EstadoGenerarExtractor } from '@/features/generar-extractor/hooks/useGenerarExtractor';

/** La página del indicador elegido: sus reportes por mes, la descarga de su Excel y lo que avanza de paso. */
const DetalleIndicadorExtractor = ({ ex }: { ex: EstadoGenerarExtractor }) => {
  const { esOscuro } = useTema();
  const ind = ex.indicadorElegido;
  if (!ind) return null;
  const color = esOscuro && ind.colorOscuro ? ind.colorOscuro : ind.color;

  const { anio } = ex;
  // El backend ya manda los archivos en orden: primero el del numerador.
  const archivos = ind.archivos.flatMap(uso => ex.archivos.filter(a => a.archivo === uso.archivo));
  const alDia = !ex.faltantes[ind.indicador]?.length;
  const tambien = ex.indicadores.filter(i => i.indicador !== ind.indicador
    && archivos.some(a => a.indicadores.includes(i.indicador)));
  const semanaSubida = ex.ultimaSubida?.semana;

  return (
    <div className="exi-detalle" style={{ '--familia': color }}>
      <header className="exi-cabecera">
        <div className="exi-cabecera-texto">
          <p className="exi-ceja"><IconoTendencia tamano={13} /> Indicador · {ind.nombreCategoria}</p>
          <h2>{ind.indicador}</h2>
          <p className="exi-nombre">{tituloSinClave(ind.titulo)}</p>
          <p className="exi-meta">{ind.periodicidad} · {ind.agrupacion}</p>
          <div className="exi-cabecera-acciones">
            <FichaTecnicaBoton key={ind.indicador} indicador={ind.indicador} color={color} />
            <SelectorExcelExtractor key={`${ind.indicador}-${anio}`} ex={ex} ind={ind} />
          </div>
        </div>
        <span className="exi-cabecera-imagen" aria-hidden>
          {ind.icono ? <img src={ind.icono} alt="" /> : <IconoCapas tamano={64} />}
        </span>
      </header>

      {alDia && ex.mesesCerrados.length > 0 && (
        <p className="exi-listo">✓ Todo listo hasta {ex.mesesCerrados[ex.mesesCerrados.length - 1].toLowerCase()}.</p>
      )}
      {ex.error && !ex.panel && <p className="ex-error">{ex.error}</p>}
      {ex.ultimaSubida && (
        <div className={`exi-listo${ex.ultimaSubida.veces > 1 ? ' exi-listo--regenerado' : ''}`} role="status">
          <span>
            {ex.ultimaSubida.veces > 1
              ? <>↻ {ex.ultimaSubida.archivo} de {ex.ultimaSubida.mes.toLowerCase()} <strong>regenerado</strong> · {ex.ultimaSubida.veces}.ª vez. Se recalcularon {textoPorFamilia(ex.ultimaSubida.indicadores)}.</>
              : <>✓ {ex.ultimaSubida.archivo} de {ex.ultimaSubida.mes.toLowerCase()}{semanaSubida && ` (semana ${semanaSubida})`} <strong>procesado correctamente</strong> · {textoPorFamilia(ex.ultimaSubida.indicadores)}.
                  {semanaSubida && ' Cuando cierre el mes, sube el definitivo.'}</>}
          </span>
          <button type="button" onClick={ex.cerrarAviso} aria-label="Cerrar aviso"><IconoCerrar tamano={14} strokeWidth="2.4" /></button>
        </div>
      )}

      <div className="exi-columnas">
        <section className="exi-tarjeta">
          <h3>1. Sube sus reportes</h3>
          <TablaArchivosExtractor ex={ex} archivos={archivos} usos={ind.archivos} />
          {ind.denominadorSinArchivo && (
            <div className="exi-fuente-den">
              <EtiquetaUso uso="Denominador" papel="denominador" />
              <p>{ind.denominadorSinArchivo}{!ind.usaCensoDm && <small>No se sube aquí.</small>}</p>
            </div>
          )}
          {ind.usaCensoDm && <SeccionCensoDm />}
        </section>
      </div>

      {tambien.length > 0 && (
        <section className="exi-tarjeta">
          <h3>Con esos mismos reportes también avanzas en</h3>
          <div className="exi-tambien">
            {tambien.map(i => (
              <button key={i.indicador} type="button" title={i.titulo} onClick={() => ex.elegirIndicador(i.indicador)}>{i.indicador}</button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};

export default DetalleIndicadorExtractor;
