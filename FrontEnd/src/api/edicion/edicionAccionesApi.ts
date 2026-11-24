// Endpoints de /edicion/acciones (BackEnd/edicion/Controller/edicion_acciones_Controller.py). Solo admin.

// propios
import api from '@/api/cliente/axiosClient';
import type { AccionesParaEditar, CambioDeAcciones, NuevaClaveAccion, NuevaColumnaAccion } from '@/types/api/edicion/acciones';
import type { VersionHistorial } from '@/types/api/edicion/edicion';
import type { RespuestaApi } from '@/types/api/respuestaApi';

export const edicionAccionesApi = {
  /** Nombres de las extracciones de Acciones (ej. "AccionesOC30"). */
  async listar(): Promise<string[]> {
    const { data } = await api.get<RespuestaApi<string[]>>('/edicion/acciones');
    return data.data;
  },

  async abrir(extraccion: string): Promise<AccionesParaEditar> {
    const { data } = await api.get<RespuestaApi<AccionesParaEditar>>('/edicion/acciones/una', { params: { extraccion } });
    return data.data;
  },

  async agregarClave(nueva: NuevaClaveAccion): Promise<RespuestaApi<CambioDeAcciones>> {
    const { data } = await api.post<RespuestaApi<CambioDeAcciones>>('/edicion/acciones/clave', nueva);
    return data;
  },

  async agregarColumna(nueva: NuevaColumnaAccion): Promise<RespuestaApi<CambioDeAcciones>> {
    const { data } = await api.post<RespuestaApi<CambioDeAcciones>>('/edicion/acciones/columna', nueva);
    return data;
  },

  async historial(extraccion: string): Promise<VersionHistorial[]> {
    const { data } = await api.get<RespuestaApi<VersionHistorial[]>>('/edicion/acciones/historial', { params: { extraccion } });
    return data.data;
  },

  async deshacer(extraccion: string, version: string, password: string): Promise<RespuestaApi<{ version: string }>> {
    const { data } = await api.post<RespuestaApi<{ version: string }>>('/edicion/acciones/deshacer', { extraccion, version, password });
    return data;
  },
};
