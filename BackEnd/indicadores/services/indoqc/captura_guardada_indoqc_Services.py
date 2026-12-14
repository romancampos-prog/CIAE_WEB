"""
Lo que ya esta capturado de un indicador de INDOQC en un mes (para precargar la tabla y poder
corregirlo), las fechas a consultar en INDOQC y los meses del año que ya tienen captura.
Usado en: Controller/indoqc_Controller.py
"""
from datos.bd_ciae.historico_indicador_Datos import leer_historico_indicador, meses_con_datos
from services.indoqc.catalogo_indoqc_Services import mapeo_y_unidades
from services.indoqc.periodo_consulta_indoqc_Services import fechas_de_consulta
from shared.MESES import nombre_del_mes


def captura_del_mes(indicador: str, anio: str, mes: str) -> tuple[str, dict]:
    """Endpoint de la captura de un mes; regresa (mensaje, datos)."""

    # 1. Mapeo, unidades y las fechas que hay que poner en INDOQC
    mapeo, unidades = mapeo_y_unidades(indicador)
    fecha_inicial, fecha_final = fechas_de_consulta(mapeo.reporte.consultaIndoqc, anio, mes)

    # 2. Lo guardado ese mes, solo de las unidades del catalogo (sin TOTAL_OOAD: ese se calcula)
    guardado = leer_historico_indicador(indicador, anio).get("MESES", {}).get(nombre_del_mes(mes), {}).get("Reporte", {})
    valores = {
        nombre: {"numerador": guardado[nombre].get("numerador"), "denominador": guardado[nombre].get("denominador")}
        for nombre in unidades.values() if nombre in guardado
    }

    datos = {
        "fechaInicial":   fecha_inicial,
        "fechaFinal":     fecha_final,
        "guardado":       bool(guardado),
        "valores":        valores,
        "mesesGuardados": meses_con_datos(indicador, anio),
    }

    return ("Captura guardada encontrada" if guardado else "Mes sin capturar"), datos
