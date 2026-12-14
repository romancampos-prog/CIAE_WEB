"""
El mapeo de un indicador de INDOQC y sus unidades ({clave presupuestal: nombre}, en el orden en
que se capturan). Rechaza los indicadores que no son de este modulo.
Usado en: services/indoqc/*
"""
from fastapi import HTTPException

from datos.lectura_mapeo.mapeo_indicadores_Datos import bloque_mapeo
from datos.lectura_mapeo.mapeo_por_modulo_Datos import cargar_indicador_indoqc
from schemas.model.mapeo_indoqc_Model import IndicadorIndoqcMapeo
from shared.UNIDADES import CATALOGOS_UNIDADES


def mapeo_y_unidades(indicador: str) -> tuple[IndicadorIndoqcMapeo, dict[str, str]]:
    """(mapeo, {clave: nombre}) de un indicador de INDOQC; 404 si no existe o es de otro modulo."""
    bloque = bloque_mapeo(indicador)

    if bloque is None or bloque["modulo"] != "indoqc":
        raise HTTPException(status_code=404, detail=f"{indicador} no se captura en INDOQC")

    mapeo = cargar_indicador_indoqc(indicador)
    catalogo = CATALOGOS_UNIDADES.get(mapeo.reporte.catalogoUnidades)

    if catalogo is None:
        raise HTTPException(status_code=500, detail=f"El catalogo '{mapeo.reporte.catalogoUnidades}' de {indicador} no existe")

    return mapeo, catalogo
