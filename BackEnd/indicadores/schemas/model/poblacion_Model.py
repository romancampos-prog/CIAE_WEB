"""
Poblacion: resultado de cargar el Excel nacional y del recalculo de lo que depende de ella.
Usado en: services/poblacion/*
"""
from pydantic import BaseModel, Field


class ErrorCeldaPoblacion(BaseModel):
    unidad:  str
    grupo:   str
    columna: str


##--------------------------------------

class ResultadoCargaPoblacion(BaseModel):
    nombre:              str
    nombre_sin_ext:      str
    unidades:            int
    no_encontradas:      list[str] = Field(default_factory=list)
    extras:              list[str] = Field(default_factory=list)
    celdas_vacias:       int = 0
    errores_datos:       list[ErrorCeldaPoblacion] = Field(default_factory=list)
    alias_sugeridos:     dict[str, str] = Field(default_factory=dict)
    # Mes/año del titulo del reporte (fila 7: "..., Julio 2026."): en ese año se guarda.
    mes_detectado:       str
    anio_detectado:      int


##--------------------------------------

class IndicadorRecalculado(BaseModel):
    indicador: str
    meses:     int
    detalle:   str


##--------------------------------------

class CorteExtractorRecalculado(BaseModel):
    indicador: str
    corte:     str  # ej. "Diciembre 2026"


##--------------------------------------

class ResultadoRecalculoPoblacion(BaseModel):
    total:            int
    recalculados:     list[IndicadorRecalculado] = Field(default_factory=list)
    errores:          list[str] = Field(default_factory=list)
    # Cortes de Extractor (EH 03/DM 04) ya generados que se refrescaron con la poblacion nueva.
    cortes_extractor: list[CorteExtractorRecalculado] = Field(default_factory=list)
