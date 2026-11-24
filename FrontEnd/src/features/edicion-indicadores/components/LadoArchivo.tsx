// react
import { useState, type DragEvent } from 'react';
import { useMutation } from '@tanstack/react-query';
// propios
import { catalogosEdicionApi } from '@/api/edicion/catalogosEdicionApi';
import { mensajeDeError } from '@/api/cliente/mensajeDeError';
import type { CondicionFiltro, LadoReporte, OpcionesEditor } from '@/types/api/edicion/edicion';
import CondicionArchivo from './CondicionArchivo';

interface Props {
  bloque: LadoReporte;
  opciones: OpcionesEditor;
  onCambiar: (receta: (bloque: LadoReporte) => void) => void;
}

/** Cambia una clave del objeto (la letra de la condición) sin mover su lugar. */
function renombrar<T>(objeto: Record<string, T>, vieja: string, nueva: string): Record<string, T> {
  return Object.fromEntries(Object.entries(objeto).map(([k, v]) => [k === vieja ? nueva : k, v]));
}

/** El lado sale de un Excel que se sube (Extractor o IAAS): archivo, renglón del encabezado y condiciones. */
const LadoArchivo = ({ bloque, opciones, onCambiar }: Props) => {
  const esIaas = bloque.fuente === 'xlsxWeb';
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
  const condiciones = Object.entries(bloque.filtroColumna ?? {});

  const soltar = (e: DragEvent<HTMLDivElement>) => { e.preventDefault(); setEncima(false); const f = e.dataTransfer.files[0]; if (f) lectura.mutate(f); };
  const editarCondicion = (letra: string, receta: (c: CondicionFiltro) => void) =>
    onCambiar(b => { const filtros = { ...(b.filtroColumna ?? {}) }; filtros[letra] = { ...filtros[letra] }; receta(filtros[letra]); b.filtroColumna = filtros; });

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

      <div className="ei-paso"><b>3</b>¿Qué filas se cuentan?</div>
      <p className="ei-ayuda">{condiciones.length ? 'Se cuentan solo las filas que cumplen todas estas condiciones.' : 'Sin condiciones se cuentan todas las filas del archivo.'}</p>
      {condiciones.map(([letra, condicion], i) => (
        <CondicionArchivo key={i} numero={i + 1} letra={letra.startsWith('_') ? '' : letra} condicion={condicion} referencia={referencia} reglas={opciones.reglasFiltro}
          onCambiarColumna={(nueva, nombre) => onCambiar(b => {
            const filtros = renombrar(b.filtroColumna ?? {}, letra, nueva || `_${i}`);
            filtros[nueva || `_${i}`] = { ...filtros[nueva || `_${i}`], nombreColumna: nombre };
            b.filtroColumna = filtros;
          })}
          onCambiar={receta => editarCondicion(letra, receta)}
          onQuitar={() => onCambiar(b => { const filtros = { ...(b.filtroColumna ?? {}) }; delete filtros[letra]; b.filtroColumna = filtros; })} />
      ))}
      <button type="button" className="ei-agregar" onClick={() => onCambiar(b => { const filtros = b.filtroColumna ?? {}; b.filtroColumna = { ...filtros, [`_${Object.keys(filtros).length}`]: { tipo: 'LISTA', filtro: [], nombreColumna: '' } }; })}>
        ＋ Agregar una condición
      </button>
    </>
  );
};

export default LadoArchivo;
