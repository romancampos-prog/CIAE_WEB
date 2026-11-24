// react
import { useState, type ClipboardEvent, type KeyboardEvent } from 'react';
// propios
import type { CondicionFiltro, OpcionConNombre } from '@/types/api/edicion/edicion';
import { valoresDeFiltro } from '@/features/edicion-indicadores/utils/edicionIndicador';
import ColumnaLetraNombre from './ColumnaLetraNombre';

interface Props {
  numero: number;
  letra: string;
  condicion: CondicionFiltro;
  referencia: Record<string, string> | null;
  reglas: OpcionConNombre[];
  onCambiarColumna: (letra: string, nombre: string) => void;
  onCambiar: (receta: (condicion: CondicionFiltro) => void) => void;
  onQuitar: () => void;
}

const comoValor = (texto: string): string | number => (/^-?\d+(\.\d+)?$/.test(texto) ? Number(texto) : texto);

/** "Contar solo las filas donde la columna X es alguno de / está entre / empieza con…" */
const CondicionArchivo = ({ numero, letra, condicion, referencia, reglas, onCambiarColumna, onCambiar, onQuitar }: Props) => {
  const [nuevo, setNuevo] = useState('');
  const regla = condicion.tipo ?? 'LISTA';
  const valores = valoresDeFiltro(condicion);
  const rango = Array.isArray(condicion.filtro) ? condicion.filtro as (number | string)[] : ['', ''];

  const agregar = (lista: string[]) => {
    const limpios = lista.map(v => v.trim()).filter(Boolean).map(comoValor).filter(v => !valores.includes(v));
    if (limpios.length) onCambiar(c => { c.filtro = [...valoresDeFiltro(c), ...limpios]; });
    setNuevo('');
  };
  const alTeclear = (e: KeyboardEvent<HTMLInputElement>) => { if (e.key === 'Enter') { e.preventDefault(); agregar([nuevo]); } };
  const alPegar = (e: ClipboardEvent<HTMLInputElement>) => {
    const texto = e.clipboardData.getData('text');
    if (/[\n\t,;]/.test(texto)) { e.preventDefault(); agregar(texto.split(/[\n\t,;]+/)); }
  };

  return (
    <div className="ei-condicion">
      <div className="ei-fila-entre"><b>Condición {numero}</b><button type="button" className="ei-quitar" onClick={onQuitar}>Quitar condición</button></div>
      <ColumnaLetraNombre etiqueta="Columna" letra={letra} nombre={condicion.nombreColumna ?? ''} referencia={referencia} onCambiar={onCambiarColumna} />
      <div className="ei-frase">
        El valor
        <select className="ei-inp ei-auto" value={regla} aria-label="Regla" onChange={e => onCambiar(c => { c.tipo = e.target.value; c.filtro = e.target.value === 'RANGO' ? ['', ''] : []; })}>
          {reglas.map(r => <option key={r.clave} value={r.clave}>{r.nombre}</option>)}
        </select>
        {regla === 'RANGO' && (
          <>
            <input className="ei-inp ei-numero" type="number" aria-label="Desde" value={rango[0] ?? ''} onChange={e => onCambiar(c => { const r = Array.isArray(c.filtro) ? [...c.filtro] : ['', '']; r[0] = e.target.value === '' ? '' : Number(e.target.value); c.filtro = r; })} />
            y
            <input className="ei-inp ei-numero" type="number" aria-label="Hasta" value={rango[1] ?? ''} onChange={e => onCambiar(c => { const r = Array.isArray(c.filtro) ? [...c.filtro] : ['', '']; r[1] = e.target.value === '' ? '' : Number(e.target.value); c.filtro = r; })} />
          </>
        )}
      </div>
      {regla !== 'RANGO' && (
        <>
          <div className="ei-chips">
            {valores.slice(0, 60).map((v, i) => (
              <span key={`${v}-${i}`} className="ei-chip">{String(v)}
                <button type="button" aria-label={`Quitar ${v}`} onClick={() => onCambiar(c => { c.filtro = valoresDeFiltro(c).filter((_, j) => j !== i); })}>×</button>
              </span>
            ))}
            {valores.length > 60 && <span className="ei-nota">y {valores.length - 60} más</span>}
            <input value={nuevo} placeholder="Escribe un valor y Enter, o pega una columna de Excel" aria-label="Agregar valor" onChange={e => setNuevo(e.target.value)} onKeyDown={alTeclear} onPaste={alPegar} />
          </div>
          {valores.length > 0 && <button type="button" className="ei-quitar ei-alinear-inicio" onClick={() => onCambiar(c => { c.filtro = []; })}>Quitar todos los valores ({valores.length})</button>}
        </>
      )}
    </div>
  );
};

export default CondicionArchivo;
