"""
Un indicador tal como esta escrito en el mapeo, para abrirlo en el editor.
Usado en: edicion/Controller/edicion_indicadores_Controller.py
"""
from fastapi import HTTPException

from edicion.datos.mapeo.archivos_mapeo_Datos import leer_archivo_mapeo, ubicar_indicador


def indicador_para_editar(clave: str) -> tuple[str, dict]:

    # 1. En que carpeta y archivo vive
    ubicacion = ubicar_indicador(clave)
    if ubicacion is None:
        raise HTTPException(status_code=404, detail=f"{clave} no existe en el mapeo.")

    carpeta, ruta = ubicacion

    # 2. Su bloque completo, sin agregarle nada
    bloque = leer_archivo_mapeo(ruta)[clave]

    return f"{clave} listo para editar", {"clave": clave, "carpeta": carpeta, "archivo": ruta.name, "indicador": bloque}
