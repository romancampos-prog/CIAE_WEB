// react
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
// propios
import { edicionAccionesApi } from '@/api/edicion/edicionAccionesApi';
import type { NuevaClaveAccion, NuevaColumnaAccion } from '@/types/api/edicion/acciones';

/**
 * Apartado de Acciones del editor: la extracción elegida (con sus claves y columnas), su historial,
 * y las únicas tres cosas que se pueden hacer: traer una clave nueva, guardar una columna nueva o deshacer.
 */
export function useEditorAcciones() {
  const cliente = useQueryClient();
  const [elegida, setElegida] = useState('');
  const [aviso, setAviso] = useState('');

  // 1. Las extracciones y la elegida (la primera si no se ha escogido)
  const lista = useQuery({ queryKey: ['edicion', 'acciones'], queryFn: edicionAccionesApi.listar });
  const extraccion = elegida || lista.data?.[0] || '';
  const datos = useQuery({ queryKey: ['edicion', 'acciones', extraccion], queryFn: () => edicionAccionesApi.abrir(extraccion), enabled: !!extraccion });
  const historial = useQuery({ queryKey: ['edicion', 'acciones', extraccion, 'historial'], queryFn: () => edicionAccionesApi.historial(extraccion), enabled: !!extraccion });

  // 2. Tras cualquier cambio: volver a leer y dejar el mensaje del backend a la vista
  const alTerminar = (mensaje: string) => {
    setAviso(mensaje);
    cliente.invalidateQueries({ queryKey: ['edicion', 'acciones', extraccion] });
  };

  const agregarClave = useMutation({
    mutationFn: (nueva: Omit<NuevaClaveAccion, 'extraccion'>) => edicionAccionesApi.agregarClave({ ...nueva, extraccion }),
    onSuccess: respuesta => alTerminar(respuesta.message),
  });
  const agregarColumna = useMutation({
    mutationFn: (nueva: Omit<NuevaColumnaAccion, 'extraccion'>) => edicionAccionesApi.agregarColumna({ ...nueva, extraccion }),
    onSuccess: respuesta => alTerminar(respuesta.message),
  });
  const deshacer = useMutation({
    mutationFn: ({ version, password }: { version: string; password: string }) => edicionAccionesApi.deshacer(extraccion, version, password),
    onSuccess: respuesta => alTerminar(respuesta.message),
  });

  return { lista, extraccion, elegir: setElegida, datos, historial, agregarClave, agregarColumna, deshacer, aviso, quitarAviso: () => setAviso('') };
}

export type EstadoEditorAcciones = ReturnType<typeof useEditorAcciones>;
