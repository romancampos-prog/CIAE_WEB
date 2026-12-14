"""
Mapeo de un indicador de INDOQC (mapeo/indoqc/): se captura a mano, por unidad, lo que muestra
el reporte de INDOQ Central (o se pega su tabla); aqui va de que reporte y columnas se toma.
Usado en: datos/lectura_mapeo/mapeo_por_modulo_Datos.py, services/indoqc/*
"""
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field

from schemas.model.ficha_indicador_Model import InformacionFicha, Operacion


class ConsultaIndoqc(BaseModel):
    """Como se consulta el reporte en INDOQ Central (se le muestra al usuario al capturar)."""
    menu:         str                              # opcion del menu de INDOQC donde esta el reporte
    tipoReporte:  str                              # "Oportunidad Intervenciones Quirúrgicas Realizadas"
    unidades:     str                              # opcion del filtro de unidades, ej. "0-Todas las unidades"
    diaInicial:   int = Field(ge=1, le=31)         # el periodo del mes va del diaInicial del mes anterior...
    diaFinal:     int = Field(ge=1, le=31)         # ...al diaFinal del mes
    columnaClave: str                              # columna con la clave presupuestal (para leer la tabla pegada)
    claveTotal:   str | None = None                # clave del renglon de totales de INDOQC (se ignora al leer)


##--------------------------------------

class ColumnaCapturada(BaseModel):
    fuente:  Literal["capturaWeb"]
    columna: str                                   # encabezado de la columna en INDOQC, ej. "[<=20]"


##--------------------------------------

class ReporteIndoqcMapeo(BaseModel):
    catalogoUnidades: str                          # catalogo de shared/UNIDADES.CATALOGOS_UNIDADES
    consultaIndoqc:   ConsultaIndoqc
    numerador:        ColumnaCapturada
    denominador:      ColumnaCapturada
    operacion:        Operacion


##--------------------------------------

class IndicadorIndoqcMapeo(BaseModel):
    model_config = ConfigDict(extra="ignore")

    nombreArchivoFinal: str
    reporte:            ReporteIndoqcMapeo
    semaforo:           dict[str, Any]
    informacion:        InformacionFicha
    periodicidad:       str | None = None
    mostrarGenerar:     bool = True
    mostrarGrafica:     bool = True
