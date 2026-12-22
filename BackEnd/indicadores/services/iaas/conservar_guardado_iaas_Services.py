"""
Al volver a generar un mes de IAAS, lo ya guardado de cada unidad manda sobre lo recien capturado:
generar solo llena lo que falta.
Usado en: services/iaas/generar_mes_iaas_Services.py
"""
from schemas.model.unidad_resultado_Model import UnidadSemaforizada
from services.calculo.resultado_unidades_Services import CLAVE_TOTAL


def conservar_guardado(guardado: dict[str, UnidadSemaforizada], numerador: dict, denominador: dict) -> tuple[dict, dict]:
    """{unidad: valor} de numerador y denominador con lo guardado encima de lo capturado."""
    numerador, denominador = dict(numerador), dict(denominador)

    for unidad, dato in guardado.items():
        if unidad == CLAVE_TOTAL:
            continue
        if dato.numerador is not None:
            numerador[unidad] = dato.numerador
        if dato.denominador is not None:
            denominador[unidad] = dato.denominador

    return numerador, denominador
