"""
Encabezados de un Excel de ejemplo que el admin arrastra en el editor, para elegir columnas de una
lista en lugar de escribirlas. Solo se leen; el archivo no se guarda.
Usado en: edicion/Controller/catalogos_edicion_Controller.py
"""
from fastapi import HTTPException

from compartido.validar_archivo_Services import validar_archivo_subido
from edicion.datos.catalogos.encabezados_excel_Datos import encabezados_por_hoja


def encabezados_de_ejemplo(nombre_archivo: str, contenido: bytes, peso: int, fila_encabezado: int) -> tuple[str, dict]:

    # 1. Que sea un Excel y pese lo que dijo el navegador
    validar_archivo_subido(contenido, peso, nombre_archivo, "Archivo de ejemplo")

    # 2. Encabezados de cada hoja en ese renglon
    try:
        hojas = encabezados_por_hoja(contenido, max(1, fila_encabezado))
    except Exception:
        raise HTTPException(status_code=422, detail="No pude leer ese archivo. Revisa que sea un Excel (.xlsx o .xls) sin contraseña.")

    total = sum(len(columnas) for columnas in hojas.values())
    return f"Leí {total} encabezados en {len(hojas)} hoja(s) de {nombre_archivo}", {"archivo": nombre_archivo, "fila": fila_encabezado, "hojas": hojas}
