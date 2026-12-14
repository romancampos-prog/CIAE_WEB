"""
Los archivos que no traen fecha (la tabla de INDOQC) no se pueden volver a subir en un mes ya
cargado sin la contraseña de un administrador: un archivo equivocado borraria el correcto.
Usado en: services/extractor/subir_archivo_extractor_Services.py
"""
from fastapi import HTTPException

from auth.services.auth_Services import es_contrasena_de_admin
from datos.bd_ciae.extractor_Datos import leer_reporte_extractor


def exigir_admin_para_reemplazar(indicadores: list[str], anio: int, mes_nombre: str, password: str) -> None:
    if not any(mes_nombre in leer_reporte_extractor(ind, anio).get("MESES", {}) for ind in indicadores):
        return

    if not password:
        raise HTTPException(403, f"{mes_nombre} {anio} ya está cargado: para reemplazarlo se necesita la contraseña de un administrador.")

    if not es_contrasena_de_admin(password):
        raise HTTPException(403, "La contraseña no es de un administrador")
