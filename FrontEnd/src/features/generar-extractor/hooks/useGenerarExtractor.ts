// react
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
// propios
import type { ArchivoExtractor } from '@/types/api/indicadores/extractor';
import type { IndicadorExtractor, PanelSubida, ResultadoSubida, SemanaODefinitivo, UltimaSubida } from '@/types/pantallas/generarExtractor';
import { excelApi } from '@/api/indicadores/excelApi';
import { extractorApi } from '@/api/indicadores/extractorApi';
import { ftpApi } from '@/api/indicadores/ftpApi';
import { codigoDeError, mensajeDeError } from '@/api/cliente/mensajeDeError';
import { descargarB64, MESES_LARGOS_ARR, urlIcono } from '@/features/indicadores';
import { mesesFaltantes } from '@/features/generar-extractor/utils/estadoIndicador';

// Primer año con datos; del selector en adelante los años salen de la fecha (en 2027 aparece solo).
const PRIMER_ANIO = 2025;

// El backend no guardó el definitivo porque no llega al cierre del mes: espera que se confirme.
const PIDE_CONFIRMAR = 409;

/**
 * Generar Extractor: el año, los indicadores y el estado de sus archivos y cortes (del backend),
 * el panel para subir el archivo de un mes y las descargas de Excel.
 */
export function useGenerarExtractor() {
  const clienteConsultas = useQueryClient();
  const hoy = new Date();
  const anioActual = hoy.getFullYear();
  const aniosDisponibles = Array.from({ length: anioActual - PRIMER_ANIO + 1 }, (_, i) => anioActual - i);

  // En enero todavía no hay ningún mes cerrado del año: se abre el anterior.
  const [anio, setAnio]       = useState(hoy.getMonth() === 0 ? anioActual - 1 : anioActual);
  const [panel, setPanel]     = useState<PanelSubida | null>(null);
  const [archivoSeleccionado, setArchivoSeleccionado] = useState<File | null>(null);
  const [semanaElegida, setSemanaElegida] = useState<SemanaODefinitivo | null>(null);
  const [error, setError]     = useState('');
  // Lo que dijo el backend del archivo que no llega al cierre; con esto puesto, guardar es confirmar.
  const [avisoIncompleto, setAvisoIncompleto] = useState('');
  const [resultado, setResultado] = useState<ResultadoSubida | null>(null);
  // Clave del botón que muestra "Descargando…".
  const [descargando, setDescargando] = useState<string | null>(null);
  const [ultimaSubida, setUltimaSubida] = useState<UltimaSubida | null>(null);
  const [claveElegida, elegirIndicador] = useState<string | null>(null);

  useEffect(() => { document.title = 'Carga de archivos | CIAE'; }, []);

  // ── Lo que se lee del backend ──────────────────────────────────────────────

  // Qué indicadores maneja el Extractor y qué usa cada uno: todo del mapeo, vía backend.
  const indicadoresQ = useQuery({
    queryKey: ['extractor', 'indicadores'],
    queryFn: extractorApi.listarIndicadores,
    select: (lista): IndicadorExtractor[] => lista.map(i => ({ ...i, icono: urlIcono(i.imagen) })),
  });
  const indicadores = useMemo(() => indicadoresQ.data ?? [], [indicadoresQ.data]);
  const iconoDe = useMemo(() => Object.fromEntries(indicadores.map(i => [i.indicador, i.icono])), [indicadores]);
  // Las categorías salen de los indicadores que manda el backend, en su orden
  const categorias = useMemo(
    () => [...new Map(indicadores.map(i => [i.categoria, { categoria: i.categoria, nombreCategoria: i.nombreCategoria }])).values()],
    [indicadores],
  );

  const estadoQ = useQuery({
    queryKey: ['extractor', 'estado', anio, indicadores.map(i => i.indicador)],
    enabled: indicadores.length > 0,
    queryFn: async () => {
      const mensuales = indicadores.filter(i => i.tipo === 'mensual');
      // /estado-cortes responde por ventana de corte: Jul-Dic del año elegido viven en la
      // ventana "Junio del año siguiente", así que se piden los dos años.
      const [estadoArchivos, cortesAnio, cortesSiguiente, generados, previos] = await Promise.all([
        extractorApi.estadoArchivos(anio),
        extractorApi.estadoCortes(anio),
        extractorApi.estadoCortes(anio + 1),
        Promise.all(mensuales.map(i => ftpApi.mesesGenerados(i.indicador, String(anio)))),
        Promise.all(mensuales.map(i => ftpApi.semanasPrevias(i.indicador, String(anio)))),
      ]);
      return {
        archivos: estadoArchivos?.archivos ?? [],
        cortes: { ...(cortesSiguiente ?? {}), ...(cortesAnio ?? {}) },
        mesesGenerados: Object.fromEntries(mensuales.map((i, k) => [i.indicador, generados[k]])) as Record<string, string[]>,
        semanasPrevias: Object.fromEntries(mensuales.map((i, k) => [i.indicador, previos[k]])) as Record<string, Record<string, number>>,
      };
    },
  });
  const archivos: ArchivoExtractor[] = estadoQ.data?.archivos ?? [];
  const mesesGenerados = estadoQ.data?.mesesGenerados ?? {};
  const semanasPrevias = estadoQ.data?.semanasPrevias ?? {};

  const cortesDelAnio = useMemo(
    () => Object.entries(estadoQ.data?.cortes ?? {}).filter(([, v]) => v.anioCorte === anio),
    [estadoQ.data, anio],
  );

  const esFuturo = (mes: string) => anio > anioActual || (anio === anioActual && MESES_LARGOS_ARR.indexOf(mes) > hoy.getMonth());

  // Un mes cerrado ya terminó: es del que se puede pedir su reporte.
  const mesesCerrados = MESES_LARGOS_ARR.filter((_, i) => anio < anioActual || (anio === anioActual && i < hoy.getMonth()));
  const faltantes = Object.fromEntries(indicadores.map(i => [i.indicador, estadoQ.data
    ? mesesFaltantes(i, archivos.filter(a => a.indicadores.includes(i.indicador)), mesesGenerados[i.indicador] ?? [], mesesCerrados)
    : []]));
  // Al entrar se abre el primero que tenga algo pendiente.
  const indicadorElegido = indicadores.find(i => i.indicador === claveElegida)
    ?? indicadores.find(i => faltantes[i.indicador]?.length)
    ?? indicadores[0];

  // ── Panel de subida ────────────────────────────────────────────────────────

  const archivoDelPanel = panel ? archivos.find(a => a.archivo === panel.archivo) ?? null : null;
  const estadoDelPanel  = panel ? archivoDelPanel?.meses.find(m => m.mes === panel.mes) : undefined;

  // Un mes que no ha cerrado se sube por semana, mientras no tenga ya su definitivo.
  const pideSemana = !!panel && !!archivoDelPanel?.admitePrevio && !mesesCerrados.includes(panel.mes)
    && (estadoDelPanel?.estado === 'pendiente' || estadoDelPanel?.estado === 'previo');
  // null = falta elegirla: sin eso no se puede guardar.
  const semanaDelArchivo: SemanaODefinitivo | null = pideSemana ? semanaElegida : 'definitivo';
  const puedeGuardar = !!archivoSeleccionado && semanaDelArchivo !== null;

  const subida = useMutation({
    mutationFn: ({ panel: p, archivo, password, semana, guardarIncompleto }: { panel: PanelSubida; archivo: File; password: string; semana: number | null; guardarIncompleto: boolean }) =>
      extractorApi.subirArchivoMensual(anio, p.mes, archivo, p.prefijo, password, semana, guardarIncompleto),
    onMutate: () => { setError(''); setAvisoIncompleto(''); },
    onSuccess: (res, { panel: p, semana }) => {
      // Si todo salió bien la ventana se cierra sola (la casilla queda con su palomita);
      // solo se queda abierta cuando algo falló, para que se vea qué fue.
      if (Object.values(res.data).some(r => r.error)) {
        setResultado({ archivo: p.archivo, mes: p.mes, anio, porIndicador: res.data, mensaje: res.message });
      } else {
        setPanel(null);
      }
      setArchivoSeleccionado(null);
      const actualizados = Object.entries(res.data).filter(([, r]) => !r.error).map(([clave]) => clave);
      // Las subidas anteriores salen de la auditoría; un mes que ya estaba cargado cuenta como mínimo una.
      const antes = archivoDelPanel?.meses.find(m => m.mes === p.mes);
      const yaEstaba = antes?.estado === 'completo' || antes?.estado === 'parcial';
      // Un avance no cuenta como subida del mes, ni al subirlo ni cuando lo reemplaza el definitivo.
      const veces = semana !== null || antes?.estado === 'previo' ? 1 : Math.max(antes?.veces ?? 0, yaEstaba ? 1 : 0) + 1;
      setUltimaSubida(actualizados.length ? { archivo: p.archivo, mes: p.mes, indicadores: actualizados, semana, veces } : null);
      return clienteConsultas.invalidateQueries({ queryKey: ['extractor', 'estado'] });
    },
    onError: (e, { panel: p }) => {
      const mensaje = mensajeDeError(e, `Error al procesar el ${p.archivo}.`);
      if (codigoDeError(e) === PIDE_CONFIRMAR) setAvisoIncompleto(mensaje);
      else setError(mensaje);
    },
  });
  const subiendo = subida.isPending;

  const elegirSemana = (semana: SemanaODefinitivo | null) => {
    setSemanaElegida(semana);
    setAvisoIncompleto('');
  };

  const seleccionarArchivo = (archivo: File | null) => {
    setArchivoSeleccionado(archivo);
    elegirSemana(null);   // la semana es de ese archivo: con otro se vuelve a preguntar
  };

  // `ancla` es la casilla que se tocó: la ventana de subida aparece junto a ella.
  const abrir = (archivo: ArchivoExtractor, mes: string, ancla?: HTMLElement) => {
    setPanel({ archivo: archivo.archivo, prefijo: archivo.prefijoArchivo, mes, ancla });
    seleccionarArchivo(null);
    setResultado(null);
    setError('');
  };

  const cerrarPanel = useCallback(() => {
    if (subiendo) return;
    setPanel(null);
    setResultado(null);
    setArchivoSeleccionado(null);
    setError('');
  }, [subiendo]);

  useEffect(() => {
    if (!panel) return;
    const alPresionar = (e: KeyboardEvent) => { if (e.key === 'Escape') cerrarPanel(); };
    window.addEventListener('keydown', alPresionar);
    return () => window.removeEventListener('keydown', alPresionar);
  }, [panel, cerrarPanel]);

  const procesar = (password = '') => {
    if (!archivoSeleccionado || !panel || !puedeGuardar) return;
    subida.mutate({ panel, archivo: archivoSeleccionado, password, semana: semanaDelArchivo === 'definitivo' ? null : semanaDelArchivo, guardarIncompleto: !!avisoIncompleto });
  };

  const cambiarAnio = (a: number) => {
    setAnio(a);
    setUltimaSubida(null);
    setPanel(null);
    setResultado(null);
  };

  const descargar = async (clave: string, indicadoresExcel: string[], anioExcel: number, mes: string) => {
    setDescargando(clave);
    setError('');
    try {
      const res = await excelApi.descargar(indicadoresExcel, anioExcel, mes);
      descargarB64(res.archivo_b64, res.nombre_archivo);
    } catch (e) {
      setError(mensajeDeError(e, 'Error al descargar el reporte.'));
    } finally {
      setDescargando(null);
    }
  };

  return {
    anio, aniosDisponibles, cambiarAnio,
    indicadores, iconoDe,
    categorias, indicadorElegido, elegirIndicador, faltantes, mesesCerrados,
    // Sin la respuesta del backend no se sabe qué falta: no se puede decir "al día".
    consultando: indicadoresQ.isLoading || estadoQ.isLoading,
    hayEstado: !!estadoQ.data,
    errorEstado: estadoQ.isError,
    reintentar: () => { indicadoresQ.refetch(); estadoQ.refetch(); },
    ultimaSubida, cerrarAviso: () => setUltimaSubida(null),
    errorCarga: indicadoresQ.isError ? 'No se pudieron cargar los indicadores del Extractor.' : '',
    cargando: indicadoresQ.isLoading || estadoQ.isFetching,
    archivos, mesesGenerados, semanasPrevias, cortesDelAnio,
    esFuturo,
    panel, abrir, cerrarPanel,
    archivoDelPanel, estadoDelPanel,
    archivoSeleccionado, seleccionarArchivo,
    pideSemana, semanaDelArchivo, elegirSemana, puedeGuardar,
    subiendo, procesar,
    resultado, subirDeNuevo: () => setResultado(null),
    error, avisoIncompleto,
    descargando, descargar,
  };
}

export type EstadoGenerarExtractor = ReturnType<typeof useGenerarExtractor>;
