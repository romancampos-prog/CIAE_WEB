"""
Los archivos que no dicen de que mes son (la tabla de INDOQC, el IFU) no se pueden volver a
subir en un mes ya cargado sin la contraseña de un administrador: un archivo equivocado
borraria el correcto.
Usado en: services/extractor/subir_archivo_extractor_Services.py
"""
from fastapi import HTTPException

from auth.services.auth_Services import es_contrasena_de_admin
from services.extractor.estado_archivos_Services import estado_archivos


def _ya_cargado(archivo: str, anio: int, mes_nombre: str) -> bool:
    # La misma regla con que la pagina marca el mes: cuenta tambien el IFU subido que aun no genera.
    return any(
        mes["mes"] == mes_nombre and mes["estado"] in ("completo", "parcial")
        for bloque in estado_archivos(anio)["archivos"] if bloque["prefijoArchivo"] == archivo
        for mes in bloque["meses"]
    )


##--------------------------------------

def exigir_admin_para_reemplazar(archivo: str, anio: int, mes_nombre: str, password: str) -> None:
    if not _ya_cargado(archivo, anio, mes_nombre):
        return

    if not password:
        raise HTTPException(403, f"{mes_nombre} {anio} ya está cargado: para reemplazarlo se necesita la contraseña de un administrador.")

    if not es_contrasena_de_admin(password):
        raise HTTPException(403, "La contraseña no es de un administrador")
