"""
Revisa que cada letra del mapeo siga teniendo el encabezado que se eligio en el editor ("nombresColumna":
{"CQ": "TOTAL / MUJERES 25 A 64 AÑOS"}): si el reporte cambio de formato y la columna se movio, se avisa
en vez de sacar el dato de otra columna.
Solo se compara la ultima parte del nombre (despues del ultimo " / "): las secciones de arriba son celdas
combinadas y al leer el .xls solo quedan en la primera columna de la combinacion.
Usado en: indicadores/services/ftp/extraer_reporte_ftp_Services.py
"""
import unicodedata

import pandas as pd

from compartido.extraccion_excel.columnas_excel import letra_a_numero

FILAS_DE_ENCABEZADO = 20


def _normalizar(texto) -> str:
    return " ".join(unicodedata.normalize("NFC", str(texto)).upper().split())


##--------------------------------------

def columnas_con_otro_encabezado(df: pd.DataFrame, nombres_columna: dict[str, str]) -> list[str]:
    """Una linea por letra cuyo encabezado ya no aparece en las primeras filas de esa columna; [] si todas coinciden."""

    distintas = []

    for letra, nombre in nombres_columna.items():
        esperado = _normalizar(str(nombre).split(" / ")[-1])
        posicion = letra_a_numero(letra)

        if not esperado:
            continue

        if posicion >= df.shape[1]:
            distintas.append(f"{letra}: el reporte ya no tiene esa columna (se esperaba «{esperado}»)")
            continue

        celdas = df.iloc[:FILAS_DE_ENCABEZADO, posicion].dropna().map(_normalizar)
        if esperado not in set(celdas):
            distintas.append(f"{letra}: se esperaba «{esperado}»")

    return distintas
