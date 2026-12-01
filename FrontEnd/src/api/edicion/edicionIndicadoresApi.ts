// Endpoints de /edicion/indicadores (BackEnd/edicion/Controller/edicion_indicadores_Controller.py). Solo admin.

// propios
import api from '@/api/cliente/axiosClient';
import type {
  BloqueIndicador, IndicadorAbierto, ListaEdicion, ResultadoGuardado, ResultadoPrueba, VersionHistorial,
} from '@/types/api/edicion/edicion';
import type { RespuestaApi } from '@/types/api/respuestaApi';

export const edicionIndicadoresApi = {
  /** Confirma otra vez la contraseña del admin para entrar al editor. */
  async confirmarAcceso(password: string): Promise<void> {
    await api.post('/edicion/indicadores/acceso', { password });
  },

  async listar(): Promise<ListaEdicion> {
    const { data } = await api.get<RespuestaApi<ListaEdicion>>('/edicion/indicadores');
    return data.data;
  },

  async abrir(clave: string): Promise<IndicadorAbierto> {
    const { data } = await api.get<RespuestaApi<IndicadorAbierto>>('/edicion/indicadores/uno', { params: { clave } });
    return data.data;
  },

  async guardar(clave: string, indicador: BloqueIndicador, password: string): Promise<RespuestaApi<ResultadoGuardado>> {
    const { data } = await api.put<RespuestaApi<ResultadoGuardado>>('/edicion/indicadores/uno', { indicador, password }, { params: { clave } });
    return data;
  },

  async crear(clave: string, carpeta: string, indicador: BloqueIndicador, password: string): Promise<RespuestaApi<ResultadoGuardado>> {
    const { data } = await api.post<RespuestaApi<ResultadoGuardado>>('/edicion/indicadores', { clave, carpeta, indicador, password });
    return data;
  },

  async historial(clave: string): Promise<VersionHistorial[]> {
    const { data } = await api.get<RespuestaApi<VersionHistorial[]>>('/edicion/indicadores/historial', { params: { clave } });
    return data.data ?? [];
  },

  /** Corre lo editado (sin guardar) con un mes del FTP y lo pone junto a lo ya generado. Tarda lo que Generar. */
  async probar(clave: string, carpeta: string, indicador: BloqueIndicador, ano: number, mes: number): Promise<RespuestaApi<ResultadoPrueba>> {
    const { data } = await api.post<RespuestaApi<ResultadoPrueba>>('/edicion/indicadores/probar', { indicador, carpeta, ano, mes }, { params: { clave } });
    return data;
  },

  /** Deshace un cambio: el indicador vuelve a como estaba antes de esa versión. */
  async deshacerCambio(clave: string, version: string, password: string): Promise<RespuestaApi<ResultadoGuardado>> {
    const { data } = await api.post<RespuestaApi<ResultadoGuardado>>('/edicion/indicadores/restaurar', { version, password }, { params: { clave } });
    return data;
  },
};
