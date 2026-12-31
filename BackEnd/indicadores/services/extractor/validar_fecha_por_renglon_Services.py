"""
Los reportes del Extractor no traen portada: el mes y el año vienen repetidos en dos columnas y
cada renglon trae la fecha de su caso. Se revisa que el archivo diga de que mes es, que sea el
elegido y, si se sube como definitivo, que llegue al dia en que cierra el mes. Lo pide
'fechaPorRenglon' en catalogos/archivos_extractor.json.
Usado en: services/extractor/subir_archivo_extractor_Services.py
"""
from calendar import monthrange
from datetime import date

import pandas as pd
from fastapi import HTTPException
from openpyxl.utils import get_column_letter

from datos.excel_subido.lector_excel_Datos import HojaNoEncontrada, LectorExcel
from services.extractor.leer_archivo_extractor_Services import leer_fecha, validar_mes_anio_archivo
from shared.MESES import MESES_ESTANDAR


def _exigir_mes_y_anio(df: pd.DataFrame, columnas: dict, anio: int, mes_nombre: str) -> None:
    """Que las columnas de mes y año traigan un mes y un año (no vacias ni con otro dato)."""
    lugar = {dato: f"columna {get_column_letter(df.columns.get_loc(columna) + 1)} («{columna}»)" for dato, columna in columnas.items()}
    debe_decir = (f"El mes se lee en la {lugar['mes']} y el año en la {lugar['anio']}, desde la fila 2: "
                  f"deben decir {MESES_ESTANDAR.index(mes_nombre) + 1} y {anio}.")

    for dato, columna in columnas.items():
        valores = df[columna].dropna().astype(str).str.strip()
        valores = valores[valores != ""]

        if valores.empty:
            raise HTTPException(422, f"No tiene fecha, la {lugar[dato]} viene vacía. {debe_decir}")

        mas_comun = valores.mode().iloc[0]
        numero = pd.to_numeric(mas_comun, errors="coerce")
        minimo, maximo = (1, 12) if dato == "mes" else (2000, 2100)

        if not minimo <= numero <= maximo:   # NaN (texto) tampoco entra
            raise HTTPException(422, f"No tiene fecha, la {lugar[dato]} dice '{mas_comun}'. {debe_decir}")


##--------------------------------------

def _avisar_si_no_llega_al_cierre(df: pd.DataFrame, regla: dict, anio: int, mes_nombre: str) -> None:
    """409 si el ultimo caso es anterior al cierre: es un aviso, el usuario puede guardarlo de todos modos."""
    if regla["columna"] not in df.columns:
        return

    mes = MESES_ESTANDAR.index(mes_nombre) + 1
    cierre = date(anio, mes, min(regla["diaDeCierre"], monthrange(anio, mes)[1]))
    ultima = leer_fecha(df[regla["columna"]]).max()

    if pd.notna(ultima) and ultima.date() < cierre:
        raise HTTPException(409, f"Este archivo llega al {ultima:%d/%m/%Y} y {mes_nombre} {anio} cierra el {cierre:%d/%m/%Y}: "
                                 "parece que le faltan días. ¿Seguro que es el definitivo?")


##--------------------------------------

def validar_fecha_por_renglon(lector: LectorExcel, regla: dict, columnas: dict, anio: int, mes_nombre: str,
                              semana: int | None, guardar_incompleto: bool) -> None:
    # 1. La hoja que trae las columnas de mes y año
    try:
        df = lector.hoja_con_columnas({}, 1, list(columnas.values()))
    except HojaNoEncontrada:
        raise HTTPException(422, f"No tiene fecha: el archivo no trae las columnas «{columnas['mes']}» (mes) y «{columnas['anio']}» (año) "
                                 "en la fila 1. Revisa que sea el archivo correcto y que conserve sus encabezados.")

    # 2. Que digan un mes y un año, y que sean los elegidos
    en_la_hoja = {str(columna).strip().upper(): columna for columna in df.columns}
    columnas = {dato: en_la_hoja[columna.upper()] for dato, columna in columnas.items()}
    _exigir_mes_y_anio(df, columnas, anio, mes_nombre)
    validar_mes_anio_archivo(df, anio, mes_nombre, columnas)

    # 3. El definitivo tiene que llegar al cierre; el avance de una semana, no
    if semana is None and not guardar_incompleto:
        _avisar_si_no_llega_al_cierre(df, regla, anio, mes_nombre)
