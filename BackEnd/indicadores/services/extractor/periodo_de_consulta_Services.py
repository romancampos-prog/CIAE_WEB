"""
Las fechas que hay que consultar para bajar el archivo de un mes, si el archivo sale de una
consulta por fechas (INDOQC): del diaInicial del mes anterior al diaFinal del mes
(Enero 2026 = "26/12/2025 al 25/01/2026"). Lo dice 'periodo' en catalogos/archivos_extractor.json.
Usado en: services/extractor/estado_archivos_Services.py, services/extractor/validar_periodo_portada_Services.py
"""
from datetime import date

from shared.MESES import MESES_ESTANDAR, mes_desplazado


def fechas_del_periodo(periodo: dict, anio: int, mes_nombre: str) -> tuple[date, date]:
    mes_anterior, anio_anterior = mes_desplazado(mes_nombre, anio, -1)
    inicial = date(anio_anterior, MESES_ESTANDAR.index(mes_anterior) + 1, periodo["diaInicial"])
    final = date(anio, MESES_ESTANDAR.index(mes_nombre) + 1, periodo["diaFinal"])

    return inicial, final


##--------------------------------------

def periodo_de_consulta(periodo: dict | None, anio: int, mes_nombre: str) -> str | None:
    if not periodo:
        return None

    inicial, final = fechas_del_periodo(periodo, anio, mes_nombre)
    return f"{inicial:%d/%m/%Y} al {final:%d/%m/%Y}"
