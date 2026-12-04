"""
Forma minima que debe tener un indicador para poder guardarse desde el editor. Lo propio de cada
fuente (reportes del FTP, filtros de un archivo, poblacion) lo revisa
edicion/services/indicadores/validar_indicador_Services.py con los modelos del motor de extraccion.
Lo demas del bloque (nombreArchivoFinal, mostrarGenerar, excel...) se conserva tal cual (extra="allow").
Usado en: edicion/services/indicadores/validar_indicador_Services.py
"""
from typing import Any

from pydantic import BaseModel, ConfigDict, Field, field_validator


class InformacionEditable(BaseModel):
    model_config = ConfigDict(extra="allow")

    titulo:   str = Field(min_length=1)
    objetivo: str   # puede ir vacio (IAAS 02-06), pero la ficha y las graficas piden que exista
    descNum:  str = Field(min_length=1)
    descDen:  str = Field(min_length=1)


##--------------------------------------

class OperacionEditable(BaseModel):
    model_config = ConfigDict(extra="allow")

    numerador:   str = Field(min_length=1)
    denominador: str = Field(min_length=1)
    resultado:   str = Field(min_length=1)


##--------------------------------------

class ReporteEditable(BaseModel):
    model_config = ConfigDict(extra="allow")

    numerador:   dict
    denominador: dict
    operacion:   OperacionEditable


##--------------------------------------

class IndicadorSinGenerar(BaseModel):
    """Los de sin_generar todavia no tienen reporte: solo se exige su ficha y periodicidad."""
    model_config = ConfigDict(extra="allow")

    periodicidad: str = Field(min_length=1)
    informacion:  InformacionEditable


##--------------------------------------

class IndicadorEditable(IndicadorSinGenerar):
    """
    semaforo: {nivel: regla} para todo el año, o {mes / tipo de unidad: {nivel: regla}} cuando cambia
    por mes (CACU 01) o por tipo de unidad (IAAS 01). Las reglas son texto (">= 2.3", "> 1.7 a < 2.3").
    """
    reporte:  ReporteEditable
    semaforo: dict[str, Any]

    @field_validator("semaforo")
    @classmethod
    def _reglas_de_texto(cls, semaforo: dict) -> dict:
        for grupo, valor in semaforo.items():
            reglas = valor if isinstance(valor, dict) else {grupo: valor}
            if any(regla is not None and not isinstance(regla, str) for regla in reglas.values()):
                raise ValueError(f"las reglas del semáforo ({grupo}) deben ser texto, ej. \">= 80\"")
        return semaforo
