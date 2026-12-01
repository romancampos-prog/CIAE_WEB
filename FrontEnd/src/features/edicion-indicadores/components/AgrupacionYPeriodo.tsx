// propios
import type { LadoReporte, MesDelReporte, OpcionesEditor } from '@/types/api/edicion/edicion';
import type { Lado } from '@/features/edicion-indicadores/utils/edicionIndicador';

interface Props {
  lado: Lado;
  bloque: LadoReporte;
  opciones: OpcionesEditor;
  onCambiar: (receta: (bloque: LadoReporte) => void) => void;
}

const REGLA_NUEVA_NUMERADOR: MesDelReporte = { columnaFechaNacimiento: '', columnaFechaDefuncion: '', diaDeCorte: 26, desfaseMeses: 1, edadMaximaDias: 28 };

const comoEntero = (texto: string) => (texto === '' ? undefined : Math.trunc(Number(texto)));

/**
 * Extractor: con qué catálogo se agrupan las unidades, qué columnas del archivo traen su mes y año (para
 * rechazar el archivo de otro mes), el mes por nacimiento (Neonatal 04) y si el denominador en 0 es «sin dato».
 */
const AgrupacionYPeriodo = ({ lado, bloque, opciones, onCambiar }: Props) => {
  const regla = bloque.mesDelReporte;
  const periodo = bloque.columnasPeriodo;
  const cambiarRegla = (receta: (r: MesDelReporte) => void) => onCambiar(b => { const r = { ...(b.mesDelReporte ?? {}) }; receta(r); b.mesDelReporte = r; });
  const cambiarPeriodo = (campo: 'mes' | 'anio', texto: string) => onCambiar(b => {
    const nuevo = { mes: b.columnasPeriodo?.mes ?? '', anio: b.columnasPeriodo?.anio ?? '', [campo]: texto };
    if (!nuevo.mes && !nuevo.anio) delete b.columnasPeriodo; else b.columnasPeriodo = nuevo;
  });

  return (
    <>
      <div className="ei-dos-col">
        <label className="ei-campo"><span className="ei-lab">Las unidades se agrupan con</span>
          <select className="ei-inp" value={bloque.catalogoUnidades ?? ''} onChange={e => onCambiar(b => { if (e.target.value) b.catalogoUnidades = e.target.value; else delete b.catalogoUnidades; })}>
            <option value="">UMF de adscripción (sin catálogo)</option>
            {opciones.catalogosUnidades.map(c => <option key={c.clave} value={c.clave}>{c.nombre}</option>)}
          </select></label>
      </div>
      <p className="ei-ayuda">Con un catálogo, la clave de la columna de la unidad debe coincidir completa; las filas de unidades fuera del catálogo no cuentan.</p>

      <span className="ei-lab">Columnas del archivo con su mes y año</span>
      <div className="ei-dos-col">
        <input className="ei-inp" list="ei-nombres-ejemplo" aria-label="Columna del mes" value={periodo?.mes ?? ''} placeholder="mes (si se deja vacío)" onChange={e => cambiarPeriodo('mes', e.target.value)} />
        <input className="ei-inp" list="ei-nombres-ejemplo" aria-label="Columna del año" value={periodo?.anio ?? ''} placeholder="anio (si se deja vacío)" onChange={e => cambiarPeriodo('anio', e.target.value)} />
      </div>
      <p className="ei-ayuda">Se compara el mes que más se repite contra el mes que se elige al subir; si no coincide, se rechaza el archivo. Egresos y Defunciones usan mesm / aniom.</p>

      <label className="ei-check">
        <input type="checkbox" checked={!!regla} onChange={e => onCambiar(b => { if (e.target.checked) b.mesDelReporte = lado === 'numerador' ? { ...REGLA_NUEVA_NUMERADOR } : { desfaseMeses: 1 }; else delete b.mesDelReporte; })} />
        {lado === 'numerador' ? 'Contar cada defunción en el mes del reporte de su nacimiento' : 'Este lado se reporta en otro mes que el del archivo'}
      </label>
      {regla && lado === 'numerador' && (
        <div className="ei-condicion">
          <div className="ei-dos-col">
            <label className="ei-campo"><span className="ei-lab">Columna de fecha de nacimiento</span>
              <input className="ei-inp" list="ei-nombres-ejemplo" value={regla.columnaFechaNacimiento ?? ''} onChange={e => cambiarRegla(r => { r.columnaFechaNacimiento = e.target.value; })} /></label>
            <label className="ei-campo"><span className="ei-lab">Columna de fecha de defunción</span>
              <input className="ei-inp" list="ei-nombres-ejemplo" value={regla.columnaFechaDefuncion ?? ''} onChange={e => cambiarRegla(r => { r.columnaFechaDefuncion = e.target.value; })} /></label>
          </div>
          <div className="ei-frase">
            Del día
            <input className="ei-inp ei-numero" type="number" min={1} max={31} aria-label="Día de corte" value={regla.diaDeCorte ?? ''} onChange={e => cambiarRegla(r => { r.diaDeCorte = comoEntero(e.target.value); })} />
            en adelante el nacimiento cuenta en el mes siguiente; se reporta
            <input className="ei-inp ei-numero" type="number" min={0} max={12} aria-label="Meses de desfase" value={regla.desfaseMeses ?? ''} onChange={e => cambiarRegla(r => { r.desfaseMeses = comoEntero(e.target.value); })} />
            mes(es) después, y solo si murió antes de
            <input className="ei-inp ei-numero" type="number" min={1} aria-label="Edad máxima en días" value={regla.edadMaximaDias ?? ''} onChange={e => cambiarRegla(r => { r.edadMaximaDias = comoEntero(e.target.value); })} />
            días de vida.
          </div>
        </div>
      )}
      {regla && lado === 'denominador' && (
        <div className="ei-frase">
          Se reporta
          <input className="ei-inp ei-numero" type="number" min={0} max={12} aria-label="Meses de desfase" value={regla.desfaseMeses ?? ''} onChange={e => cambiarRegla(r => { r.desfaseMeses = comoEntero(e.target.value); })} />
          mes(es) después del mes del archivo.
        </div>
      )}

      {lado === 'denominador' && (
        <label className="ei-check">
          <input type="checkbox" checked={!!bloque.ceroEsSinDato} onChange={e => onCambiar(b => { if (e.target.checked) b.ceroEsSinDato = true; else delete b.ceroEsSinDato; })} />
          Si el denominador es 0 no hubo a quién medir: la unidad sale gris, no «Esperado»
        </label>
      )}
    </>
  );
};

export default AgrupacionYPeriodo;
