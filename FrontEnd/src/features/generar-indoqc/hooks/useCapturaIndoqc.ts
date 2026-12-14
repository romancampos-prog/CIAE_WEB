// react
import { useMemo, useState } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
// propios
import { indoqcApi } from '@/api/indicadores/indoqcApi';
import { mensajeDeError } from '@/api/cliente/mensajeDeError';
import type { TablaPegadaIndoqc, ValoresUnidadIndoqc } from '@/types/api/indicadores/indoqc';
import { useValorRetrasado } from './useValorRetrasado';

const ANIOS_HACIA_ATRAS = 2;

export type CampoIndoqc = 'numerador' | 'denominador';

/** Lo que el usuario escribió en un periodo: {unidad: {campo: texto}} (solo lo que cambió). */
type Ediciones = Record<string, Partial<Record<CampoIndoqc, string>>>;

// Fijo (no `{}` en cada render): `valores` depende de él y la vista previa se pide cuando `valores` cambia.
const SIN_EDICIONES: Ediciones = {};

export interface AvisoIndoqc {
  tipo: 'exito' | 'error' | 'aviso';
  texto: string;
}

const texto = (valor: number | null | undefined) => (valor === null || valor === undefined ? '' : String(valor));
const numero = (valor: string): number | null => (valor.trim() === '' ? null : Number(valor));

/** Mes anterior al actual: lo normal es capturar el mes que ya cerró. */
const periodoInicial = () => {
  const hoy = new Date();
  const anterior = new Date(hoy.getFullYear(), hoy.getMonth() - 1, 1);
  return { anio: anterior.getFullYear(), mes: anterior.getMonth() + 1 };
};

/**
 * Captura de INDOQC: indicador + año + mes, lo guardado del mes (precargado), lo que se va
 * escribiendo o pegando, la vista previa calculada en el backend y el guardado.
 */
export function useCapturaIndoqc() {
  const clienteConsultas = useQueryClient();
  const inicial = periodoInicial();
  const anioActual = new Date().getFullYear();
  const aniosDisponibles = Array.from({ length: ANIOS_HACIA_ATRAS + 1 }, (_, i) => anioActual - i);

  const [indicadorElegido, setIndicadorElegido] = useState<string | null>(null);
  const [anio, setAnio] = useState(inicial.anio);
  const [mes, setMes]   = useState(inicial.mes);
  // Por periodo: al cambiar de mes se ve lo guardado de ese mes y lo escrito en otro no se pierde
  const [ediciones, setEdiciones] = useState<Record<string, Ediciones>>({});
  const [aviso, setAviso] = useState<AvisoIndoqc | null>(null);

  const indicadoresQ = useQuery({ queryKey: ['indoqc', 'indicadores'], queryFn: indoqcApi.listarIndicadores });
  const indicadores = indicadoresQ.data ?? [];
  const indicador = indicadores.find(i => i.indicador === indicadorElegido) ?? indicadores[0] ?? null;

  const mesTexto = String(mes).padStart(2, '0');
  const anioTexto = String(anio);
  const clavePeriodo = `${indicador?.indicador}|${anioTexto}|${mesTexto}`;

  const capturaQ = useQuery({
    queryKey: ['indoqc', 'captura', indicador?.indicador, anioTexto, mesTexto],
    queryFn: () => indoqcApi.captura(indicador!.indicador, anioTexto, mesTexto),
    enabled: !!indicador,
  });

  const edicionesDelPeriodo = ediciones[clavePeriodo] ?? SIN_EDICIONES;
  const hayCambios = Object.keys(edicionesDelPeriodo).length > 0;

  /** El texto que se ve en cada celda: lo escrito, o si no, lo guardado. */
  const valorDe = (unidad: string, campo: CampoIndoqc): string =>
    edicionesDelPeriodo[unidad]?.[campo] ?? texto(capturaQ.data?.valores[unidad]?.[campo]);

  const valores = useMemo(() => {
    const resultado: Record<string, ValoresUnidadIndoqc> = {};
    for (const { nombre } of indicador?.unidades ?? []) {
      const guardado = capturaQ.data?.valores[nombre];
      const escrito = edicionesDelPeriodo[nombre] ?? {};
      resultado[nombre] = {
        numerador:   escrito.numerador   !== undefined ? numero(escrito.numerador)   : guardado?.numerador   ?? null,
        denominador: escrito.denominador !== undefined ? numero(escrito.denominador) : guardado?.denominador ?? null,
      };
    }
    return resultado;
  }, [indicador, capturaQ.data, edicionesDelPeriodo]);

  const hayAlgo = Object.values(valores).some(v => v.numerador !== null || v.denominador !== null);

  const valoresRetrasados = useValorRetrasado(valores, 350);
  const vistaPreviaQ = useQuery({
    queryKey: ['indoqc', 'vistaPrevia', indicador?.indicador, anioTexto, mesTexto, valoresRetrasados],
    queryFn: () => indoqcApi.vistaPrevia(indicador!.indicador, anioTexto, mesTexto, valoresRetrasados),
    enabled: !!indicador && hayAlgo,
    placeholderData: keepPreviousData,
  });

  const escribir = (unidad: string, campo: CampoIndoqc, valor: string) => {
    if (!/^\d*$/.test(valor)) return;   // solo enteros: son conteos de pacientes
    setAviso(null);
    setEdiciones(previas => ({
      ...previas,
      [clavePeriodo]: { ...previas[clavePeriodo], [unidad]: { ...previas[clavePeriodo]?.[unidad], [campo]: valor } },
    }));
  };

  const descartarCambios = () => {
    setAviso(null);
    setEdiciones(({ [clavePeriodo]: _descartado, ...resto }) => resto);
  };

  const guardarM = useMutation({
    mutationFn: () => indoqcApi.guardar(indicador!.indicador, anioTexto, mesTexto, valores),
    onSuccess: async respuesta => {
      setEdiciones(({ [clavePeriodo]: _guardado, ...resto }) => resto);
      setAviso({ tipo: 'exito', texto: respuesta.message });
      await clienteConsultas.invalidateQueries({ queryKey: ['indoqc', 'captura'] });
    },
    onError: error => setAviso({ tipo: 'error', texto: mensajeDeError(error, 'No se pudo guardar la captura') }),
  });

  const pegarM = useMutation({
    mutationFn: (textoPegado: string) => indoqcApi.leerTabla(indicador!.indicador, textoPegado),
    onSuccess: respuesta => {
      const tabla: TablaPegadaIndoqc = respuesta.data;
      const leidas: Ediciones = {};
      for (const [unidad, v] of Object.entries(tabla.valores)) {
        leidas[unidad] = { numerador: texto(v.numerador), denominador: texto(v.denominador) };
      }
      setEdiciones(previas => ({ ...previas, [clavePeriodo]: { ...previas[clavePeriodo], ...leidas } }));

      const notas = [
        tabla.faltantes.length ? `No venían en la tabla: ${tabla.faltantes.join(', ')}.` : '',
        tabla.noReconocidas.length ? `Claves con datos que no son de ${indicador?.indicador}: ${tabla.noReconocidas.join(', ')}.` : '',
      ].filter(Boolean);
      setAviso({
        tipo: notas.length ? 'aviso' : 'exito',
        texto: `${respuesta.message}. Revisa los valores y guarda.${notas.length ? ' ' + notas.join(' ') : ''}`,
      });
    },
    onError: error => setAviso({ tipo: 'error', texto: mensajeDeError(error, 'No se pudo leer la tabla pegada') }),
  });

  const cambiarPeriodo = (nuevoAnio: number, nuevoMes: number) => {
    setAviso(null);
    setAnio(nuevoAnio);
    setMes(nuevoMes);
  };

  return {
    indicadores, indicador, elegirIndicador: setIndicadorElegido,
    anio, mes, aniosDisponibles, cambiarPeriodo,
    captura: capturaQ.data ?? null,
    cargandoCaptura: capturaQ.isLoading,
    errorCarga: indicadoresQ.isError ? 'No se pudieron cargar los indicadores de INDOQC.'
              : capturaQ.isError ? mensajeDeError(capturaQ.error, 'No se pudo leer la captura del mes.') : '',
    valorDe, escribir, hayCambios, hayAlgo, descartarCambios,
    vistaPrevia: hayAlgo ? vistaPreviaQ.data ?? null : null,
    calculando: vistaPreviaQ.isFetching,
    guardar: () => guardarM.mutate(), guardando: guardarM.isPending,
    pegarTabla: (textoPegado: string) => pegarM.mutate(textoPegado), leyendoTabla: pegarM.isPending,
    aviso,
  };
}

export type EstadoCapturaIndoqc = ReturnType<typeof useCapturaIndoqc>;
