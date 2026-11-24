// Endpoints de /edicion/catalogos (BackEnd/edicion/Controller/catalogos_edicion_Controller.py). Solo lectura, solo admin.

// propios
import api from '@/api/cliente/axiosClient';
import type { CatalogoReportesFtp, EncabezadosEjemplo, EncabezadosReporte, OpcionesEditor } from '@/types/api/edicion/edicion';
import type { RespuestaApi } from '@/types/api/respuestaApi';

export const catalogosEdicionApi = {
  async opciones(): Promise<OpcionesEditor> {
    const { data } = await api.get<RespuestaApi<OpcionesEditor>>('/edicion/catalogos/opciones');
    return data.data;
  },

  async reportesFtp(): Promise<CatalogoReportesFtp> {
    const { data } = await api.get<RespuestaApi<CatalogoReportesFtp>>('/edicion/catalogos/reportes-ftp');
    return data.data;
  },

  /** Encabezados guardados de un reporte del FTP por hoja ({letra: nombre}); vacío si no hay. */
  async encabezadosReporte(reporte: string): Promise<EncabezadosReporte> {
    const { data } = await api.get<RespuestaApi<EncabezadosReporte>>('/edicion/catalogos/encabezados', { params: { reporte } });
    return data.data;
  },

  /** Lee los encabezados de un Excel de ejemplo (no se guarda). */
  async encabezadosDeEjemplo(archivo: File, fila: number): Promise<EncabezadosEjemplo> {
    const formulario = new FormData();
    formulario.append('archivo', archivo);
    formulario.append('pesoArchivo', String(archivo.size));
    formulario.append('fila', String(fila));
    const { data } = await api.post<RespuestaApi<EncabezadosEjemplo>>('/edicion/catalogos/encabezados-ejemplo', formulario);
    return data.data;
  },
};
