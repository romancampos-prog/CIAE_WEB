"""
Revisa que un indicador editado se pueda guardar: la forma general (ficha, reporte, formula, semaforo)
y lo propio de cada fuente con los mismos modelos que usa el motor de extraccion. Regresa la lista de
errores en palabras sencillas; vacia = se puede guardar.
El semaforo, las formulas y los valores de las condiciones se revisan en sus propios archivos validar_*.
Usado en: edicion/services/indicadores/guardar_indicador_Services.py
"""
import re

from pydantic import ValidationError

from compartido.extraccion_excel.motor_extraccion_Services import MODELOS_DETALLE
from compartido.ftp_imss.catalogo_reportes_ftp_Datos import CARPETAS, codigo_base
from edicion.schemas.model.indicador_editable_Model import IndicadorEditable, IndicadorSinGenerar
from edicion.services.indicadores.validar_condiciones_Services import errores_de_condiciones
from edicion.services.indicadores.validar_formulas_Services import errores_de_formula
from edicion.services.indicadores.validar_opciones_avanzadas_Services import errores_avanzados, letras_mal
from edicion.services.indicadores.validar_semaforo_Services import errores_del_semaforo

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

def _errores_de_posicion(donde: str, detalle: dict) -> list[str]:
    """Lo que el modelo deja pasar vacio: sin columna de busqueda se buscaria en la ultima columna de la hoja."""
    errores = []
    if detalle["modoExtraccion"] == "INTERSECCION_COLUMNA":
        if not str(detalle.get("columna", "")).strip():
            errores.append(f"{donde}: falta la columna donde se busca el renglón.")
        if not str(detalle.get("buscar", "")).strip():
            errores.append(f"{donde}: falta el texto que se busca.")
    if detalle["modoExtraccion"] == "INTERSECCION_FILA":
        filas = detalle.get("fila") or []
        if not filas or any(int(fila) < 1 for fila in filas):
            errores.append(f"{donde}: indica el número de renglón (del 1 en adelante).")
    if not detalle.get("columna_dato"):
        errores.append(f"{donde}: elige al menos una columna con el dato.")
    return errores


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
            continue
        errores += _errores_de_posicion(donde, detalle)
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

def _errores_columnas_por_mes(indicador: dict) -> list[str]:
    tablas = dict(indicador.get("COLUMNAS_POR_MES") or {})
    if indicador.get("MESES_CIP01"):
        tablas["MESES_CIP01"] = indicador["MESES_CIP01"]
    return [
        f"Columnas por mes · {nombre}: en el mes {mes}, «{letra}» no es una letra de columna."
        for nombre, tabla in tablas.items() for mes, letra in tabla.items() if not LETRA_DE_COLUMNA.match(str(letra))
    ]


##--------------------------------------

def _errores_archivo(lado: str, bloque: dict) -> list[str]:
    modo = bloque.get("modoExtraccion")
    if modo not in MODELOS_DETALLE:
        return [f"{lado}: falta elegir cómo se extrae del archivo."]

    errores = []
    try:
        MODELOS_DETALLE[modo].model_validate(bloque)
    except ValidationError as error:
        return _mensajes_de(error, lado)

    letras = list((bloque.get("filtroColumna") or {}).keys())
    errores += letras_mal(letras, f"{lado} · condiciones")
    if bloque.get("fuente") == "extractor" and not str(bloque.get("agrupacion", "")).strip():
        errores.append(f"{lado}: falta la columna de donde se toma la unidad.")
    errores += errores_avanzados(lado, bloque)
    errores += errores_de_condiciones(lado, bloque)
    return errores


##--------------------------------------

def _errores_poblacion(lado: str, bloque: dict) -> list[str]:
    sexo = bloque.get("sexo") or {}
    if not sexo or not all(sexo.values()):
        return [f"{lado}: elige al menos un grupo de edad de la población."]
    return []


##--------------------------------------

def _fuentes_de_la_formula(lado: str, bloque: dict) -> dict[str, int | None]:
    """Lo que la formula de ese lado puede usar: los reportes o grupos de poblacion con sus columnas;
    en lo demas (archivo, captura, censo) los conteos 'numerador'/'denominador'."""
    fuente = bloque.get("fuente")

    if fuente == "ftp":
        return {
            codigo: len(d.get("columna_dato") or []) * (len(d.get("fila") or []) if d.get("modoExtraccion") == "INTERSECCION_FILA" else 1)
            for codigo, d in (bloque.get("archivo") or {}).items()
        }
    if fuente == "poblacionInfoSalud":
        return {grupo: len(columnas) for grupo, columnas in (bloque.get("sexo") or {}).items()}

    return {"numerador": None, "denominador": None}


##--------------------------------------

def _errores_de_formulas(reporte: dict) -> list[str]:
    operacion = reporte["operacion"]
    errores = []

    for lado in ("numerador", "denominador"):
        errores += errores_de_formula(f"Fórmula del {lado}", operacion[lado], _fuentes_de_la_formula(lado, reporte[lado]))

    return errores + errores_de_formula("Fórmula del resultado", operacion["resultado"], {"numerador": None, "denominador": None})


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

    # 2. El semaforo
    errores = errores_del_semaforo(indicador["semaforo"])

    # 3. Cada lado segun de donde sale
    errores_de_lados = _errores_columnas_por_mes(indicador)

    for lado in ("numerador", "denominador"):
        bloque = indicador["reporte"][lado]
        fuente = bloque.get("fuente")

        if fuente == "ftp":
            errores_de_lados += _errores_ftp(lado, bloque, _columnas_por_mes(indicador))
        elif fuente in FUENTES_DE_ARCHIVO:
            errores_de_lados += _errores_archivo(lado, bloque)
        elif fuente == "poblacionInfoSalud":
            errores_de_lados += _errores_poblacion(lado, bloque)
        elif fuente not in FUENTES_SIN_DETALLE:
            errores_de_lados.append(f"{lado}: falta elegir de dónde sale.")

    # 4. Las formulas, solo si los lados estan completos (si no, no se sabe que pueden usar)
    if not errores_de_lados:
        errores_de_lados = _errores_de_formulas(indicador["reporte"])

    return errores + errores_de_lados
