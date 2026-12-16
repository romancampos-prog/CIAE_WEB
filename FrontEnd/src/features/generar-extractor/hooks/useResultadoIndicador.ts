// react
import { useQuery } from '@tanstack/react-query';
// propios
import { reportesApi } from '@/api/indicadores/reportesApi';

/** Lo guardado de un indicador en el año (para mostrar su cifra). Se refresca junto con el estado al subir. */
export function useResultadoIndicador(indicador: string, anio: number) {
  const consulta = useQuery({
    queryKey: ['extractor', 'estado', 'resultado', indicador, anio],
    queryFn: () => reportesApi.obtenerGrafica(indicador, String(anio)),
    retry: false,
  });
  const meses = consulta.data?.reporte?.MESES ?? {};
  return (mes: string) => meses[mes]?.Reporte.TOTAL_OOAD;
}
