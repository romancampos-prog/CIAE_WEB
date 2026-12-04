// react
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
// propios
import { edicionIndicadoresApi } from '@/api/edicion/edicionIndicadoresApi';
import { catalogosEdicionApi } from '@/api/edicion/catalogosEdicionApi';
import { mensajeDeError } from '@/api/cliente/mensajeDeError';
import type { BloqueIndicador } from '@/types/api/edicion/edicion';
import { copiaProfunda, indicadorNuevo, resumenDeCambios } from '@/features/edicion-indicadores/utils/edicionIndicador';

/** Lo que se está editando: un indicador que ya existe o uno nuevo (todavía no está en el mapeo). */
interface Edicion {
  clave: string;
  carpeta: string;
  esNuevo: boolean;
  original: BloqueIndicador | null;
  borrador: BloqueIndicador;
}

/**
 * Estado del editor de indicadores: la entrada con contraseña, la lista, el indicador abierto con su
 * borrador (lo que se va cambiando) y guardar / deshacer con contraseña.
 */
export function useEditorIndicadores() {
  const cliente = useQueryClient();
  const [accesoConfirmado, setAccesoConfirmado] = useState(false);
  const [edicion, setEdicion] = useState<Edicion | null>(null);
  const [abriendo, setAbriendo] = useState(false);
  const [errorAbrir, setErrorAbrir] = useState('');

  // 1. Entrar: la contraseña del admin otra vez
  const acceso = useMutation({
    mutationFn: edicionIndicadoresApi.confirmarAcceso,
    onSuccess: () => setAccesoConfirmado(true),
  });

  // 2. Lo que se lee del backend (solo después de entrar)
  const lista = useQuery({ queryKey: ['edicion', 'lista'], queryFn: edicionIndicadoresApi.listar, enabled: accesoConfirmado });
  const opciones = useQuery({ queryKey: ['edicion', 'opciones'], queryFn: catalogosEdicionApi.opciones, enabled: accesoConfirmado, staleTime: Infinity });
  const catalogoFtp = useQuery({ queryKey: ['edicion', 'reportes-ftp'], queryFn: catalogosEdicionApi.reportesFtp, enabled: accesoConfirmado });
  const historial = useQuery({
    queryKey: ['edicion', 'historial', edicion?.clave],
    queryFn: () => edicionIndicadoresApi.historial(edicion!.clave),
    enabled: accesoConfirmado && !!edicion && !edicion.esNuevo,
  });

  const abrir = async (clave: string) => {
    setAbriendo(true); setErrorAbrir('');
    try {
      const abierto = await edicionIndicadoresApi.abrir(clave);
      setEdicion({ clave, carpeta: abierto.carpeta, esNuevo: false, original: abierto.indicador, borrador: copiaProfunda(abierto.indicador) });
    } catch (error) {
      setErrorAbrir(mensajeDeError(error, `No pude abrir ${clave}.`));
    } finally {
      setAbriendo(false);
    }
  };

  const empezarNuevo = async (clave: string, carpeta: string, claveBase: string) => {
    setAbriendo(true); setErrorAbrir('');
    try {
      const base = claveBase ? (await edicionIndicadoresApi.abrir(claveBase)).indicador : null;
      const periodicidad = opciones.data?.periodicidades[0] ?? 'Mensual';
      setEdicion({ clave, carpeta, esNuevo: true, original: null, borrador: indicadorNuevo(clave, base, periodicidad) });
    } catch (error) {
      setErrorAbrir(mensajeDeError(error, 'No pude preparar el indicador nuevo.'));
    } finally {
      setAbriendo(false);
    }
  };

  /** Cambia el borrador con una receta que lo modifica (se trabaja sobre una copia). */
  const editar = (receta: (borrador: BloqueIndicador) => void) =>
    setEdicion(actual => {
      if (!actual) return actual;
      const borrador = copiaProfunda(actual.borrador);
      receta(borrador);
      return { ...actual, borrador };
    });

  const cambios = edicion ? resumenDeCambios(edicion.original ?? {}, edicion.borrador) : [];

  // 3. Guardar (o crear) con contraseña
  const guardado = useMutation({
    mutationFn: (password: string) => edicion!.esNuevo
      ? edicionIndicadoresApi.crear(edicion!.clave, edicion!.carpeta, edicion!.borrador, password)
      : edicionIndicadoresApi.guardar(edicion!.clave, edicion!.borrador, password),
    onSuccess: async () => {
      setEdicion(actual => actual && { ...actual, esNuevo: false, original: copiaProfunda(actual.borrador) });
      cliente.invalidateQueries({ queryKey: ['edicion'] });
      // Al crear, el backend completa campos (nombre de archivo, dónde se muestra): se abre lo guardado
      if (edicion?.esNuevo) await abrir(edicion.clave);
    },
  });

  // 4. Deshacer un cambio del historial (vuelve a como estaba antes)
  const deshacer = useMutation({
    mutationFn: ({ version, password }: { version: string; password: string }) => edicionIndicadoresApi.deshacerCambio(edicion!.clave, version, password),
    onSuccess: async () => {
      cliente.invalidateQueries({ queryKey: ['edicion'] });
      if (edicion) await abrir(edicion.clave);
    },
  });

  return {
    accesoConfirmado, acceso,
    lista, opciones, catalogoFtp, historial,
    edicion, abriendo, errorAbrir, abrir, empezarNuevo, cerrar: () => setEdicion(null),
    editar, cambios,
    descartar: () => setEdicion(actual => actual && (actual.esNuevo ? null : { ...actual, borrador: copiaProfunda(actual.original!) })),
    guardado, deshacer,
  };
}

export type EstadoEditorIndicadores = ReturnType<typeof useEditorIndicadores>;
