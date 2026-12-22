// react
import { useState } from 'react';
// propios
import { IconoCapas, IconoChevronAbajo, IconoChevronIzquierda, IconoListaBarras, IconoTendencia } from '@/components/icons';
import useTema from '@/hooks/useTema';
import { textoFaltan } from '@/features/generar-extractor/utils/estadoIndicador';
import type { EstadoGenerarExtractor } from '@/features/generar-extractor/hooks/useGenerarExtractor';

/** El selector de indicadores, con el mismo diseño de la barra de categorías de FTP. */
const ListaIndicadoresExtractor = ({ ex }: { ex: EstadoGenerarExtractor }) => {
  const { esOscuro } = useTema();
  // En celular arranca colapsada para que el indicador se vea de entrada.
  const [colapsada, setColapsada] = useState(() => window.matchMedia('(max-width: 48rem)').matches);
  const [soloFaltan, setSoloFaltan] = useState(false);
  // null: se muestra abierta la categoría del indicador elegido; '': todas cerradas.
  const [categoriaAbierta, setCategoriaAbierta] = useState<string | null>(null);
  const abiertaAhora = categoriaAbierta ?? ex.indicadorElegido?.categoria;
  const pendientes = ex.indicadores.filter(i => ex.faltantes[i.indicador]?.length).length;
  const colorDe = (i?: { color: string; colorOscuro: string }) => (esOscuro && i?.colorOscuro ? i.colorOscuro : i?.color);

  // En celular, al elegir se recoge la lista y se baja al indicador.
  const elegir = (indicador: string) => {
    ex.elegirIndicador(indicador);
    if (!window.matchMedia('(max-width: 48rem)').matches) return;
    setColapsada(true);
    requestAnimationFrame(() => document.querySelector('.exi-detalle')?.scrollIntoView({ block: 'start', behavior: 'smooth' }));
  };

  return (
    <nav className={`exi-lista${colapsada ? ' exi-lista--colapsada' : ''}`} aria-label="Indicadores"
      style={{ '--familia': colorDe(ex.indicadorElegido) }}>
      <button type="button" className="exi-colapsar" onClick={() => setColapsada(c => !c)}
        aria-label={colapsada ? 'Expandir la lista' : 'Colapsar la lista'}>
        <IconoChevronIzquierda style={{ transform: colapsada ? 'rotate(180deg)' : 'none' }} />
      </button>

      {!colapsada && (
        <>
          <p className="exi-lista-titulo"><IconoListaBarras tamano={12} /> Categorías</p>
          <div className="exi-filtro">
            <button type="button" aria-pressed={!soloFaltan} onClick={() => setSoloFaltan(false)}>Todos</button>
            <button type="button" aria-pressed={soloFaltan} onClick={() => setSoloFaltan(true)}>Faltan ({pendientes})</button>
          </div>
        </>
      )}

      {ex.categorias.map(({ categoria, nombreCategoria }) => {
        const todos = ex.indicadores.filter(i => i.categoria === categoria);
        const visibles = soloFaltan ? todos.filter(i => ex.faltantes[i.indicador]?.length) : todos;
        if (!visibles.length) return null;
        const alDia = todos.filter(i => !ex.faltantes[i.indicador]?.length).length;
        const abierta = !colapsada && abiertaAhora === categoria;
        const activa = ex.indicadorElegido?.categoria === categoria;
        const { icono } = todos[0];

        return (
          <section key={categoria} style={{ '--cc': colorDe(todos[0]) }}>
            <button type="button" className={`exi-cat${activa ? ' exi-cat--activa' : ''}`} aria-expanded={abierta}
              title={`${categoria} · ${nombreCategoria}`}
              onClick={() => {
                setColapsada(false);
                setCategoriaAbierta(abierta ? '' : categoria);
              }}>
              <span className="exi-cat-icono" aria-hidden>
                {icono ? <img src={icono} alt="" /> : <IconoCapas tamano={16} />}
              </span>
              {!colapsada && (
                <>
                  <span className="exi-cat-texto">
                    <strong>{categoria}</strong>
                    <small>{nombreCategoria}</small>
                  </span>
                  <span className="exi-cat-cuenta" title={`${alDia} de ${todos.length} al día`}>{alDia}/{todos.length}</span>
                  <IconoChevronAbajo tamano={10} className={`exi-cat-flecha${abierta ? ' exi-cat-flecha--abierta' : ''}`} />
                </>
              )}
            </button>

            {abierta && (
              <div className="exi-inds">
                {visibles.map(i => (
                  <button key={i.indicador} type="button" className="exi-item" title={i.titulo}
                    aria-current={ex.indicadorElegido?.indicador === i.indicador}
                    onClick={() => elegir(i.indicador)}>
                    <IconoTendencia tamano={14} />
                    <strong>{i.indicador}</strong>
                    <span className={ex.faltantes[i.indicador]?.length ? 'exi-falta' : 'exi-ok'}>
                      {textoFaltan(ex.faltantes[i.indicador] ?? [])}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </section>
        );
      })}
    </nav>
  );
};

export default ListaIndicadoresExtractor;
