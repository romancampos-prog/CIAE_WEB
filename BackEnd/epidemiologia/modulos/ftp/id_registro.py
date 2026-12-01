"""
El id de un registro extraido (una fila del OC30), para guardarle su estatus y su estudio: sale de sus
propios datos, asi es el mismo en el previo y en el definitivo del mes. Dos filas identicas comparten estatus.
Solo entran las columnas de "columnasId" del mapeo (Unidad, fecha, NSS, agregado, nombre, clave): una
columna nueva que se traiga despues no cambia el id de nadie. Sin "columnasId" entran todas.
Usado en: services/ftp/consulta_extraccion_Services.py, estudios_acciones_Services.py,
          excel_extraccion_Services.py, sincronizar_estudios_Services.py
"""
import hashlib


def id_de_registro(fila: dict, columnas_id: list[str]) -> str:
    """Huella corta de los valores de la fila (en orden de columna, sin los campos internos "_...")."""

    entran = [c for c in sorted(fila) if not c.startswith("_") and (not columnas_id or c in columnas_id)]
    texto = "|".join(f"{columna}={fila[columna]}" for columna in entran)
    return hashlib.sha1(texto.encode("utf-8")).hexdigest()[:16]
