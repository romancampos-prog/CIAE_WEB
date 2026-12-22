// propios
import type { DatosAlertasSiscep, DatosCanal, RegistroCaso, TipoMapa } from '@/types/api/dengue/reportes';
import type { SeccionAlertaSiscep } from '@/types/pantallas/dengue';

/**
 * Calcula los KPIs del canal endémico a partir de los datos de la API.
 */
export function calcularKpisCanal(datos: DatosCanal) {
  // Las semanas que todavía no pasan llegan en null: no suman ni cuentan
  const casos        = datos.casos_actual.map(c => c ?? 0);
  const totalCasos   = casos.reduce((a, b) => a + b, 0);
  const picoCasos    = Math.max(0, ...casos);
  const picaSemana   = datos.semanas[casos.indexOf(picoCasos)];
  const semsAlerta   = datos.alertas.length;
  const semsConDatos = casos.filter(c => c > 0).length;
  return { totalCasos, picoCasos, picaSemana, semsAlerta, semsConDatos };
}

/**
 * Calcula los KPIs de la página de alertas SisCep.
 */
export function calcularKpisAlertas(datos: DatosAlertasSiscep, secciones: SeccionAlertaSiscep[]) {
  const totalRegistros   = secciones.reduce((s, { clave }) => s + (datos[clave]?.length || 0), 0);
  const seccionesActivas = secciones.filter(({ clave }) => (datos[clave]?.length || 0) > 0).length;
  const prioritarias     = datos.graves_sin_muestra?.length || 0;
  return { totalRegistros, seccionesActivas, prioritarias };
}

/**
 * Agrupa un array de registros de duplicados por la clave `METODO`.
 * Regresa el conteo por método.
 */
export function agruparPorMetodo(registros: RegistroCaso[]): Record<string, number> {
  return registros.reduce<Record<string, number>>((acc, r) => {
    const metodo = String(r.METODO);
    acc[metodo] = (acc[metodo] || 0) + 1;
    return acc;
  }, {});
}

const TEMAS_MAPA = {
  residencia: {
    insignia:  'Mapa por residencia',
    etiqueta:  'Casos por Residencia',
    subtitulo: 'municipio donde vive el paciente',
    colorTema: 'var(--epi-verde)',
    bgTema:    'rgba(var(--primario-rgb),0.07)',
    bordeTema: 'rgba(var(--primario-rgb),0.18)',
  },
  unidad: {
    insignia:  'Mapa por unidad',
    etiqueta:  'Casos por Unidad',
    subtitulo: 'municipio de la unidad que notificó',
    colorTema: 'var(--epi-dorado)',
    bgTema:    'rgba(var(--oro-rgb),0.07)',
    bordeTema: 'rgba(var(--oro-rgb),0.18)',
  },
  confirmados: {
    insignia:  'Mapa de confirmados',
    etiqueta:  'Casos Confirmados',
    subtitulo: 'distribución por municipio',
    colorTema: 'var(--epi-guinda)',
    bgTema:    'rgba(var(--tinto-rgb),0.07)',
    bordeTema: 'rgba(var(--tinto-rgb),0.18)',
  },
};

/**
 * Devuelve los valores de tema (textos, color, fondo, borde) según el tipo de mapa.
 * Un tipo desconocido en la URL cae en el de residencia.
 */
export function getTemaMapa(tipo: TipoMapa) {
  return TEMAS_MAPA[tipo] ?? TEMAS_MAPA.residencia;
}
