// react
import { useState, type ClipboardEvent, type KeyboardEvent } from 'react';
// propios
import type { OpcionConNombre } from '@/types/api/edicion/edicion';
import { valoresDeFiltro } from '@/features/edicion-indicadores/utils/edicionIndicador';

/** Lo que tienen en común una condición y un grupo de columnas: la regla y sus valores. */
export interface ReglaConValores {
  tipo?: string;
  filtro?: unknown;
}

interface Props {
  valor: ReglaConValores;
  reglas: OpcionConNombre[];
  /** Texto antes de la regla ("El valor", "El código"). */
  inicio?: string;
  onCambiar: (receta: (valor: ReglaConValores) => void) => void;
}

// Solo se vuelve número si no cambia al convertirlo: "01" o "007" son códigos de texto y perderían sus ceros
const comoValor = (texto: string): string | number => (String(Number(texto)) === texto ? Number(texto) : texto);

/** "es alguno de [chips]", "está entre [a] y [b]", "empieza con [chips]"… Se pegan columnas de Excel enteras. */
const ReglaYValores = ({ valor, reglas, inicio = 'El valor', onCambiar }: Props) => {
  const [nuevo, setNuevo] = useState('');
  const regla = valor.tipo ?? 'LISTA';
  const valores = valoresDeFiltro(valor);
  const rango = Array.isArray(valor.filtro) ? valor.filtro as (number | string)[] : ['', ''];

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
  const cambiarPunta = (posicion: 0 | 1, texto: string) =>
    onCambiar(c => { const r = Array.isArray(c.filtro) ? [...c.filtro] : ['', '']; r[posicion] = texto === '' ? '' : Number(texto); c.filtro = r; });

  return (
    <>
      <div className="ei-frase">
        {inicio}
        <select className="ei-inp ei-auto" value={regla} aria-label="Regla" onChange={e => onCambiar(c => { c.tipo = e.target.value; c.filtro = e.target.value === 'RANGO' ? ['', ''] : []; })}>
          {reglas.map(r => <option key={r.clave} value={r.clave}>{r.nombre}</option>)}
        </select>
        {regla === 'RANGO' && (
          <>
            <input className="ei-inp ei-numero" type="number" aria-label="Desde" value={rango[0] ?? ''} onChange={e => cambiarPunta(0, e.target.value)} />
            y
            <input className="ei-inp ei-numero" type="number" aria-label="Hasta" value={rango[1] ?? ''} onChange={e => cambiarPunta(1, e.target.value)} />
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
    </>
  );
};

export default ReglaYValores;
