"""
Requests del editor (indicadores y Acciones). Toda accion que cambia el mapeo trae la contraseña del admin.
Usado en: edicion/Controller/*
"""
from pydantic import BaseModel, Field


class AccesoEdicionRequest(BaseModel):
    password: str = Field(min_length=1)


##--------------------------------------

class GuardarIndicadorRequest(BaseModel):
    """El bloque completo del indicador tal como queda en el mapeo."""

    indicador: dict
    password:  str = Field(min_length=1)


##--------------------------------------

class CrearIndicadorRequest(BaseModel):
    """Indicador nuevo: su clave ("DM 07") y la carpeta/modulo donde vive (ftp, iaas, extractor, sin_generar)."""

    clave:     str = Field(min_length=3, max_length=40)
    carpeta:   str
    indicador: dict
    password:  str = Field(min_length=1)


##--------------------------------------

class ProbarIndicadorRequest(BaseModel):
    """Lo editado (sin guardar) y el mes con que se prueba; carpeta solo para un indicador nuevo. No pide contraseña: no cambia nada."""

    indicador: dict
    carpeta:   str | None = None
    ano:       int = Field(ge=2020, le=2100)
    mes:       int = Field(ge=1, le=12)


##--------------------------------------

class RestaurarVersionRequest(BaseModel):
    version:  str = Field(min_length=1, max_length=40)
    password: str = Field(min_length=1)


##--------------------------------------

class AgregarClaveAccionRequest(BaseModel):
    """Traer una clave nueva (ej. UP415) en un reporte de una extraccion de Acciones; el color es opcional."""

    extraccion: str = Field(min_length=1, max_length=60)
    reporte:    str = Field(min_length=1, max_length=20)
    clave:      str = Field(min_length=2, max_length=12)
    color:      str | None = Field(default=None, pattern=r"^#[0-9a-fA-F]{6}$")
    password:   str = Field(min_length=1)


##--------------------------------------

class AgregarColumnaAccionRequest(BaseModel):
    """Guardar una columna nueva del reporte: letra de Excel y su nombre; icono y etiqueta son opcionales."""

    extraccion: str = Field(min_length=1, max_length=60)
    reporte:    str = Field(min_length=1, max_length=20)
    letra:      str = Field(min_length=1, max_length=3)
    nombre:     str = Field(min_length=1, max_length=80)
    icono:      str | None = None
    etiqueta:   str | None = Field(default=None, max_length=40)
    password:   str = Field(min_length=1)


##--------------------------------------

class DeshacerAccionRequest(BaseModel):
    extraccion: str = Field(min_length=1, max_length=60)
    version:    str = Field(min_length=1, max_length=40)
    password:   str = Field(min_length=1)
