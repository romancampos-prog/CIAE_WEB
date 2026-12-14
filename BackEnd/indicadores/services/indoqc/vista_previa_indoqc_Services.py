"""
Vista previa de la captura de INDOQC: el resultado y el color de cada unidad mientras se
captura, sin guardar nada (asi el front no repite la formula ni el semaforo).
Usado en: Controller/indoqc_Controller.py
"""
from schemas.DTO.indoqc_ViewModel import GuardarCapturaIndoqcRequest
from services.indoqc.calcular_captura_indoqc_Services import calcular_captura


def vista_previa(solicitud: GuardarCapturaIndoqcRequest) -> tuple[str, dict]:
    """Endpoint de vista previa; regresa (mensaje, {unidad: {numerador, denominador, resultado, color}})."""
    calculado = calcular_captura(solicitud.indicador, solicitud.mes, solicitud.valores)
    return "Vista previa calculada", {nombre: unidad.model_dump() for nombre, unidad in calculado.items()}
