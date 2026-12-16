// react
import { useState, type ReactNode } from 'react';
// propios
import type { FichaTecnicaCompleta, FuenteCalculo, MetasSemaforo, Umbral } from '@/types/api/indicadores/informacion';
import type { CalculoParseado, DescripcionFiltro, FuenteAgrupada, Segmento } from '@/types/pantallas/fichaTecnica';
import { IconoBarras, IconoCalculo, IconoDocumento, IconoInfo, IconoPalomita, IconoTendencia } from '@/components/icons';
import { parsearNumerador, parsearDenominador, parsearResultado, describirFuenteCalculo, pct } from './operacionParser';
import './informacionIndicador.css';

type LadoResuelto =
  | { tipo: 'formula'; parsed: CalculoParseado }
  | ({ tipo: 'filtro' } & DescripcionFiltro)
  | { tipo: 'sin_desglose'; fuente: string };

// ── Un paso de la receta: ícono, verbo y qué se hace ─────────────────────────
const Paso = ({ icono, verbo, children }: { icono: ReactNode; verbo: string; children: ReactNode }) => (
  <li>
    <span className="receta-icono" aria-hidden="true">{icono}</span>
    <div className="receta-texto">
      <b className="receta-verbo">{verbo}</b>
      <p>{children}</p>
    </div>
  </li>
);

// ── Pasos de un archivo leído por posición: abrir, ubicar y tomar columnas ──
const PasosFuente = ({ fuente }: { fuente: FuenteAgrupada }) => {
  const cfg = fuente.cfg && !Array.isArray(fuente.cfg) ? fuente.cfg : null;
  const cols = fuente.grupos.flatMap(g => g.cols);
  return (
    <>
      <Paso icono={<IconoDocumento />} verbo="Abre">
        <strong>{fuente.id.split('_')[0]}</strong> · {fuente.hoja}
      </Paso>
      {cfg?.modoExtraccion === 'INTERSECCION_COLUMNA' && (
        <Paso icono={<IconoTendencia tamano={15} />} verbo="Busca">
          la fila <mark>{cfg.buscar}</mark> en la columna {cfg.columna}
        </Paso>
      )}
      {cfg?.modoExtraccion === 'ULTIMA_FILA' && (
        <Paso icono={<IconoTendencia tamano={15} />} verbo="Baja">al último dato (encabezado en la fila {cfg.encabezado})</Paso>
      )}
      <Paso icono={<IconoPalomita tamano={15} strokeWidth="2.5" />} verbo={cfg?.modoExtraccion === 'INTERSECCION_FILA' ? 'Toma las celdas' : 'Toma'}>
        <span className="tags-flex">{cols.map((c, i) => <span key={i} className="col-tag">{c}</span>)}</span>
      </Paso>
    </>
  );
};

// ── Grupos con prevalencia descontada (ej. denominador DM 01): una fila por
//    grupo con la parte de la población que se conserva y la que se descuenta ──
const TablaPrevalencias = ({ fuentes }: { fuentes: FuenteAgrupada[] }) => {
  const grupos = fuentes.flatMap(f => f.grupos.filter(g => g.prev));
  return (
    <div className="prev-tabla">
      <div className="prev-tabla-encabezado">
        <span className="op-lbl">Operación</span>
        <span className="prev-tabla-sub">A cada grupo (sus columnas sumadas) se le saca su prevalencia; al final se suman los grupos</span>
      </div>
      {grupos.map((g, i) => {
        const prevalencia = parseFloat(g.prev ?? '0');
        return (
          <div key={i} className="prev-fila">
            <span className="prev-num">{i + 1}</span>
            <div className="prev-cols">
              {g.cols.map((c, j) => (
                <span key={j} className="prev-col">
                  {j > 0 && <span className="prev-mas">+</span>}
                  <span className="col-tag">{c}</span>
                </span>
              ))}
            </div>
            <div className="prev-barra" aria-hidden="true">
              <span className="prev-barra-queda" style={{ width: `${(1 - prevalencia) * 100}%` }} />
            </div>
            <div className="prev-valores">
              <span className="prev-menos">− {pct(g.prev ?? 0)} <small>prevalencia</small></span>
              <span className="prev-queda">se cuenta el {pct(1 - prevalencia)}</span>
            </div>
          </div>
        );
      })}
      <div className="prev-suma">
        <span className="op-lbl">Suma completa</span>
        <div className="prev-suma-grupos">
          {grupos.map((_, i) => (
            <span key={i} className="prev-col">
              {i > 0 && <span className="prev-mas">+</span>}
              <span className="prev-num">{i + 1}</span>
            </span>
          ))}
        </div>
        <span className="prev-tabla-sub">cada grupo ya con su prevalencia descontada</span>
      </div>
    </div>
  );
};

// ── Bloque "fórmula" (INTERSECCION_*/ULTIMA_FILA/población) ────────────────
const BloqueFormula = ({ fuentes, operacion, resumen }: CalculoParseado) => {
  const conPrevalencia = fuentes.some(f => f.grupos.some(g => g.prev));
  return (
    <>
      <ol className="receta">
        {fuentes.map((f, i) => <PasosFuente key={i} fuente={f} />)}
      </ol>
      {fuentes.length > 0 && (conPrevalencia ? <TablaPrevalencias fuentes={fuentes} /> : (
        <div className="operacion-box">
          <span className="op-lbl">Operación:</span>
          <code>{operacion}</code>
        </div>
      ))}
      {resumen && <p className="resumen-op">{resumen}</p>}
    </>
  );
};

// ── Segmentos de descripción -- texto plano intercalado con chips de código
//    (ej. diagnósticos CIE-10), en vez de una lista corrida separada por comas ──
const Segmentos = ({ segmentos }: { segmentos: Segmento[] }) => (
  <>
    {segmentos.map((seg, i) =>
      typeof seg === 'string' ? (
        <span key={i}>{seg}</span>
      ) : (
        <span key={i} className="tags-flex-inline">
          {seg.codigos.map((c, j) => <span key={j} className="col-tag">{c}</span>)}
        </span>
      )
    )}
  </>
);

// ── Bloque "filtro" (FILTRO_CONTEO / FILTRO_UNIDAD_VALOR / Censo DM) ──
const BloqueFiltro = ({ hoja, condiciones, accion, notas }: DescripcionFiltro) => (
  <>
    <ol className="receta">
      <Paso icono={<IconoDocumento />} verbo="Abre">
        <strong>{hoja ?? 'El archivo que se sube para este indicador'}</strong>
      </Paso>
      {condiciones.map((condicion, i) => (
        <Paso key={i} icono={<IconoTendencia tamano={15} />} verbo={i === 0 ? 'Deja solo' : 'Y además'}>
          <Segmentos segmentos={condicion} />
        </Paso>
      ))}
      <Paso icono={<IconoPalomita tamano={15} strokeWidth="2.5" />} verbo="Calcula">
        <Segmentos segmentos={accion} />
      </Paso>
    </ol>
    {notas?.map(n => <p key={n} className="receta-aviso"><IconoInfo tamano={14} /> {n}</p>)}
  </>
);

// ── Bloque de un paso (numerador o denominador) ─────────────────────────────
interface PropsPaso {
  num: string;
  titulo: string;
  descripcion: string;
  resultado: LadoResuelto | null;
}

const BloquePaso = ({ num, titulo, descripcion, resultado }: PropsPaso) => (
  <div className="paso">
    <div className="paso-header">
      <span className="paso-num">{num}</span>
      <strong>{titulo}</strong>
    </div>
    <p className="paso-desc">{descripcion}</p>

    {resultado?.tipo === 'formula' && <BloqueFormula {...resultado.parsed} />}
    {resultado?.tipo === 'filtro' && <BloqueFiltro {...resultado} />}
    {resultado?.tipo === 'sin_desglose' && (
      <ol className="receta">
        <Paso icono={<IconoDocumento />} verbo="Captura">Valor de fuente "{resultado.fuente}" — sin desglose de extracción disponible.</Paso>
      </ol>
    )}
  </div>
);

// ── Helpers de umbral: soportan formato legado (numero puro) y explícito
//    (texto con operador, ej. "<= 30") -- ver services/compartido/semaforo/ del backend ──────
const numeroDe = (valor: Umbral | null | undefined): number => {
  if (typeof valor === 'number') return valor;
  const m = String(valor).match(/-?\d+\.?\d*/);
  return m ? parseFloat(m[0]) : NaN;
};

const textoUmbral = (valor: Umbral | null | undefined, operadorLegado: string): string =>
  typeof valor === 'string' ? valor : `${operadorLegado} ${valor}`;

// ── Regla de colores de una meta, de los valores bajos a los altos. Genérica: no
//    asume que existan las 3 (IAAS 05 no trae "Bajo") y un texto compuesto
//    ("... o ...", rango ideal) se parte en sus tramos. ──
const tramosDeMetas = (metas: MetasSemaforo) => {
  const esDec = metas.Alto != null;
  const critico = esDec ? metas.Alto : metas.Bajo;
  const sinMedio = metas.Medio == null && numeroDe(metas.Esperado) === numeroDe(critico);
  const zonas = [
    { nombre: 'Esperado', color: 'meta-verde', valor: metas.Esperado, operador: esDec ? '≤' : '≥' },
    { nombre: 'Medio', color: 'meta-amarillo', valor: sinMedio ? null : metas.Medio, operador: '' },
    { nombre: esDec ? 'Alto' : 'Bajo', color: 'meta-rojo', valor: critico, operador: esDec ? (sinMedio ? '>' : '≥') : (sinMedio ? '<' : '≤') },
  ];
  return zonas
    .filter(z => z.valor != null)
    .flatMap(z => textoUmbral(z.valor, z.operador).split(' o ').map(texto => {
      // Un tramo abierto ("< 3", "> 7") va en la orilla; uno cerrado, por su primer número.
      const abierto = !texto.includes(' a ');
      const orden = abierto && /^\s*[<≤]/.test(texto) ? -Infinity : abierto && /^\s*[>≥]/.test(texto) ? Infinity : numeroDe(texto);
      return { ...z, texto, orden };
    }))
    .sort((x, y) => (x.orden === y.orden ? 0 : x.orden < y.orden ? -1 : 1));
};

const ReglaMetas = ({ metas }: { metas: MetasSemaforo }) => (
  <div className="regla">
    {tramosDeMetas(metas).map((t, i) => (
      <div key={i} className={`meta-blk ${t.color}`}>
        <span className="meta-lbl">{t.nombre}</span>
        <span className="meta-val">{t.texto}</span>
      </div>
    ))}
  </div>
);

// ── Semáforo agrupado: la meta cambia según un grupo que NO es mes (ej. tipo
//    de hospital en IAAS 01) -- genérico, no le importa cuáles son los grupos
//    ni cuántos hay, solo que cada valor sea a su vez un bloque de metas. ────
const SemaforoAgrupado = ({ semaforo }: { semaforo: Record<string, MetasSemaforo> }) => (
  <div className="grupos-semaforo">
    {Object.entries(semaforo).map(([grupo, metas]) => (
      <div key={grupo} className="grupo-semaforo-item">
        <p className="grupo-semaforo-nombre">{grupo}</p>
        <ReglaMetas metas={metas} />
      </div>
    ))}
  </div>
);

// ── Semáforo mensual: un cuadro por mes con sus tres rangos ─────────────────
const SemaforoMensual = ({ semaforo }: { semaforo: Record<string, MetasSemaforo> }) => (
  <div className="mosaico">
    {Object.entries(semaforo).map(([mes, v]) => (
      <div key={mes} className="mosaico-mes">
        <b>{mes}</b>
        <span className="meta-verde"><i className="solo-lector">Esperado </i>{textoUmbral(v.Esperado, '≥')}%</span>
        <span className="meta-amarillo"><i className="solo-lector">Medio </i>&gt; {numeroDe(v.Bajo)}% y &lt; {numeroDe(v.Esperado)}%</span>
        <span className="meta-rojo"><i className="solo-lector">Bajo </i>{textoUmbral(v.Bajo, '≤')}%</span>
      </div>
    ))}
  </div>
);

/**
 * Arma lo que necesita BloquePaso para un lado (numerador/denominador) de
 * reporte.ficha, según su forma real (ver operacionParser.ts::describirFuenteCalculo).
 * esDenominador decide qué parser algebraico usar (difieren en cómo agrupan la lista de la expresión).
 */
const resolverLado = (
  ladoFicha: FuenteCalculo,
  expresionOperacion: string,
  esDenominador: boolean,
  columnasPorMes: Record<string, Record<string, string>>,
): LadoResuelto => {
  const resultado = describirFuenteCalculo(ladoFicha);
  if (resultado.tipo !== 'formula') return resultado;

  const reporte = ladoFicha.detalle.archivo ?? ladoFicha.detalle.sexo ?? {};
  const parsed = esDenominador
    ? parsearDenominador(expresionOperacion, reporte, columnasPorMes)
    : parsearNumerador(expresionOperacion, reporte, columnasPorMes);
  return { tipo: 'formula', parsed };
};

// ── Principal ─────────────────────────────────────────────────────────────────
const InformacionIndicador = ({ data }: { data: FichaTecnicaCompleta | null }) => {
  const [tab, setTab] = useState('calculo');

  if (!data) return <div className="loading-state">Seleccione un indicador...</div>;

  const { informacion, fechaModificacion, reporte, semaforo, modulo, automatizado } = data;
  const { titulo, descNum, descDen } = informacion;

  const MESES = ['Enero','Febrero','Marzo','Abril','Mayo','Junio',
                 'Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
  const esMensual  = MESES.some(mes => Object.prototype.hasOwnProperty.call(semaforo, mes));
  // Fijo: el semaforo YA es un bloque de metas (Esperado/Medio/Bajo/Alto) al
  // nivel raiz. Si no, y tampoco es mensual, es agrupado por otra cosa (ej.
  // tipo de hospital en IAAS 01) -- generico, no importa cual sea el grupo.
  const esFijo     = ['Esperado', 'Medio', 'Bajo', 'Alto'].some(k => k in semaforo);
  const esAgrupado = !esFijo && !esMensual;
  const porGrupo   = semaforo as Record<string, MetasSemaforo>;

  const numResultado = reporte ? resolverLado(reporte.numerador, reporte.operacion.numerador, false, data.columnasPorMes) : null;
  const denResultado = reporte ? resolverLado(reporte.denominador, reporte.operacion.denominador, true, data.columnasPorMes) : null;
  const textoRes      = reporte ? parsearResultado(reporte.operacion.resultado) : null;

  return (
    <div className="detalle-container">

      {/* ── Título completo + fecha ── */}
      <div className="det-top">
        <h1 className="det-titulo-full">{titulo}</h1>
        <div className="det-meta-row">
          <span className="fecha-ref">Última revisión: {fechaModificacion}</span>
          <span className="ftp-badge">Fuente: {modulo || 'FTP'}</span>
        </div>
      </div>

      {/* ── Tabs ── */}
      <div className="det-tabs">
        <button
          className={`det-tab ${tab === 'calculo' ? 'det-tab--active' : ''}`}
          onClick={() => setTab('calculo')}
        >
          <IconoCalculo />
          Cálculo
        </button>
        <button
          className={`det-tab ${tab === 'semaforo' ? 'det-tab--active' : ''}`}
          onClick={() => setTab('semaforo')}
        >
          <IconoBarras />
          Rangos de desempeño
        </button>
      </div>

      {/* ── Contenido por tab ── */}
      {tab === 'calculo' && (
        <div className="det-tab-body">
          {!automatizado ? (
            <p className="resumen-op">
              Este indicador todavía no está automatizado en la plataforma — se reporta/captura
              por fuera del sistema, no hay un cálculo por extracción de Excel que mostrar aquí.
            </p>
          ) : (
            <>
              <div className="proceso-pasos">
                <BloquePaso num="1" titulo="Numerador — ¿qué indica?" descripcion={descNum} resultado={numResultado} />
                <BloquePaso num="2" titulo="Denominador — ¿qué indica?" descripcion={descDen} resultado={denResultado} />
              </div>
              <div className="formula-final-box">
                <label>Resultado final:</label>
                <code>{textoRes}</code>
              </div>
            </>
          )}
        </div>
      )}

      {tab === 'semaforo' && (
        <div className="det-tab-body">
          <p className="det-sem-tipo">
            {esMensual
              ? 'Las metas varían cada mes del año.'
              : esAgrupado
                ? 'Las metas varían según el grupo.'
                : 'Meta fija para todos los meses.'}
          </p>
          {esMensual
            ? <SemaforoMensual  semaforo={porGrupo} />
            : esAgrupado
              ? <SemaforoAgrupado semaforo={porGrupo} />
              : <ReglaMetas       metas={semaforo as MetasSemaforo} />
          }
        </div>
      )}

    </div>
  );
};

export default InformacionIndicador;
