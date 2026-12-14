"""
Peticiones de los endpoints de /Indicadores/indoqc.
Usado en: Controller/indoqc_Controller.py
"""
from typing import Annotated

from pydantic import BaseModel, Field, StringConstraints

from schemas.DTO.comun_ViewModel import TextoObligatorio

Anio = Annotated[str, StringConstraints(pattern=r"^\d{4}$")]
Mes  = Annotated[str, StringConstraints(pattern=r"^(0[1-9]|1[0-2])$")]


class ValoresUnidadIndoqc(BaseModel):
    """None = sin capturar (la unidad queda Gris); 0 es un cero real."""
    numerador:   int | None = Field(default=None, ge=0)
    denominador: int | None = Field(default=None, ge=0)


##--------------------------------------

class CapturaIndoqcRequest(BaseModel):
    indicador: TextoObligatorio
    anio:      Anio
    mes:       Mes


##--------------------------------------

class GuardarCapturaIndoqcRequest(CapturaIndoqcRequest):
    valores: dict[str, ValoresUnidadIndoqc]        # {nombre de la unidad: valores}


##--------------------------------------

class MesesGuardadosIndoqcRequest(BaseModel):
    indicador: TextoObligatorio
    anio:      Anio


##--------------------------------------

class LeerTablaPegadaRequest(BaseModel):
    indicador: TextoObligatorio
    texto:     TextoObligatorio                    # la tabla de INDOQC copiada del navegador (con encabezados)
