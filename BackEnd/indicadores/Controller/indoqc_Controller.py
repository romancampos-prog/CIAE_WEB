"""
/Indicadores/indoqc: captura manual de los indicadores que salen de INDOQ Central (HOSP 08).
Se captura cada mes por unidad (o se pega la tabla de INDOQC); el mensual acumulado lo arman
la grafica y el Excel sumando meses.
"""
from fastapi import APIRouter, Depends

from auth.services.jwt_Services import solo_roles
from auth.services.roles_Services import GENERAN_INDICADORES, VEN_PAGINAS_GENERAR
from configs.response import ApiResponse
from schemas.DTO.indoqc_ViewModel import CapturaIndoqcRequest, GuardarCapturaIndoqcRequest, LeerTablaPegadaRequest
from services.indoqc.captura_guardada_indoqc_Services import captura_del_mes
from services.indoqc.guardar_captura_indoqc_Services import guardar_captura
from services.indoqc.leer_tabla_pegada_indoqc_Services import leer_tabla_pegada
from services.indoqc.pagina_generar_indoqc_Services import indicadores_para_generar
from services.indoqc.vista_previa_indoqc_Services import vista_previa

indoqcApi = APIRouter()



#Get Indicadores/indoqc/indicadores
@indoqcApi.get("/indicadores")
async def indicadores_indoqc(payload: dict = Depends(solo_roles(*VEN_PAGINAS_GENERAR))):
    return ApiResponse(success=True, message="Indicadores INDOQC obtenidos", data=indicadores_para_generar())


##--------------------------------------

#Get Indicadores/indoqc/captura?indicador=HOSP 08&anio=2026&mes=01  (lo guardado del mes y las fechas a consultar)
@indoqcApi.get("/captura")
async def captura(solicitud: CapturaIndoqcRequest = Depends(), payload: dict = Depends(solo_roles(*VEN_PAGINAS_GENERAR))):
    mensaje, datos = captura_del_mes(solicitud.indicador, solicitud.anio, solicitud.mes)
    return ApiResponse(success=True, message=mensaje, data=datos)


##--------------------------------------

#Post Indicadores/indoqc/vista-previa  (resultado y color de lo capturado, sin guardar)
@indoqcApi.post("/vista-previa")
async def calcular_vista_previa(solicitud: GuardarCapturaIndoqcRequest, payload: dict = Depends(solo_roles(*VEN_PAGINAS_GENERAR))):
    mensaje, datos = vista_previa(solicitud)
    return ApiResponse(success=True, message=mensaje, data=datos)


##--------------------------------------

#Post Indicadores/indoqc/leer-tabla  (la tabla de INDOQC pegada -> valores por unidad, sin guardar)
@indoqcApi.post("/leer-tabla")
async def leer_tabla(solicitud: LeerTablaPegadaRequest, payload: dict = Depends(solo_roles(*GENERAN_INDICADORES))):
    mensaje, datos = leer_tabla_pegada(solicitud.indicador, solicitud.texto)
    return ApiResponse(success=True, message=mensaje, data=datos)


##--------------------------------------

#Post Indicadores/indoqc/guardar  (guarda el mes en BD_CIAE; si ya existia lo sobrescribe)
@indoqcApi.post("/guardar")
async def guardar(solicitud: GuardarCapturaIndoqcRequest, payload: dict = Depends(solo_roles(*GENERAN_INDICADORES))):
    mensaje, datos = guardar_captura(payload.get("sub"), solicitud)
    return ApiResponse(success=True, message=mensaje, data=datos)
