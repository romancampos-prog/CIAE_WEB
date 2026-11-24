"""
/edicion/acciones: el apartado de Acciones del editor. Solo admin; solo se puede traer una clave nueva
o guardar una columna nueva (y deshacerlo). Todo lo que cambia el mapeo pide otra vez la contraseña.
"""
from fastapi import APIRouter, Depends

from auth.services.jwt_Services import solo_roles
from auth.services.roles_Services import EDITAN_MAPEO
from configs.response import ApiResponse
from edicion.schemas.DTO.edicion_ViewModel import AgregarClaveAccionRequest, AgregarColumnaAccionRequest, DeshacerAccionRequest
from edicion.services.acciones.acciones_para_editar_Services import acciones_para_editar, lista_de_extracciones
from edicion.services.acciones.agregar_a_acciones_Services import agregar_clave, agregar_columna
from edicion.services.acciones.historial_acciones_Services import deshacer_cambio_acciones, historial_de_acciones

edicionAccionesApi = APIRouter()


#Get edicion/acciones
@edicionAccionesApi.get("")
def lista(usuario: dict = Depends(solo_roles(*EDITAN_MAPEO))):
    mensaje, datos = lista_de_extracciones()
    return ApiResponse(success=True, message=mensaje, data=datos)


##--------------------------------------

#Get edicion/acciones/una?extraccion=AccionesOC30
@edicionAccionesApi.get("/una")
def una(extraccion: str, usuario: dict = Depends(solo_roles(*EDITAN_MAPEO))):
    mensaje, datos = acciones_para_editar(extraccion)
    return ApiResponse(success=True, message=mensaje, data=datos)


##--------------------------------------

#Post edicion/acciones/clave  {extraccion, reporte, clave, color?, password}
@edicionAccionesApi.post("/clave")
def clave(solicitud: AgregarClaveAccionRequest, usuario: dict = Depends(solo_roles(*EDITAN_MAPEO))):
    mensaje, datos = agregar_clave(solicitud.extraccion, solicitud.reporte, solicitud.clave, solicitud.color, usuario.get("sub"), solicitud.password)
    return ApiResponse(success=True, message=mensaje, data=datos)


##--------------------------------------

#Post edicion/acciones/columna  {extraccion, reporte, letra, nombre, icono?, etiqueta?, password}
@edicionAccionesApi.post("/columna")
def columna(solicitud: AgregarColumnaAccionRequest, usuario: dict = Depends(solo_roles(*EDITAN_MAPEO))):
    mensaje, datos = agregar_columna(solicitud.extraccion, solicitud.reporte, solicitud.letra, solicitud.nombre,
                                     solicitud.icono, solicitud.etiqueta, usuario.get("sub"), solicitud.password)
    return ApiResponse(success=True, message=mensaje, data=datos)


##--------------------------------------

#Get edicion/acciones/historial?extraccion=AccionesOC30
@edicionAccionesApi.get("/historial")
def historial(extraccion: str, usuario: dict = Depends(solo_roles(*EDITAN_MAPEO))):
    mensaje, datos = historial_de_acciones(extraccion)
    return ApiResponse(success=True, message=mensaje, data=datos)


##--------------------------------------

#Post edicion/acciones/deshacer  {extraccion, version, password}
@edicionAccionesApi.post("/deshacer")
def deshacer(solicitud: DeshacerAccionRequest, usuario: dict = Depends(solo_roles(*EDITAN_MAPEO))):
    mensaje, datos = deshacer_cambio_acciones(solicitud.extraccion, solicitud.version, usuario.get("sub"), solicitud.password)
    return ApiResponse(success=True, message=mensaje, data=datos)
