"""
Revisa los valores de las condiciones de un Excel que se sube (Extractor o IAAS): una lista vacia, un
rango en blanco o un texto vacio pasan el modelo del motor pero truenan al generar o cuentan mal sin avisar.
Usado en: edicion/services/indicadores/validar_indicador_Services.py
"""


def _en_blanco(valor) -> bool:
    return valor is None or not str(valor).strip()


##--------------------------------------

def _es_numero(valor) -> bool:
    return isinstance(valor, (int, float)) and not isinstance(valor, bool)


##--------------------------------------

def _errores_del_valor(donde: str, tipo: str | None, filtro) -> list[str]:
    if tipo == "RANGO":
        if not (isinstance(filtro, list) and len(filtro) == 2 and all(_es_numero(v) for v in filtro)):
            return [f"{donde}: el rango lleva dos números (desde y hasta)."]
        if filtro[0] > filtro[1]:
            return [f"{donde}: el rango va al revés ({filtro[0]} es mayor que {filtro[1]})."]
        return []

    if tipo == "LISTA" and not isinstance(filtro, list):
        return [f"{donde}: falta la lista de valores."]

    valores = filtro if isinstance(filtro, list) else [filtro]
    if not valores or any(_en_blanco(v) for v in valores):
        return [f"{donde}: hay un valor vacío."]

    return []


##--------------------------------------

def _errores_de_columnas(donde: str, condiciones: dict) -> list[str]:
    errores = []
    for letra, condicion in condiciones.items():
        errores += _errores_del_valor(f"{donde} · columna {letra}", condicion.get("tipo"), condicion.get("filtro"))
    return errores


##--------------------------------------

def errores_de_condiciones(lado: str, bloque: dict) -> list[str]:
    condiciones  = bloque.get("filtroColumna") or {}
    alternativas = bloque.get("filtroAlternativas") or []
    grupos       = bloque.get("filtroGrupoColumnas") or []

    # 1. Un conteo sin condiciones contaria todas las filas del archivo
    if bloque.get("modoExtraccion") == "FILTRO_CONTEO" and not (condiciones or alternativas or grupos):
        return [f"{lado}: no tiene ninguna condición, contaría todas las filas del archivo."]

    # 2. El valor de cada condicion
    errores = _errores_de_columnas(lado, condiciones)
    errores += _errores_de_columnas(f"{lado} · unidad", bloque.get("columnaUnidad") or {})

    for numero, alternativa in enumerate(alternativas, start=1):
        errores += _errores_de_columnas(f"{lado} · alternativa {numero}", alternativa)
    for numero, grupo in enumerate(grupos, start=1):
        errores += _errores_del_valor(f"{lado} · grupo de columnas {numero}", grupo.get("tipo"), grupo.get("filtro"))

    return errores
