"""
El IFU no dice de que mes es: solo trae en la portada la fecha en que se corto ("Fecha de
corte: 19 Noviembre 2026"), que cae despues de terminar su mes (hasta 72 dias despues en 2026;
mayo y junio traen la misma, asi que no identifica el mes exacto). Se rechaza la que no cabe
en 'mesesMaximos'. El nombre del archivo nunca decide.
Usado en: services/extractor/subir_archivo_extractor_Services.py
"""
import re
from datetime import date, timedelta

from fastapi import HTTPException

from datos.excel_subido.lector_excel_Datos import LectorExcel
from shared.MESES import MESES_ESTANDAR, mes_desplazado


def _fecha_de_corte(renglon: str | None) -> date | None:
    partes = re.search(r"(\d{1,2})\s+(?:de\s+)?([A-Za-z]+)\s+(?:de\s+|del\s+)?(\d{4})", renglon or "")

    if not partes or partes[2].capitalize() not in MESES_ESTANDAR:
        return None

    return date(int(partes[3]), MESES_ESTANDAR.index(partes[2].capitalize()) + 1, int(partes[1]))


##--------------------------------------

def _primer_dia(mes_nombre: str, anio: int, meses_despues: int) -> date:
    mes, anio_mes = mes_desplazado(mes_nombre, anio, meses_despues)
    return date(anio_mes, MESES_ESTANDAR.index(mes) + 1, 1)


##--------------------------------------

def validar_fecha_de_corte(lector: LectorExcel, regla: dict, anio: int, mes_nombre: str) -> None:
    # 1. La fecha de corte que trae la portada
    corte = _fecha_de_corte(lector.renglon_con_texto(regla["texto"]))

    if corte is None:
        raise HTTPException(422, f"No se encontró el renglón '{regla['texto']}: día mes año' en el archivo: "
                                 "sube el IFU como se descarga, sin quitarle la portada.")

    # 2. Tiene que caer despues de terminar el mes elegido y antes del limite
    desde = _primer_dia(mes_nombre, anio, 1)
    hasta = _primer_dia(mes_nombre, anio, 1 + regla["mesesMaximos"]) - timedelta(days=1)

    if not desde <= corte <= hasta:
        raise HTTPException(422, f"El archivo tiene fecha de corte {corte:%d/%m/%Y} y el de {mes_nombre} {anio} "
                                 f"debe tenerla entre el {desde:%d/%m/%Y} y el {hasta:%d/%m/%Y}: es de otro mes.")
