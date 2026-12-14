"""
Resultado y semaforo de lo capturado de un mes de INDOQC (por unidad y TOTAL_OOAD), con la
formula y el semaforo del mapeo. Lo usan la vista previa (mientras se captura) y el guardado.
Usado en: services/indoqc/vista_previa_indoqc_Services.py, services/indoqc/guardar_captura_indoqc_Services.py
"""
from fastapi import HTTPException

from schemas.DTO.indoqc_ViewModel import ValoresUnidadIndoqc
from schemas.model.unidad_resultado_Model import UnidadSemaforizada
from services.calculo.resultado_unidades_Services import calcular_unidades
from services.indoqc.catalogo_indoqc_Services import mapeo_y_unidades
from services.semaforo.color_semaforo_Services import semaforizar_unidades


def calcular_captura(indicador: str, mes: str, valores: dict[str, ValoresUnidadIndoqc]) -> dict[str, UnidadSemaforizada]:
    """{unidad: valores capturados} -> {unidad: resultado semaforizado} + TOTAL_OOAD; 400 si llega una unidad que no es del catalogo."""

    # 1. Solo unidades del catalogo del indicador
    mapeo, unidades = mapeo_y_unidades(indicador)
    ajenas = [nombre for nombre in valores if nombre not in unidades.values()]

    if ajenas:
        raise HTTPException(status_code=400, detail=f"Unidades que no son de {indicador}: {', '.join(ajenas)}")

    # 2. Calculo: una unidad sin numerador o sin denominador queda Gris
    numerador = {nombre: v.numerador for nombre, v in valores.items() if v.numerador is not None}
    denominador = {nombre: v.denominador for nombre, v in valores.items() if v.denominador is not None}
    resultados = calcular_unidades(numerador, denominador, mapeo.reporte.operacion.resultado, unidades=list(unidades.values()))

    # 3. Semaforo del mapeo
    return semaforizar_unidades(resultados, mapeo.semaforo, mes)
