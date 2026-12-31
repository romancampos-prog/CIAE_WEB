"""
El Reporte de INDOCE dice en su portada de que fechas es ("26/12/2025 - 25/01/2026"): tienen que
ser las del mes elegido. Lo pide 'periodoEnPortada' en catalogos/archivos_extractor.json.
Usado en: services/extractor/subir_archivo_extractor_Services.py
"""
import re
from datetime import date, datetime

from fastapi import HTTPException

from datos.excel_subido.lector_excel_Datos import LectorExcel
from services.extractor.periodo_de_consulta_Services import fechas_del_periodo

_FECHA = r"\d{2}/\d{2}/\d{4}"
_PERIODO = rf"({_FECHA})\s*-\s*({_FECHA})"


def _periodo_de_la_portada(lector: LectorExcel) -> tuple[date, date] | None:
    celda = lector.celda_con_patron(_PERIODO)

    if celda is None:
        return None

    inicial, final = (datetime.strptime(fecha, "%d/%m/%Y").date() for fecha in re.fullmatch(_PERIODO, celda).groups())
    return inicial, final


##--------------------------------------

def validar_periodo_portada(lector: LectorExcel, periodo: dict, anio: int, mes_nombre: str, semana: int | None) -> None:
    # 1. Las fechas que trae la portada
    del_archivo = _periodo_de_la_portada(lector)

    if del_archivo is None:
        raise HTTPException(422, "No se encontró el periodo (dd/mm/aaaa - dd/mm/aaaa) en la portada del archivo: "
                                 "súbelo como se descarga, sin quitarle los primeros renglones.")

    # 2. Las que tocan al mes elegido; el avance de una semana puede terminar antes
    inicial, final = del_archivo
    inicial_del_mes, final_del_mes = fechas_del_periodo(periodo, anio, mes_nombre)
    termina_bien = final == final_del_mes if semana is None else inicial <= final <= final_del_mes

    if inicial != inicial_del_mes or not termina_bien:
        raise HTTPException(422, f"El archivo es del {inicial:%d/%m/%Y} al {final:%d/%m/%Y} y el de {mes_nombre} {anio} "
                                 f"debe ser del {inicial_del_mes:%d/%m/%Y} al {final_del_mes:%d/%m/%Y}.")
