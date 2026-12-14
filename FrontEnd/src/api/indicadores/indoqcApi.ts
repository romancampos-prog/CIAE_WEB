// Endpoints de /Indicadores/indoqc (Controller/indoqc_Controller.py).

// propios
import api from '@/api/cliente/axiosClient';
import type {
  CapturaMesIndoqc, IndicadorGenerarIndoqc, ResultadoUnidadIndoqc, TablaPegadaIndoqc, ValoresUnidadIndoqc,
} from '@/types/api/indicadores/indoqc';
import type { RespuestaApi } from '@/types/api/respuestaApi';

type ValoresPorUnidad = Record<string, ValoresUnidadIndoqc>;

export const indoqcApi = {
  /** Indicadores que se capturan de INDOQ Central, con su reporte, columnas y unidades. */
  async listarIndicadores(): Promise<IndicadorGenerarIndoqc[]> {
    const { data } = await api.get<RespuestaApi<IndicadorGenerarIndoqc[] | null>>('/Indicadores/indoqc/indicadores');
    return data.data ?? [];
  },

  /** Lo guardado del mes (para precargar) y las fechas que hay que consultar en INDOQC. */
  async captura(indicador: string, anio: string, mes: string): Promise<CapturaMesIndoqc> {
    const { data } = await api.get<RespuestaApi<CapturaMesIndoqc>>('/Indicadores/indoqc/captura', { params: { indicador, anio, mes } });
    return data.data;
  },

  /** Resultado y color de lo capturado, sin guardar. */
  async vistaPrevia(indicador: string, anio: string, mes: string, valores: ValoresPorUnidad): Promise<Record<string, ResultadoUnidadIndoqc>> {
    const { data } = await api.post<RespuestaApi<Record<string, ResultadoUnidadIndoqc>>>('/Indicadores/indoqc/vista-previa', { indicador, anio, mes, valores });
    return data.data;
  },

  /** La tabla de INDOQC pegada -> valores por unidad (no guarda). */
  async leerTabla(indicador: string, texto: string): Promise<RespuestaApi<TablaPegadaIndoqc>> {
    const { data } = await api.post<RespuestaApi<TablaPegadaIndoqc>>('/Indicadores/indoqc/leer-tabla', { indicador, texto });
    return data;
  },

  /** Guarda el mes en BD_CIAE (si ya existía lo sobrescribe). */
  async guardar(indicador: string, anio: string, mes: string, valores: ValoresPorUnidad): Promise<RespuestaApi<Record<string, ResultadoUnidadIndoqc>>> {
    const { data } = await api.post<RespuestaApi<Record<string, ResultadoUnidadIndoqc>>>('/Indicadores/indoqc/guardar', { indicador, anio, mes, valores });
    return data;
  },
};
