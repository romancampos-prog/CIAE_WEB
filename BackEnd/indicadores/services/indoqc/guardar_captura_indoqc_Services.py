"""
Guardar la captura de un mes de INDOQC en BD_CIAE (sobrescribe el mes si ya existia). El mensual
acumulado no se guarda: la grafica y el Excel lo arman sumando los meses
(services/calculo/mensual_acumulado_Services.py).
Usado en: Controller/indoqc_Controller.py
"""
from fastapi import HTTPException

from compartido.auditoria_Services import registrar
from datos.bd_ciae.guardar_mes_Datos import guardar_mes_definitivo
from schemas.DTO.indoqc_ViewModel import GuardarCapturaIndoqcRequest
from services.indoqc.calcular_captura_indoqc_Services import calcular_captura
from shared.MESES import nombre_del_mes


def guardar_captura(usuario: str | None, solicitud: GuardarCapturaIndoqcRequest) -> tuple[str, dict]:
    """Endpoint de guardar la captura del mes; regresa (mensaje, datos)."""

    # 1. Validar: al menos una unidad con algo capturado
    if not any(v.numerador is not None or v.denominador is not None for v in solicitud.valores.values()):
        raise HTTPException(status_code=400, detail="No hay ningún valor capturado")

    # 2. Calculo y semaforo (valida tambien que las unidades sean del indicador)
    calculado = calcular_captura(solicitud.indicador, solicitud.mes, solicitud.valores)

    # 3. Guardado en BD_CIAE
    guardar_mes_definitivo(solicitud.indicador, solicitud.anio, solicitud.mes, calculado)

    # 4. Auditoria y respuesta
    mes_nombre = nombre_del_mes(solicitud.mes)
    registrar("CAPTURA_INDOQC", usuario=usuario or "-", detalle=f"{solicitud.indicador} anio={solicitud.anio} mes={solicitud.mes}")

    mensaje = f"{solicitud.indicador} de {mes_nombre} {solicitud.anio} guardado"
    return mensaje, {nombre: unidad.model_dump() for nombre, unidad in calculado.items()}
