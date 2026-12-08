"""
FTP: errores de extraccion (por tipo, con las unidades y rutas afectadas) y lo que regresa
generar un indicador o una categoria.
Usado en: services/ftp/*
"""
from typing import NamedTuple

from pydantic import BaseModel, Field

from schemas.model.unidad_resultado_Model import UnidadSemaforizada


class DescargaUnidad(NamedTuple):
    """Lo que se bajo del FTP para un reporte en una unidad: el archivo, o por que no se pudo."""
    carpeta:   str
    contenido: bytes | None = None
    duplicado: bool = False
    id_error:  str | None = None
    mensaje:   str | None = None


# Descargas de una generacion, por (reporte, año, mes, semana): si otro indicador pide el mismo
# reporte no se vuelve a bajar. Vive solo lo que dura la peticion.
DescargasFTP = dict[tuple[str, str, str, int | None], dict[str, DescargaUnidad]]


##--------------------------------------


class RutaAfectada(BaseModel):
    reportes: list[str]
    ruta:     str


##--------------------------------------

class ErrorExtraccion(BaseModel):
    """Un tipo de error (ej. RUTA_INVALIDA) con las unidades y rutas que lo tuvieron."""
    nombreError:      str
    descripcionError: str
    unidades:         dict[str, list[RutaAfectada]] = Field(default_factory=dict)


LogErrores = dict[str, ErrorExtraccion]


##--------------------------------------

class ResultadoGeneracion(BaseModel):
    """Lo que devuelve generar un indicador: ya calculado, semaforizado y guardado."""
    indicador:   str
    ano:         str
    mes:         str
    semana:      int | None = None
    unidades:    dict[str, UnidadSemaforizada]
    errores:     LogErrores = Field(default_factory=dict)


##--------------------------------------

class ResultadoCategoria(BaseModel):
    """Generar todos los indicadores de una categoria: cuales salieron, cuales no y las restricciones juntas."""
    completados:   list[str]
    errores:       dict[str, str | LogErrores] = Field(default_factory=dict)
    restricciones: LogErrores = Field(default_factory=dict)
