// propios
import { IconoChevronAbajo } from '@/components/icons';
import type { EstadoGenerarExtractor } from '@/features/generar-extractor/hooks/useGenerarExtractor';

/** Franja con el título, plataformas de donde salen los reportes, año y cuántos indicadores están al día. */
const CabeceraExtractor = ({ ex }: { ex: EstadoGenerarExtractor }) => {
  const alDia = ex.indicadores.filter(i => !ex.faltantes[i.indicador]?.length).length;
  const primero = Math.min(...ex.aniosDisponibles);
  const ultimo = Math.max(...ex.aniosDisponibles);
  const cerrados = ex.mesesCerrados;

  // Las plataformas salen del catálogo del backend: "InfoSalud / IFU" cuenta como InfoSalud.
  const plataformas = new Map<string, number>();
  ex.archivos.forEach(a => {
    const nombre = a.plataforma?.split(' / ')[0];
    if (nombre) plataformas.set(nombre, (plataformas.get(nombre) ?? 0) + 1);
  });

  return (
    <header className="exi-hero">
      <h1>Carga de archivos</h1>
      <ul className="exi-plataformas" aria-label="Plataformas">
        {[...plataformas].map(([nombre, total]) => (
          <li key={nombre} title={`${total} ${total === 1 ? 'reporte' : 'reportes'}`}><strong>{nombre}</strong> {total}</li>
        ))}
      </ul>

      <div className="exi-anio">
        <button type="button" aria-label="Año anterior" disabled={ex.anio <= primero} onClick={() => ex.cambiarAnio(ex.anio - 1)}>
          <IconoChevronAbajo tamano={18} className="exi-anio-antes" />
        </button>
        <strong aria-live="polite">{ex.anio}</strong>
        <button type="button" aria-label="Año siguiente" disabled={ex.anio >= ultimo} onClick={() => ex.cambiarAnio(ex.anio + 1)}>
          <IconoChevronAbajo tamano={18} className="exi-anio-despues" />
        </button>
      </div>

      {ex.hayEstado && ex.indicadores.length > 0 && (
        <p className="exi-resumen" title={cerrados.length
          ? `Sin meses pendientes de ${cerrados[0].toLowerCase()} a ${cerrados[cerrados.length - 1].toLowerCase()}`
          : 'Aún no hay meses cerrados'}>
          <strong>{alDia}/{ex.indicadores.length}</strong>
          <span>al día</span>
          <progress value={alDia} max={ex.indicadores.length} aria-label="Indicadores al día" />
        </p>
      )}
    </header>
  );
};

export default CabeceraExtractor;
