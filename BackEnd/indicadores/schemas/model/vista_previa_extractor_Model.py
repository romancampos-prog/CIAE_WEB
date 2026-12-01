"""
Lo que responde la vista previa de un archivo del Extractor (POST /Indicadores/extractor/vista-previa):
que trae el archivo, sin guardar nada, junto a lo que ya estaba guardado y al mes anterior.
Usado en: services/extractor/vista_previa_extractor_Services.py
"""
from pydantic import BaseModel


class PeriodoDelArchivo(BaseModel):
    """El mes/año que dicen las columnas de periodo del propio archivo y que parte de las filas lo trae."""
    mes:        int
    anio:       int
    porcentaje: float


class ConteoUnidadVistaPrevia(BaseModel):
    """
    Una unidad (o el total): lo que trae el archivo, lo que se va a reemplazar (None si ese mes no
    se habia subido) y el mes anterior (None si no esta). alerta = cambio fuerte contra el mes anterior.
    """
    unidad:      str
    archivo:     int
    guardado:    int | None = None
    mesAnterior: int | None = None
    alerta:      bool = False


class LadoVistaPrevia(BaseModel):
    """Un lado (numerador o denominador) de un indicador que sale de este archivo."""
    indicador:       str
    lado:            str
    filasQueCuentan: int | None = None
    fueraDeCatalogo: int | None = None   # pasan los filtros pero su unidad no es del catalogo (otra delegacion, vacia)
    sinFecha:        int | None = None   # solo los que se acomodan por una fecha de la fila
    unidades:        list[ConteoUnidadVistaPrevia] = []
    total:           ConteoUnidadVistaPrevia | None = None
    alertas:         int = 0
    error:           str | None = None   # lo que haria fallar a Generar con este archivo


class VistaPreviaExtractor(BaseModel):
    archivo:         str
    nombreArchivo:   str
    anio:            int
    mes:             str
    mesAnterior:     str
    reglaAlerta:     str                  # cuando se marca un cambio fuerte, para la leyenda
    filasLeidas:     int | None = None
    periodo:         PeriodoDelArchivo | None = None
    periodoCoincide: bool | None = None   # None = el archivo no trae columnas de periodo: no se pudo revisar
    yaSubido:        bool = False
    errorArchivo:    str | None = None    # ninguna hoja trae las columnas: no hay nada que mostrar
    lados:           list[LadoVistaPrevia] = []
