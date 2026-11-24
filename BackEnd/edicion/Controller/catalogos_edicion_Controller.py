"""
/edicion/catalogos: lo que el editor necesita para elegir (reportes del FTP por carpeta y los
encabezados guardados de cada reporte, opciones de las listas y encabezados de un Excel de ejemplo).
Solo lectura (nada se guarda), solo admin.
"""
from fastapi import APIRouter, Depends, File, Form, UploadFile

from auth.services.jwt_Services import solo_roles
from auth.services.roles_Services import EDITAN_MAPEO
from configs.response import ApiResponse
from edicion.services.catalogos.catalogo_ftp_edicion_Services import catalogo_reportes_ftp
from edicion.services.catalogos.encabezados_ejemplo_Services import encabezados_de_ejemplo
from edicion.services.catalogos.encabezados_reporte_Services import encabezados_de_reporte
from edicion.services.catalogos.opciones_edicion_Services import opciones_del_editor

catalogosEdicionApi = APIRouter()


#Get edicion/catalogos/reportes-ftp
@catalogosEdicionApi.get("/reportes-ftp")
def reportes_ftp(usuario: dict = Depends(solo_roles(*EDITAN_MAPEO))):
    mensaje, datos = catalogo_reportes_ftp()
    return ApiResponse(success=True, message=mensaje, data=datos)


##--------------------------------------

#Get edicion/catalogos/encabezados?reporte=CP02
@catalogosEdicionApi.get("/encabezados")
def encabezados(reporte: str, usuario: dict = Depends(solo_roles(*EDITAN_MAPEO))):
    mensaje, datos = encabezados_de_reporte(reporte)
    return ApiResponse(success=True, message=mensaje, data=datos)


##--------------------------------------

#Get edicion/catalogos/opciones
@catalogosEdicionApi.get("/opciones")
def opciones(usuario: dict = Depends(solo_roles(*EDITAN_MAPEO))):
    mensaje, datos = opciones_del_editor()
    return ApiResponse(success=True, message=mensaje, data=datos)


##--------------------------------------

#Post edicion/catalogos/encabezados-ejemplo  (form: archivo, pesoArchivo, fila)
@catalogosEdicionApi.post("/encabezados-ejemplo")
async def encabezados_ejemplo(
    archivo:     UploadFile = File(...),
    pesoArchivo: int        = Form(...),
    fila:        int        = Form(1),
    usuario:     dict       = Depends(solo_roles(*EDITAN_MAPEO)),
):
    mensaje, datos = encabezados_de_ejemplo(archivo.filename or "", await archivo.read(), pesoArchivo, fila)
    return ApiResponse(success=True, message=mensaje, data=datos)
