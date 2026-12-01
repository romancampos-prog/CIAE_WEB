"""
Revisa que un indicador editado se pueda guardar: la forma general (ficha, reporte, formula, semaforo)
y lo propio de cada fuente con los mismos modelos que usa el motor de extraccion. Regresa la lista de
errores en palabras sencillas; vacia = se puede guardar.
Usado en: edicion/services/indicadores/guardar_indicador_Services.py
"""
import re

from pydantic import ValidationError

from compartido.extraccion_excel.motor_extraccion_Services import MODELOS_DETALLE
from compartido.ftp_imss.catalogo_reportes_ftp_Datos import CARPETAS, codigo_base
from edicion.schemas.model.indicador_editable_Model import IndicadorEditable, IndicadorSinGenerar
from edicion.services.indicadores.validar_opciones_avanzadas_Services import errores_avanzados

MODOS_FTP = ("INTERSECCION_COLUMNA", "INTERSECCION_FILA", "ULTIMA_FILA")
FUENTES_DE_ARCHIVO = ("extractor", "xlsxWeb")
FUENTES_SIN_DETALLE = ("capturaWeb", "censoDM")
REPORTES_DEL_CATALOGO = {codigo for datos in CARPETAS.values() for codigo in datos["archivos"]}
LETRA_DE_COLUMNA = re.compile(r"^[A-Z]{1,3}$")


def _mensajes_de(error: ValidationError, donde: str) -> list[str]:
    return [f"{donde}: {'.'.join(str(p) for p in e['loc'])} — {e['msg']}" for e in error.errors()]


##--------------------------------------

def _letras_de(detalle: dict) -> list[str]:
    letras = list(detalle.get("columna_dato") or [])
    if detalle.get("columna"):
        letras.append(detalle["columna"])
    return letras


##--------------------------------------

def _errores_ftp(lado: str, bloque: dict, listas_del_indicador: set[str]) -> list[str]:
    """listas_del_indicador: nombres que pueden ir en lugar de una letra porque la columna cambia segun el mes."""
    reportes = bloque.get("archivo") or {}
    if not reportes:
        return [f"{lado}: falta elegir el reporte del FTP."]

    errores = []

    for codigo, detalle in reportes.items():
        donde = f"{lado} · {codigo}"
        if codigo_base(codigo) not in REPORTES_DEL_CATALOGO:
            errores.append(f"{donde}: el reporte no está en el catálogo del FTP.")
        if not str(detalle.get("hoja", "")).strip():
            errores.append(f"{donde}: falta la hoja.")
        modo = detalle.get("modoExtraccion")
        if modo not in MODOS_FTP:
            errores.append(f"{donde}: falta elegir qué renglón se toma.")
            continue
        try:
            MODELOS_DETALLE[modo].model_validate(detalle)
        except ValidationError as error:
            errores += _mensajes_de(error, donde)
        errores += [
            f"{donde}: «{letra}» no es una letra de columna."
            for letra in _letras_de(detalle) if not LETRA_DE_COLUMNA.match(str(letra)) and letra not in listas_del_indicador
        ]

    return errores


##--------------------------------------

def _columnas_por_mes(indicador: dict) -> set[str]:
    """Nombres que van en lugar de una letra porque la columna cambia segun el mes (CUPN 01: MESES_CIP01, POBLACION_CIP01)."""
    return {"MESES_CIP01", *(indicador.get("COLUMNAS_POR_MES") or {})} if indicador.get("MESES_CIP01") or indicador.get("COLUMNAS_POR_MES") else set()


##--------------------------------------

def _errores_archivo(lado: str, bloque: dict) -> list[str]:
    modo = bloque.get("modoExtraccion")
    if modo not in MODELOS_DETALLE:
        return [f"{lado}: falta elegir cómo se extrae del archivo."]

    errores = []
    try:
        MODELOS_DETALLE[modo].model_validate(bloque)
    except ValidationError as error:
        errores += _mensajes_de(error, lado)

    letras = list((bloque.get("filtroColumna") or {}).keys())
    errores += [f"{lado}: «{letra}» no es una letra de columna en las condiciones." for letra in letras if not LETRA_DE_COLUMNA.match(letra)]
    errores += errores_avanzados(lado, bloque)
    return errores


##--------------------------------------

def _errores_poblacion(lado: str, bloque: dict) -> list[str]:
    sexo = bloque.get("sexo") or {}
    if not sexo or not any(sexo.values()):
        return [f"{lado}: elige al menos un grupo de edad de la población."]
    return []


##--------------------------------------

def errores_del_indicador(indicador: dict, carpeta: str) -> list[str]:

    # 1. La forma general: ficha y periodicidad; si ya se genera, tambien reporte, formula y semaforo
    try:
        if carpeta == "sin_generar":
            IndicadorSinGenerar.model_validate(indicador)
            return []
        IndicadorEditable.model_validate(indicador)
    except ValidationError as error:
        return _mensajes_de(error, "Indicador")

    # 2. Cada lado segun de donde sale
    errores = []

    for lado in ("numerador", "denominador"):
        bloque = indicador["reporte"][lado]
        fuente = bloque.get("fuente")

        if fuente == "ftp":
            errores += _errores_ftp(lado, bloque, _columnas_por_mes(indicador))
        elif fuente in FUENTES_DE_ARCHIVO:
            errores += _errores_archivo(lado, bloque)
        elif fuente == "poblacionInfoSalud":
            errores += _errores_poblacion(lado, bloque)
        elif fuente not in FUENTES_SIN_DETALLE:
            errores.append(f"{lado}: falta elegir de dónde sale.")

    return errores
