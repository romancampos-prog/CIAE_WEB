// react
import { useQuery } from '@tanstack/react-query';
// propios
import { catalogosEdicionApi } from '@/api/edicion/catalogosEdicionApi';
import type { DetalleFtp, OpcionConNombre } from '@/types/api/edicion/edicion';
import ColumnaLetraNombre from './ColumnaLetraNombre';

interface Props {
  codigo: string;
  detalle: DetalleFtp;
  nombreReporte: string;
  carpetaFtp: string;
  modos: OpcionConNombre[];
  onCambiar: (receta: (detalle: DetalleFtp) => void) => void;
  onQuitar: () => void;
}

/** Pone la letra (y su nombre) en la columna de búsqueda o en una columna de dato, sin perder los demás nombres. */
function ponerColumna(d: DetalleFtp, donde: 'columna' | number, letra: string, nombre: string) {
  const anterior = donde === 'columna' ? d.columna : d.columna_dato?.[donde];
  const nombres = { ...(d.nombresColumna ?? {}) };
  if (anterior && anterior !== letra) delete nombres[anterior];
  if (donde === 'columna') d.columna = letra;
  else { d.columna_dato = [...(d.columna_dato ?? [])]; d.columna_dato[donde] = letra; }
  if (letra) nombres[letra] = nombre;
  if (Object.values(nombres).some(Boolean)) d.nombresColumna = nombres; else delete d.nombresColumna;
}

/** Un reporte del FTP: hoja, qué renglón y de qué columna(s) sale el número. */
const TarjetaReporteFtp = ({ codigo, detalle, nombreReporte, carpetaFtp, modos, onCambiar, onQuitar }: Props) => {
  const encabezados = useQuery({ queryKey: ['edicion', 'encabezados', codigo], queryFn: () => catalogosEdicionApi.encabezadosReporte(codigo) });
  const hojas = encabezados.data?.hojas ?? {};
  const hojasConocidas = Object.keys(hojas);
  const referencia = (detalle.hoja && hojas[detalle.hoja]?.columnas) || null;
  const nombres = detalle.nombresColumna ?? {};
  const datos = detalle.columna_dato ?? [];
  const modo = detalle.modoExtraccion ?? 'INTERSECCION_COLUMNA';

  const cambiarModo = (nuevo: string) => onCambiar(d => {
    d.modoExtraccion = nuevo;
    if (nuevo === 'INTERSECCION_COLUMNA') { d.columna ??= ''; d.buscar ??= 'TOTAL DE LA UNIDAD'; delete d.fila; delete d.encabezado; }
    else if (nuevo === 'INTERSECCION_FILA') { d.fila ??= []; delete d.columna; delete d.buscar; delete d.encabezado; }
    else { d.encabezado ??= 0; delete d.columna; delete d.buscar; delete d.fila; }
  });

  return (
    <div className="ei-reporte">
      <div className="ei-reporte-cab">
        <code>{codigo}</code>
        <span className="ei-reporte-nombre" title={nombreReporte}>{nombreReporte || '(sin nombre en el catálogo)'}</span>
        <button type="button" className="ei-quitar" onClick={onQuitar}>Quitar reporte</button>
      </div>
      <div className="ei-reporte-cuerpo">
        <p className="ei-nota">Carpeta del FTP: <b>{carpetaFtp || '—'}</b></p>

        <div className="ei-paso"><b>3</b>¿En qué hoja?</div>
        {hojasConocidas.length ? (
          <select className="ei-inp" value={detalle.hoja ?? ''} aria-label="Hoja" onChange={e => onCambiar(d => { d.hoja = e.target.value; })}>
            <option value="">Elige la hoja…</option>
            {hojasConocidas.map(h => <option key={h} value={h}>{h}</option>)}
            {detalle.hoja && !hojasConocidas.includes(detalle.hoja) && <option value={detalle.hoja}>{detalle.hoja}</option>}
          </select>
        ) : (
          <input className="ei-inp" value={detalle.hoja ?? ''} aria-label="Hoja" placeholder="Nombre de la hoja, como sale en la pestaña del Excel" onChange={e => onCambiar(d => { d.hoja = e.target.value; })} />
        )}

        <div className="ei-paso"><b>4</b>¿Qué renglón?</div>
        <select className="ei-inp" value={modo} aria-label="Qué renglón" onChange={e => cambiarModo(e.target.value)}>
          {modos.map(m => <option key={m.clave} value={m.clave}>{m.nombre}</option>)}
        </select>
        {modo === 'INTERSECCION_COLUMNA' && (
          <>
            <div className="ei-frase">Buscar el renglón que dice
              <input className="ei-inp ei-auto" style={{ minWidth: 220 }} value={detalle.buscar ?? ''} placeholder="TOTAL DE LA UNIDAD" aria-label="Texto a buscar" onChange={e => onCambiar(d => { d.buscar = e.target.value; })} />
            </div>
            <ColumnaLetraNombre etiqueta="…en la columna" letra={detalle.columna ?? ''} nombre={nombres[detalle.columna ?? ''] ?? ''} referencia={referencia}
              onCambiar={(l, n) => onCambiar(d => ponerColumna(d, 'columna', l, n))} />
          </>
        )}
        {modo === 'INTERSECCION_FILA' && (
          <div className="ei-frase">Tomar el renglón número
            <input className="ei-inp ei-numero" type="number" min={1} value={detalle.fila?.[0] ?? ''} aria-label="Número de renglón" onChange={e => onCambiar(d => { d.fila = e.target.value ? [Number(e.target.value)] : []; })} />
          </div>
        )}
        {modo === 'ULTIMA_FILA' && (
          <div className="ei-frase">Tomar el último renglón (el de totales). El encabezado está en el renglón
            <input className="ei-inp ei-numero" type="number" min={0} value={detalle.encabezado ?? 0} aria-label="Renglón del encabezado" onChange={e => onCambiar(d => { d.encabezado = Number(e.target.value) || 0; })} />
          </div>
        )}

        <div className="ei-paso"><b>5</b>¿De qué columna sale el número?</div>
        <p className="ei-ayuda">{referencia
          ? 'Escribe la letra (o elígela de la lista) y el nombre se llena solo. Si no coincide, te avisa.'
          : `No hay encabezados guardados de ${codigo}${detalle.hoja ? ` · ${detalle.hoja}` : ''}: escribe la letra y el nombre como salen en el Excel.`}</p>
        {datos.map((letra, i) => (
          <ColumnaLetraNombre key={i} etiqueta={datos.length > 1 ? `Columna del dato ${i + 1}` : 'Columna del dato'} letra={letra} nombre={nombres[letra] ?? ''} referencia={referencia}
            onCambiar={(l, n) => onCambiar(d => ponerColumna(d, i, l, n))}
            onQuitar={datos.length > 1 ? () => onCambiar(d => { const quitada = d.columna_dato?.[i]; d.columna_dato = (d.columna_dato ?? []).filter((_, j) => j !== i); if (quitada && d.nombresColumna) delete d.nombresColumna[quitada]; }) : undefined} />
        ))}
        <button type="button" className="ei-agregar" onClick={() => onCambiar(d => { d.columna_dato = [...(d.columna_dato ?? []), '']; })}>＋ Sumar otra columna de este reporte</button>
      </div>
    </div>
  );
};

export default TarjetaReporteFtp;
