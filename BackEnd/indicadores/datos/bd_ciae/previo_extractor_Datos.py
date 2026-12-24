"""
EXTRACTOR_PREVIOS: lo que dejo cada archivo del Extractor que se subio antes de que cerrara su mes
(la semana que eligio quien lo subio y sus conteos). Va aparte de EXTRACTOR_PARTES para que un
previo nunca cuente como definitivo; al llegar el definitivo de ese archivo se borra.
  {mes: {archivo: {"Semana": 3, "Partes": [{"anio", "mes", "lado", "conteo"}]}}}
"Partes" va vacio en los mensuales de un solo archivo: su resultado ya queda en el SEMANAL.
Usado en: services/extractor/*
"""
from datos.bd_ciae.archivos_bd_ciae_Datos import escribir_json, leer_json_para_actualizar, ruta_extractor


def leer_previos(indicador: str, anio: int) -> dict:
    return leer_json_para_actualizar(ruta_extractor("EXTRACTOR_PREVIOS", indicador, anio), {})


##--------------------------------------

def guardar_previo(indicador: str, anio: int, mes_nombre: str, archivo: str, semana: int, partes: list[dict]) -> None:
    """Guarda (o reemplaza) lo de ese archivo: la semana 4 sustituye a la 3."""
    previos = leer_previos(indicador, anio)
    previos.setdefault(mes_nombre, {})[archivo] = {"Semana": semana, "Partes": partes}
    escribir_json(ruta_extractor("EXTRACTOR_PREVIOS", indicador, anio), previos)


##--------------------------------------

def borrar_previo(indicador: str, anio: int, mes_nombre: str, archivo: str) -> None:
    """Quita lo de ese archivo; si ya no queda ningun previo, borra el JSON."""
    previos = leer_previos(indicador, anio)

    if archivo not in previos.get(mes_nombre, {}):
        return

    del previos[mes_nombre][archivo]

    if not previos[mes_nombre]:
        del previos[mes_nombre]

    ruta = ruta_extractor("EXTRACTOR_PREVIOS", indicador, anio)

    if previos:
        escribir_json(ruta, previos)
    else:
        ruta.unlink()
