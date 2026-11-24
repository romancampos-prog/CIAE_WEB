from fastapi import APIRouter

from ..Controller import catalogos_edicion_Controller
from ..Controller import edicion_acciones_Controller
from ..Controller import edicion_indicadores_Controller

routesEdicion = APIRouter()

#EndPoints INDICADORES (ACCESO, LISTA, ABRIR, GUARDAR, CREAR, HISTORIAL Y RESTAURAR)
routesEdicion.include_router(edicion_indicadores_Controller.edicionIndicadoresApi, prefix="/indicadores")

#EndPoints CATALOGOS (REPORTES DEL FTP Y SUS ENCABEZADOS)
routesEdicion.include_router(catalogos_edicion_Controller.catalogosEdicionApi, prefix="/catalogos")

#EndPoints ACCIONES (VER, TRAER UNA CLAVE NUEVA, GUARDAR UNA COLUMNA NUEVA, HISTORIAL Y DESHACER)
routesEdicion.include_router(edicion_acciones_Controller.edicionAccionesApi, prefix="/acciones")
