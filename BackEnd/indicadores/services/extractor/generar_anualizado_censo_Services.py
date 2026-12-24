"""
Subir el SUI-13 de un mes para un indicador anualizado con el Censo DM de denominador (DM 05):
cada caso se guarda en el mes de su fecha de ingreso, y se genera el mes y los 11 siguientes
cuya ventana ya este completa (el archivo entra en las 12 ventanas que lo incluyen). El previo de
una semana solo genera el suyo.
Usado en: services/extractor/subir_archivo_extractor_Services.py
"""
from datos.excel_subido.lector_excel_Datos import LectorExcel
from schemas.model.mapeo_extractor_Model import IndicadorExtractorMapeo
from services.extractor.conteo_por_unidad_Services import contar_por_unidad_y_mes_de_fecha
from services.extractor.generar_mensual_Services import resultado_pendiente
from services.extractor.guardar_partes_Services import guardar_partes
from services.extractor.mes_anualizado_censo_Services import generar_mes_anualizado_censo
from services.extractor.partes_para_generar_Services import semana_del_previo
from shared.MESES import mes_desplazado, texto_del_mes


def _generar_meses_siguientes(indicador: str, mapeo: IndicadorExtractorMapeo, anio: int, mes_nombre: str, archivo: str) -> list[str]:
    """Los 11 meses cuya ventana incluye al archivo (el que solo tiene previo se rehace como previo)."""
    generados = []

    for k in range(1, 12):
        mes, anio_mes = mes_desplazado(mes_nombre, anio, k)
        semana = semana_del_previo(indicador, anio_mes, mes, archivo)
        resultado, _ = generar_mes_anualizado_censo(indicador, mapeo, anio_mes, mes, semana)
        if resultado:
            generados.append(texto_del_mes(mes, anio_mes, semana))

    return generados


##--------------------------------------

def procesar_anualizado_con_censo(indicador: str, mapeo: IndicadorExtractorMapeo, anio: int, mes_nombre: str,
                                   lector: LectorExcel, archivo: str, semana: int | None = None) -> dict:

    # 1. Conteo del archivo por mes de ingreso, guardado como la parte "numerador" del mes del archivo
    conteo = contar_por_unidad_y_mes_de_fecha(lector, mapeo.reporte.numerador.model_dump(), anio, mes_nombre)
    guardar_partes(indicador, anio, mes_nombre, archivo, [{"anio": anio, "mes": mes_nombre, "lado": "numerador", "conteo": conteo}], semana)

    # 2. Este mes y, si ya es el definitivo, los 11 siguientes que lo llevan en su ventana
    resultado, aviso = generar_mes_anualizado_censo(indicador, mapeo, anio, mes_nombre, semana)
    otros = _generar_meses_siguientes(indicador, mapeo, anio, mes_nombre, archivo) if semana is None else []

    # 3. Respuesta
    tambien = f" También quedó generado {', '.join(otros)}." if otros else ""

    if resultado:
        inicio = mes_desplazado(mes_nombre, anio, -11)
        return {**resultado, "detalle": f"Ingresos de {inicio[0]} {inicio[1]} a {mes_nombre} {anio}.{tambien}"}

    return resultado_pendiente(indicador, anio, mes_nombre, {}, f"Se guardó {mes_nombre} {anio}. Para reportarlo {aviso}{tambien}")
