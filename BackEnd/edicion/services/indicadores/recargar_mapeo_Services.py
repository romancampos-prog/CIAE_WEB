"""
Despues de guardar, olvida lo que indicadores tenia en memoria del mapeo para que lo nuevo se use sin
reiniciar el backend (IAAS y las listas del Extractor se guardan al primer uso; el resto ya se relee
solo al cambiar el JSON).
Usado en: edicion/services/indicadores/{guardar,historial}_indicador_Services.py
"""
from datos.lectura_mapeo.mapeo_por_modulo_Datos import cargar_indicador_iaas
from services.extractor.catalogo_extractor_Services import (
    es_indicador_de_corte, indicadores_extractor, indicadores_extractor_de_corte,
)


def recargar_mapeo_en_memoria() -> None:
    for funcion in (cargar_indicador_iaas, indicadores_extractor, es_indicador_de_corte, indicadores_extractor_de_corte):
        funcion.cache_clear()
