"""
/edicion/indicadores: el editor del mapeo de indicadores. Solo admin; todo lo que cambia el mapeo
(y la entrada al editor) pide otra vez su contraseña.
"""
from fastapi import APIRouter, Depends

from auth.services.jwt_Services import solo_roles
from auth.services.roles_Services import EDITAN_MAPEO
from configs.response import ApiResponse
from edicion.schemas.DTO.edicion_ViewModel import (
    AccesoEdicionRequest, CrearIndicadorRequest, GuardarIndicadorRequest, ProbarIndicadorRequest, RestaurarVersionRequest,
)
from edicion.services.acceso.acceso_edicion_Services import confirmar_acceso
from edicion.services.indicadores.guardar_indicador_Services import crear_indicador, guardar_indicador
from edicion.services.indicadores.historial_indicador_Services import historial_de_indicador, restaurar_version
from edicion.services.indicadores.indicador_para_editar_Services import indicador_para_editar
from edicion.services.indicadores.lista_indicadores_edicion_Services import lista_para_editar
from edicion.services.indicadores.probar_indicador_Services import probar_indicador

edicionIndicadoresApi = APIRouter()


#Post edicion/indicadores/acceso  {password}
@edicionIndicadoresApi.post("/acceso")
def acceso(solicitud: AccesoEdicionRequest, usuario: dict = Depends(solo_roles(*EDITAN_MAPEO))):
    mensaje, datos = confirmar_acceso(usuario.get("sub"), solicitud.password)
    return ApiResponse(success=True, message=mensaje, data=datos)


##--------------------------------------

#Get edicion/indicadores
@edicionIndicadoresApi.get("")
def lista(usuario: dict = Depends(solo_roles(*EDITAN_MAPEO))):
    mensaje, datos = lista_para_editar()
    return ApiResponse(success=True, message=mensaje, data=datos)


##--------------------------------------

#Get edicion/indicadores/uno?clave=DM 04
@edicionIndicadoresApi.get("/uno")
def uno(clave: str, usuario: dict = Depends(solo_roles(*EDITAN_MAPEO))):
    mensaje, datos = indicador_para_editar(clave)
    return ApiResponse(success=True, message=mensaje, data=datos)


##--------------------------------------

#Put edicion/indicadores/uno?clave=DM 04  {indicador, password}
@edicionIndicadoresApi.put("/uno")
def guardar(clave: str, solicitud: GuardarIndicadorRequest, usuario: dict = Depends(solo_roles(*EDITAN_MAPEO))):
    mensaje, datos = guardar_indicador(clave, solicitud.indicador, usuario.get("sub"), solicitud.password)
    return ApiResponse(success=True, message=mensaje, data=datos)


##--------------------------------------

#Post edicion/indicadores  {clave, carpeta, indicador, password}
@edicionIndicadoresApi.post("")
def crear(solicitud: CrearIndicadorRequest, usuario: dict = Depends(solo_roles(*EDITAN_MAPEO))):
    mensaje, datos = crear_indicador(solicitud.clave, solicitud.carpeta, solicitud.indicador, usuario.get("sub"), solicitud.password)
    return ApiResponse(success=True, message=mensaje, data=datos)


##--------------------------------------

#Get edicion/indicadores/historial?clave=DM 04
@edicionIndicadoresApi.get("/historial")
def historial(clave: str, usuario: dict = Depends(solo_roles(*EDITAN_MAPEO))):
    mensaje, datos = historial_de_indicador(clave)
    return ApiResponse(success=True, message=mensaje, data=datos)


##--------------------------------------

#Post edicion/indicadores/restaurar?clave=DM 04  {version, password}
@edicionIndicadoresApi.post("/restaurar")
def restaurar(clave: str, solicitud: RestaurarVersionRequest, usuario: dict = Depends(solo_roles(*EDITAN_MAPEO))):
    mensaje, datos = restaurar_version(clave, solicitud.version, usuario.get("sub"), solicitud.password)
    return ApiResponse(success=True, message=mensaje, data=datos)


##--------------------------------------

#Post edicion/indicadores/probar?clave=DM 01  {indicador, carpeta?, ano, mes}  (no guarda nada)
@edicionIndicadoresApi.post("/probar")
def probar(clave: str, solicitud: ProbarIndicadorRequest, usuario: dict = Depends(solo_roles(*EDITAN_MAPEO))):
    mensaje, datos = probar_indicador(clave, solicitud.carpeta, solicitud.indicador, solicitud.ano, solicitud.mes)
    return ApiResponse(success=True, message=mensaje, data=datos)
