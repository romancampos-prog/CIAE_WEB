// propios
import { IconoCapas, IconoCerrar, IconoDescargar, IconoTendencia } from '@/components/icons';
import useTema from '@/hooks/useTema';
import { FichaTecnicaBoton, MESES_LARGOS_ARR } from '@/features/indicadores';
import { numeroMes, tituloSinClave } from '@/features/generar-extractor/utils/textosExtractor';
import SeccionCensoDm from './SeccionCensoDm';
import SeccionResultadoExtractor from './SeccionResultadoExtractor';
import TablaArchivosExtractor from './TablaArchivosExtractor';
import type { EstadoGenerarExtractor } from '@/features/generar-extractor/hooks/useGenerarExtractor';

/** La página del indicador elegido: sus reportes por mes, su Excel y lo que avanza de paso. */
const DetalleIndicadorExtractor = ({ ex }: { ex: EstadoGenerarExtractor }) => {
  const { esOscuro } = useTema();
  const ind = ex.indicadorElegido;
  if (!ind) return null;
  const color = esOscuro && ind.colorOscuro ? ind.colorOscuro : ind.color;

  const { anio, descargando, descargar } = ex;
  const archivos = ex.archivos.filter(a => a.indicadores.includes(ind.indicador));
  const alDia = !ex.faltantes[ind.indicador]?.length;
  const generados = MESES_LARGOS_ARR.filter(m => (ex.mesesGenerados[ind.indicador] ?? []).includes(numeroMes(m)));
  const ultimo = generados[generados.length - 1];
  const tambien = ex.indicadores.filter(i => i.indicador !== ind.indicador
    && archivos.some(a => a.indicadores.includes(i.indicador)));
  // El denominador solo se dice si no sale de un archivo (población, censo).
  const denominadorAparte = !ind.archivos.some(a => a.archivo === ind.denominador)
    && !ind.archivos.some(a => a.uso === 'Numerador y denominador');

  return (
    <div className="exi-detalle" style={{ '--familia': color }}>
      <header className="exi-cabecera">
        <div className="exi-cabecera-texto">
          <p className="exi-ceja"><IconoTendencia tamano={13} /> Indicador · {ind.nombreCategoria}</p>
          <h2>{ind.indicador}</h2>
          <p className="exi-nombre">{tituloSinClave(ind.titulo)}</p>
          <p className="exi-meta">{ind.periodicidad} · {ind.agrupacion}{denominadorAparte && ` · Denominador: ${ind.denominador}`}</p>
          <div className="exi-cabecera-acciones">
            <FichaTecnicaBoton key={ind.indicador} indicador={ind.indicador} color={color} />
            {ind.tipo === 'mensual' && ultimo && (
              <button type="button" className="exi-excel" disabled={descargando === `${ind.indicador}-${ultimo}`}
                onClick={() => descargar(`${ind.indicador}-${ultimo}`, [ind.indicador], anio, ultimo)}>
                <IconoDescargar strokeWidth="2" />
                {descargando === `${ind.indicador}-${ultimo}` ? 'Descargando…' : `Descargar Excel a ${ultimo}`}
              </button>
            )}
          </div>
        </div>
        <span className="exi-cabecera-imagen" aria-hidden>
          {ind.icono ? <img src={ind.icono} alt="" /> : <IconoCapas tamano={64} />}
        </span>
      </header>

      {alDia && ex.mesesCerrados.length > 0 && (
        <p className="exi-listo">✓ Todo listo hasta {ex.mesesCerrados[ex.mesesCerrados.length - 1].toLowerCase()}.</p>
      )}
      {ex.ultimaSubida && (
        <div className="exi-listo" role="status">
          <span>✓ {ex.ultimaSubida.archivo} de {ex.ultimaSubida.mes.toLowerCase()} procesado. Se actualizaron {ex.ultimaSubida.indicadores.join(', ')}.</span>
          <button type="button" onClick={ex.cerrarAviso} aria-label="Cerrar aviso"><IconoCerrar tamano={14} strokeWidth="2.4" /></button>
        </div>
      )}

      <div className="exi-columnas">
        <section className="exi-tarjeta">
          <h3>1. Sube sus reportes</h3>
          <TablaArchivosExtractor ex={ex} archivos={archivos} />
          {ind.usaCensoDm && <SeccionCensoDm />}
        </section>

        <SeccionResultadoExtractor key={`${ind.indicador}-${anio}`} ex={ex} ind={ind} />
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
