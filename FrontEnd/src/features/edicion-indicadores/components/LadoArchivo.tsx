// react
import { useState, type DragEvent } from 'react';
import { useMutation } from '@tanstack/react-query';
// propios
import { catalogosEdicionApi } from '@/api/edicion/catalogosEdicionApi';
import { mensajeDeError } from '@/api/cliente/mensajeDeError';
import type { LadoReporte, OpcionesEditor } from '@/types/api/edicion/edicion';
import type { Lado } from '@/features/edicion-indicadores/utils/edicionIndicador';
import AgrupacionYPeriodo from './AgrupacionYPeriodo';
import AlternativasO from './AlternativasO';
import GruposDeColumnas from './GruposDeColumnas';
import ListaCondiciones from './ListaCondiciones';
import ValorPorUnidad from './ValorPorUnidad';

interface Props {
  lado: Lado;
  bloque: LadoReporte;
  opciones: OpcionesEditor;
  onCambiar: (receta: (bloque: LadoReporte) => void) => void;
}

/** Al cambiar de modo: «tomar un valor por unidad» necesita sus dos columnas; contar filas no las usa. */
function cambiarModo(bloque: LadoReporte, modo: string) {
  bloque.modoExtraccion = modo;
  if (modo === 'FILTRO_UNIDAD_VALOR') {
    bloque.columnaUnidad ??= {};
    bloque.tomarValor ??= {};
  } else {
    delete bloque.columnaUnidad;
    delete bloque.tomarValor;
  }
}

/**
 * El lado sale de un Excel que se sube (Extractor o IAAS): archivo, renglón del encabezado, cómo se saca el
 * dato y qué filas cuentan; abajo, en apartados que se abren, las condiciones avanzadas.
 */
const LadoArchivo = ({ lado, bloque, opciones, onCambiar }: Props) => {
  const esIaas = bloque.fuente === 'xlsxWeb';
  const tomaValor = bloque.modoExtraccion === 'FILTRO_UNIDAD_VALOR';
  const grupos = bloque.filtroGrupoColumnas ?? [];
  const alternativas = bloque.filtroAlternativas ?? [];
  const [encima, setEncima] = useState(false);
  const [hojaElegida, setHojaElegida] = useState('');
  const lectura = useMutation({
    mutationFn: (archivo: File) => catalogosEdicionApi.encabezadosDeEjemplo(archivo, bloque.encabezado ?? 1),
    onSuccess: datos => {
      // La hoja que trae las columnas de las condiciones; si ninguna, la primera
      const esperadas = Object.values(bloque.filtroColumna ?? {}).map(c => (c.nombreColumna ?? '').trim().toUpperCase()).filter(Boolean);
      const hoja = Object.keys(datos.hojas).find(h => esperadas.length && esperadas.every(n => Object.values(datos.hojas[h]).some(v => v.trim().toUpperCase() === n)));
      setHojaElegida(hoja ?? Object.keys(datos.hojas)[0] ?? '');
    },
  });
  const hojas = lectura.data?.hojas ?? {};
  const referencia = hojaElegida ? hojas[hojaElegida] ?? null : null;
  const condiciones = bloque.filtroColumna ?? {};

  const soltar = (e: DragEvent<HTMLDivElement>) => { e.preventDefault(); setEncima(false); const f = e.dataTransfer.files[0]; if (f) lectura.mutate(f); };

  return (
    <>
      <div className="ei-paso"><b>2</b>El archivo</div>
      <div className="ei-dos-col">
        {esIaas ? (
          <label className="ei-campo"><span className="ei-lab">Nombre del archivo</span>
            <input className="ei-inp" value={bloque.nombreArchivo ?? ''} onChange={e => onCambiar(b => { b.nombreArchivo = e.target.value; })} /></label>
        ) : (
          <label className="ei-campo"><span className="ei-lab">Archivo</span>
            <select className="ei-inp" value={typeof bloque.archivo === 'string' ? bloque.archivo : ''} onChange={e => onCambiar(b => { b.archivo = e.target.value; })}>
              {opciones.archivosExtractor.map(a => <option key={a.clave} value={a.clave}>{a.nombre}</option>)}
            </select></label>
        )}
        <label className="ei-campo"><span className="ei-lab">Renglón del encabezado</span>
          <input className="ei-inp" type="number" min={1} value={bloque.encabezado ?? 1} onChange={e => onCambiar(b => { b.encabezado = Math.max(1, Number(e.target.value) || 1); })} /></label>
      </div>

      <div className={`ei-soltar${encima ? ' ei-soltar--encima' : ''}`} onDragOver={e => { e.preventDefault(); setEncima(true); }} onDragLeave={() => setEncima(false)} onDrop={soltar}>
        <label>
          <input type="file" accept=".xlsx,.xls" hidden onChange={e => { const f = e.target.files?.[0]; if (f) lectura.mutate(f); e.target.value = ''; }} />
          <b>{lectura.isPending ? 'Leyendo…' : lectura.data ? `✓ ${lectura.data.archivo}` : 'Arrastra un archivo de ejemplo o da clic (opcional)'}</b>
          <span className="ei-nota">{referencia ? `Hoja «${hojaElegida}» · ${Object.keys(referencia).length} columnas del renglón ${lectura.data?.fila}` : 'Solo se leen sus encabezados para elegir columnas de una lista; no se guarda.'}</span>
        </label>
      </div>
      {lectura.isError && <p className="ei-error">{mensajeDeError(lectura.error)}</p>}
      {Object.keys(hojas).length > 1 && (
        <label className="ei-campo"><span className="ei-lab">Hoja del ejemplo</span>
          <select className="ei-inp" value={hojaElegida} onChange={e => setHojaElegida(e.target.value)}>
            {Object.keys(hojas).map(h => <option key={h} value={h}>{h}</option>)}
          </select></label>
      )}

      {!esIaas && (
        <div className="ei-dos-col">
          <label className="ei-campo"><span className="ei-lab">La unidad se toma de la columna</span>
            <input className="ei-inp" list="ei-nombres-ejemplo" value={bloque.agrupacion ?? ''} placeholder="undadAdscripcion" onChange={e => onCambiar(b => { b.agrupacion = e.target.value; })} /></label>
          <label className="ei-campo"><span className="ei-lab">Mes de cada caso (opcional)</span>
            <input className="ei-inp" list="ei-nombres-ejemplo" value={bloque.columnaMesDeConteo ?? ''} placeholder="fechaIngreso" onChange={e => onCambiar(b => { if (e.target.value) b.columnaMesDeConteo = e.target.value; else delete b.columnaMesDeConteo; })} /></label>
          {referencia && <datalist id="ei-nombres-ejemplo">{Object.values(referencia).map(n => <option key={n} value={n} />)}</datalist>}
        </div>
      )}

      {esIaas && (
        <label className="ei-campo"><span className="ei-lab">¿Cómo se saca el dato?</span>
          <select className="ei-inp" value={bloque.modoExtraccion ?? 'FILTRO_CONTEO'} onChange={e => onCambiar(b => cambiarModo(b, e.target.value))}>
            {opciones.modosArchivo.map(m => <option key={m.clave} value={m.clave}>{m.nombre}</option>)}
          </select></label>
      )}
      {tomaValor && <ValorPorUnidad bloque={bloque} referencia={referencia} onCambiar={onCambiar} />}

      <div className="ei-paso"><b>3</b>{tomaValor ? '¿Solo de ciertas filas? (opcional)' : '¿Qué filas se cuentan?'}</div>
      <p className="ei-ayuda">{Object.keys(condiciones).length ? 'Solo las filas que cumplen todas estas condiciones.' : tomaValor ? 'Sin condiciones se toma el primer renglón de la unidad.' : 'Sin condiciones se cuentan todas las filas del archivo.'}</p>
      <ListaCondiciones condiciones={condiciones} referencia={referencia} reglas={opciones.reglasFiltro} onCambiar={nuevas => onCambiar(b => { b.filtroColumna = nuevas; })} />

      {!tomaValor && (
        <details className="ei-avanzado" open={grupos.length > 0}>
          <summary>Varias columnas a la vez <span className="ei-nota">{grupos.length ? `${grupos.length} grupo(s)` : 'ej. el código en el diagnóstico principal o en cualquier secundario'}</span></summary>
          <GruposDeColumnas grupos={grupos} referencia={referencia} reglas={opciones.reglasFiltro}
            onCambiar={nuevos => onCambiar(b => { if (nuevos.length) b.filtroGrupoColumnas = nuevos; else delete b.filtroGrupoColumnas; })} />
        </details>
      )}
      {!tomaValor && (
        <details className="ei-avanzado" open={alternativas.length > 0}>
          <summary>Condiciones con «o» <span className="ei-nota">{alternativas.length ? `${alternativas.length} alternativa(s): la fila debe cumplir al menos una` : 'la fila cuenta si cumple al menos una de varias'}</span></summary>
          <AlternativasO alternativas={alternativas} referencia={referencia} reglas={opciones.reglasFiltro}
            onCambiar={nuevas => onCambiar(b => { if (nuevas.length) b.filtroAlternativas = nuevas; else delete b.filtroAlternativas; })} />
        </details>
      )}
      {!esIaas && (
        <details className="ei-avanzado" open={!!(bloque.catalogoUnidades || bloque.columnasPeriodo || bloque.mesDelReporte || bloque.ceroEsSinDato)}>
          <summary>Unidades, periodo y meses <span className="ei-nota">catálogo de unidades, columnas de mes y año, mes por nacimiento</span></summary>
          <AgrupacionYPeriodo lado={lado} bloque={bloque} opciones={opciones} onCambiar={onCambiar} />
        </details>
      )}
    </>
  );
};

export default LadoArchivo;
