"""
Lee solo los encabezados de un Excel de ejemplo que sube el admin en el editor (no se guarda en
ningun lado): por hoja, {letra: texto del encabezado} en el renglon indicado.
Usado en: edicion/services/catalogos/encabezados_ejemplo_Services.py
"""
import io

import pandas as pd
from openpyxl.utils import get_column_letter


def encabezados_por_hoja(contenido: bytes, fila_encabezado: int) -> dict[str, dict[str, str]]:
    hojas = pd.read_excel(io.BytesIO(contenido), sheet_name=None, header=None, nrows=fila_encabezado, dtype=str)
    resultado = {}

    for nombre, df in hojas.items():
        if len(df) < fila_encabezado:
            resultado[str(nombre)] = {}
            continue
        renglon = df.iloc[fila_encabezado - 1]
        resultado[str(nombre)] = {
            get_column_letter(posicion + 1): str(valor).strip()
            for posicion, valor in enumerate(renglon) if pd.notna(valor) and str(valor).strip()
        }

    return resultado
