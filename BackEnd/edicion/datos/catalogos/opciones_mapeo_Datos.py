"""
Catalogos del mapeo de indicadores que el editor ofrece como opciones: los grupos de edad y sexos de
la poblacion InfoSalud (mapeo/POBLACION.json) y los archivos del Extractor (catalogos/archivos_extractor.json).
Usado en: edicion/services/catalogos/opciones_edicion_Services.py
"""
import json

from edicion.datos.mapeo.archivos_mapeo_Datos import RUTA_MAPEO


def leer_mapeo_poblacion() -> dict:
    return json.loads((RUTA_MAPEO / "POBLACION.json").read_text(encoding="utf-8"))


##--------------------------------------

def leer_archivos_extractor() -> dict:
    return json.loads((RUTA_MAPEO / "catalogos" / "archivos_extractor.json").read_text(encoding="utf-8"))
