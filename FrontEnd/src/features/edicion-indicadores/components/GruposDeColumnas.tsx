// propios
import type { GrupoColumnas, OpcionConNombre } from '@/types/api/edicion/edicion';
import { cambiarLetra, letraDeLlave, letraRepetida, llaveLibre, quitarLlave } from '@/features/edicion-indicadores/utils/llavesDeColumna';
import ColumnaLetraNombre from './ColumnaLetraNombre';
import ReglaYValores from './ReglaYValores';

interface Props {
  grupos: GrupoColumnas[];
  referencia: Record<string, string> | null;
  reglas: OpcionConNombre[];
  onCambiar: (grupos: GrupoColumnas[]) => void;
}

const GRUPO_NUEVO: GrupoColumnas = { coincidencia: 'CUALQUIERA', tipo: 'LISTA', filtro: [], columnas: {} };

/**
 * La misma condición revisada en varias columnas (ej. un código CIE en el diagnóstico principal o en
 * cualquiera de los secundarios). «Alguna» incluye la fila si al menos una columna cumple; «ninguna» la
 * excluye si cualquiera cumple.
 */
const GruposDeColumnas = ({ grupos, referencia, reglas, onCambiar }: Props) => {
  const cambiarGrupo = (indice: number, receta: (grupo: GrupoColumnas) => void) =>
    onCambiar(grupos.map((g, i) => { if (i !== indice) return g; const copia = { ...g, columnas: { ...g.columnas } }; receta(copia); return copia; }));

  return (
    <>
      {grupos.map((grupo, i) => {
        const columnas = Object.entries(grupo.columnas);
        return (
          <div key={i} className="ei-condicion">
            <div className="ei-fila-entre"><b>Grupo {i + 1}</b><button type="button" className="ei-quitar" onClick={() => onCambiar(grupos.filter((_, j) => j !== i))}>Quitar grupo</button></div>
            <div className="ei-frase">
              La fila
              <select className="ei-inp ei-auto" value={grupo.coincidencia} aria-label="Cómo se combinan las columnas"
                onChange={e => cambiarGrupo(i, g => { g.coincidencia = e.target.value as GrupoColumnas['coincidencia']; })}>
                <option value="CUALQUIERA">cuenta si alguna de estas columnas cumple</option>
                <option value="NINGUNA">no cuenta si alguna de estas columnas cumple</option>
              </select>
            </div>
            {columnas.map(([letra, nombre], j) => (
              <ColumnaLetraNombre key={j} etiqueta={`Columna ${j + 1}`} letra={letraDeLlave(letra)} repetida={letraRepetida(letra)} nombre={nombre} referencia={referencia}
                onCambiar={(nueva, nuevoNombre) => cambiarGrupo(i, g => { g.columnas = cambiarLetra(g.columnas, letra, nueva, nuevoNombre); })}
                onQuitar={() => cambiarGrupo(i, g => { g.columnas = quitarLlave(g.columnas, letra); })} />
            ))}
            <button type="button" className="ei-agregar ei-alinear-inicio" onClick={() => cambiarGrupo(i, g => { g.columnas[llaveLibre(g.columnas)] = ''; })}>
              ＋ Agregar columna al grupo
            </button>
            <ReglaYValores valor={grupo} reglas={reglas} inicio="El valor de la columna"
              onCambiar={receta => cambiarGrupo(i, g => { const valor = { tipo: g.tipo, filtro: g.filtro }; receta(valor); g.tipo = valor.tipo ?? 'LISTA'; g.filtro = valor.filtro; })} />
          </div>
        );
      })}
      <button type="button" className="ei-agregar" onClick={() => onCambiar([...grupos, structuredClone(GRUPO_NUEVO)])}>＋ Agregar un grupo de columnas</button>
    </>
  );
};

export default GruposDeColumnas;
