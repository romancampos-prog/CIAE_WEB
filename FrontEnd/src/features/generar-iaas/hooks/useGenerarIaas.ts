// react
import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
// propios
import type { DenominadoresCapturados } from '@/types/api/indicadores/iaas';
import { excelApi } from '@/api/indicadores/excelApi';
import { iaasApi } from '@/api/indicadores/iaasApi';
import { useRol } from '@/features/auth';
import { descargarB64 } from '@/features/indicadores';
import { usePeriodoIaas } from './usePeriodoIaas';

const INDICADOR_CON_EXCEL_GLOBAL = 'IAAS 01';

const esExcel = (archivo: File | undefined): archivo is File => !!archivo?.name.toLowerCase().endsWith('.xlsx');

export type AvanceUnidad = 'completa' | 'capturando' | 'parcial' | 'vacia';
type Punto = 'guardado' | 'nuevo' | 'falta';

/**
 * Generar IAAS: periodo, unidades e indicadores (del backend), lo capturado (Excel por unidad,
 * Excel global de IAAS 01 y denominadores de IAAS 02–06), las advertencias y errores, y la
 * generación del mes. Lo pendiente del mes alimenta el modal de unidades tardías.
 */
export function useGenerarIaas() {
  const clienteConsultas = useQueryClient();
  const { puedeGenIAAS } = useRol();
  const periodo = usePeriodoIaas();
  const { anio, mes } = periodo;
  const [descargando, setDescargando]       = useState(false);

  const [excelGlobal, setExcelGlobal]       = useState<File | null>(null);
  const [archivosUnidad, setArchivosUnidad] = useState<Record<string, File>>({});
  const [denominadores, setDenominadores]   = useState<DenominadoresCapturados>({});
  const [errorMensaje, setErrorMensaje]     = useState('');
  const [errorTrigger, setErrorTrigger]     = useState(0);
  const [errorLista, setErrorLista]         = useState<string[]>([]);
  const [errorListaTrigger, setErrorListaTrigger] = useState(0);
  const [modalTardia, setModalTardia]       = useState(false);

  useEffect(() => { document.title = 'IAAS — Nuevo reporte | CIAE'; }, []);

  // ── Lo que se lee del backend ──────────────────────────────────────────────

  const unidadesQ    = useQuery({ queryKey: ['iaas', 'unidades'], queryFn: iaasApi.listarUnidades });
  const indicadoresQ = useQuery({ queryKey: ['iaas', 'indicadores'], queryFn: iaasApi.listarIndicadores });
  const sesionQ      = useQuery({
    queryKey: ['iaas', 'estadoMes', anio, mes],
    queryFn: () => iaasApi.estadoDelMes(anio, mes),
  });

  const unidades          = unidadesQ.data ?? [];
  const todosIndicadores  = indicadoresQ.data ?? [];
  // IAAS 01 saca su denominador del Excel global; los demás se capturan por unidad.
  const indicadores       = todosIndicadores.filter(i => i.indicador !== INDICADOR_CON_EXCEL_GLOBAL);
  const infoIaas01        = todosIndicadores.find(i => i.indicador === INDICADOR_CON_EXCEL_GLOBAL) ?? null;
  const sesion            = sesionQ.data ?? null;
  const unidadesPendientes = sesion?.unidades_pendientes ?? [];

  // ── Lo ya guardado del mes ─────────────────────────────────────────────────

  const denominadorGuardado = (unidad: string, indicador: string) => sesion?.denominadores_guardados[unidad]?.[indicador] ?? null;
  // El Excel de la unidad alimenta los seis: está guardado cuando ninguno quedó sin numerador.
  const excelGuardado = (unidad: string) => todosIndicadores.length > 0
    && todosIndicadores.every(i => sesion?.numeradores_guardados[unidad]?.[i.indicador] != null);
  const excelGlobalGuardado = unidades.length > 0 && unidades.every(u => denominadorGuardado(u, INDICADOR_CON_EXCEL_GLOBAL) != null);

  // ── Captura ────────────────────────────────────────────────────────────────

  const mostrarError = (mensaje: string) => {
    setErrorMensaje(mensaje);
    setErrorTrigger(t => t + 1);
  };
  const revisarExcel = (archivo: File | undefined): archivo is File => {
    const nombre = archivo?.name;
    if (nombre && !esExcel(archivo)) mostrarError(`"${nombre}" no es un Excel .xlsx`);
    return esExcel(archivo);
  };

  const elegirExcelGlobal = (archivo: File | null | undefined) => {
    if (archivo === null) setExcelGlobal(null);
    else if (revisarExcel(archivo)) setExcelGlobal(archivo);
  };
  const elegirArchivoUnidad = (unidad: string, archivo: File | undefined) => {
    if (revisarExcel(archivo)) setArchivosUnidad(p => ({ ...p, [unidad]: archivo }));
  };
  const quitarArchivoUnidad = (unidad: string) => {
    setArchivosUnidad(p => {
      const siguientes = { ...p };
      delete siguientes[unidad];
      return siguientes;
    });
  };
  const capturarDenominador = (unidad: string, indicador: string, valor: string) => {
    setDenominadores(p => ({ ...p, [unidad]: { ...p[unidad], [indicador]: valor } }));
  };
  const denominadorDe = (unidad: string, indicador: string) => denominadores[unidad]?.[indicador] ?? '';

  /** Cuánto lleva una unidad: su Excel y los denominadores de IAAS 02–06. */
  const avanceUnidad = (unidad: string) => {
    const puntos: Punto[] = [
      excelGuardado(unidad) ? 'guardado' : archivosUnidad[unidad] ? 'nuevo' : 'falta',
      ...indicadores.map((d): Punto => denominadorGuardado(unidad, d.indicador) != null ? 'guardado' : denominadorDe(unidad, d.indicador) ? 'nuevo' : 'falta'),
    ];
    const faltan = puntos.filter(p => p === 'falta').length;
    const estado: AvanceUnidad = puntos.every(p => p === 'guardado') ? 'completa'
      : puntos.includes('nuevo') ? 'capturando'
      : puntos.includes('guardado') ? 'parcial' : 'vacia';
    return { estado, faltan, puntos };
  };
  const completos  = unidades.filter(u => avanceUnidad(u).estado === 'completa').length;
  const capturadas = unidades.filter(u => avanceUnidad(u).estado === 'capturando').length;
  const hayCaptura = !!excelGlobal || capturadas > 0;

  const limpiarCampos = () => {
    setExcelGlobal(null);
    setArchivosUnidad({});
    setDenominadores({});
  };

  // Lo capturado es de un mes: al cambiar de periodo se borra para no guardarlo en otro.
  const periodoConLimpieza = {
    ...periodo,
    cambiarAnio: (nuevo: string) => { limpiarCampos(); periodo.cambiarAnio(nuevo); },
    cambiarMes: (nuevo: string) => { limpiarCampos(); periodo.cambiarMes(nuevo); },
  };

  // ── Generar ────────────────────────────────────────────────────────────────

  /** Excel del año con lo que ya quedó guardado (sale de la BD). */
  const descargarExcel = async () => {
    setDescargando(true);
    try {
      const excel = await excelApi.descargar(todosIndicadores.map(d => d.indicador), anio);
      descargarB64(excel.archivo_b64, excel.nombre_archivo);
    } catch {
      mostrarError('No se pudo descargar el Excel.');
    } finally {
      setDescargando(false);
    }
  };

  const refrescarMes = () => clienteConsultas.invalidateQueries({ queryKey: ['iaas'] });

  // El backend espera todas las unidades × indicadores, aunque vayan vacíos.
  const denominadoresCompletosParaEnviar = (): DenominadoresCapturados => Object.fromEntries(
    unidades.map(u => [u, Object.fromEntries(indicadores.map(d => [d.indicador, denominadorDe(u, d.indicador)]))])
  );

  const generacion = useMutation({
    mutationFn: () => iaasApi.generar(anio, mes, archivosUnidad, denominadoresCompletosParaEnviar(), excelGlobal),
    onSuccess: (respuesta) => {
      if (respuesta.success) limpiarCampos();
      else mostrarError(respuesta.message || 'Error al guardar.');
      refrescarMes();
    },
    onError: (error) => {
      const respuesta = axios.isAxiosError(error) ? error.response : undefined;
      const detalle   = (respuesta?.data as { detail?: unknown } | undefined)?.detail ?? 'Error al guardar el reporte';
      if (Array.isArray(detalle)) {
        setErrorLista(detalle.map(String));
        setErrorListaTrigger(t => t + 1);
      } else {
        mostrarError(String(detalle));
      }
    },
  });

  const generar = () => { if (hayCaptura) generacion.mutate(); };

  return {
    periodo: periodoConLimpieza,
    puedeGenIAAS,
    cargando: unidadesQ.isLoading || indicadoresQ.isLoading || sesionQ.isLoading,
    unidades, indicadores, todosIndicadores, infoIaas01,
    sesion, unidadesPendientes,
    excelGlobal, elegirExcelGlobal, excelGlobalGuardado,
    archivosUnidad, elegirArchivoUnidad, quitarArchivoUnidad, excelGuardado,
    denominadorDe, capturarDenominador, denominadorGuardado,
    avanceUnidad, completos, capturadas, hayCaptura,
    generar, generando: generacion.isPending,
    descargarExcel, descargando,
    errorMensaje, errorTrigger, errorLista, errorListaTrigger,
    modalTardia,
    abrirModalTardia: () => setModalTardia(true),
    cerrarModalTardia: () => setModalTardia(false),
    alCompletarTardia: () => { descargarExcel(); refrescarMes(); },
  };
}

export type EstadoGenerarIaas = ReturnType<typeof useGenerarIaas>;
