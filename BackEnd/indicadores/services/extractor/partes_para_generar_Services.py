"""
Con que partes se calcula un mes del Extractor: el definitivo solo usa lo definitivo; el previo de
una semana lo completa con lo de los archivos que se subieron antes de que cerrara su mes.
Usado en: services/extractor/generar_*_Services.py, services/extractor/rellenar_meses_siguientes_Services.py,
          services/extractor/mes_anualizado_censo_Services.py, services/censo_dm/recalcular_censo_dm_Services.py
"""
from datos.bd_ciae.extractor_Datos import leer_partes
from datos.bd_ciae.previo_extractor_Datos import leer_previos


def semana_del_previo(indicador: str, anio: int, mes_nombre: str, archivo: str) -> int | None:
    """La semana con que se subio ese archivo; None si no es un previo (es el definitivo o no se ha subido)."""
    return leer_previos(indicador, anio).get(mes_nombre, {}).get(archivo, {}).get("Semana")


##--------------------------------------

def partes_para_generar(indicador: str, anio: int, mes_nombre: str, semana: int | None) -> dict[int, dict]:
    """
    {año: {mes: {lado: conteo}}} del año del mes y del anterior (los anualizados suman 12 meses).
    Del mes que se calcula solo entran los previos de ESA semana: dividir la 4 entre la 3 daria un
    resultado falso.
    """
    partes = {anio_partes: leer_partes(indicador, anio_partes) for anio_partes in (anio - 1, anio)}

    if semana is None:
        return partes

    for anio_previo in (anio - 1, anio):
        for mes_previo, archivos in leer_previos(indicador, anio_previo).items():
            for previo in archivos.values():
                if (mes_previo, anio_previo) == (mes_nombre, anio) and previo["Semana"] != semana:
                    continue

                # Lo definitivo gana siempre: el previo solo llena lo que falta
                for parte in previo["Partes"]:
                    if parte["anio"] in partes:
                        partes[parte["anio"]].setdefault(parte["mes"], {}).setdefault(parte["lado"], parte["conteo"])

    return partes
