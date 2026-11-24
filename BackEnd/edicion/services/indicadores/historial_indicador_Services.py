"""
Historial de un indicador (quien lo cambio, cuando y que) y deshacer un cambio (volver a como estaba antes de el).
Usado en: edicion/Controller/edicion_indicadores_Controller.py
"""
from fastapi import HTTPException

from compartido.auditoria_Services import registrar
from compartido.validar_archivo_Services import exigir_contrasena
from edicion.datos.historial.historial_edicion_Datos import guardar_version, leer_version, listar_versiones
from edicion.datos.mapeo.archivos_mapeo_Datos import escribir_archivo_mapeo, leer_archivo_mapeo, ubicar_indicador
from edicion.services.indicadores.cambios_indicador_Services import resumen_de_cambios
from edicion.services.indicadores.recargar_mapeo_Services import recargar_mapeo_en_memoria


def historial_de_indicador(clave: str) -> tuple[str, list[dict]]:
    versiones = [{k: v[k] for k in ("version", "fecha", "usuario", "resumen")} for v in listar_versiones(clave)]
    return f"{len(versiones)} versiones de {clave}", versiones


##--------------------------------------

def restaurar_version(clave: str, version: str, usuario: str, password: str) -> tuple[str, dict]:

    # 1. Contraseña y que existan el indicador y la version
    exigir_contrasena(usuario, password)
    ubicacion = ubicar_indicador(clave)
    registro = leer_version(clave, version)
    if ubicacion is None or registro is None:
        raise HTTPException(status_code=404, detail=f"No encontré la versión {version} de {clave}.")
    if registro["antes"] is None:
        raise HTTPException(status_code=422, detail=f"Ese cambio fue la creación de {clave}: no hay una versión anterior a la cual regresar.")

    # 2. Se vuelve a poner como estaba antes de ese cambio (el regreso tambien queda en el historial)
    _, ruta = ubicacion
    contenido = leer_archivo_mapeo(ruta)
    antes = contenido[clave]
    despues = registro["antes"]
    resumen = resumen_de_cambios(antes, despues) or ["Sin diferencias"]

    nueva = guardar_version(clave, usuario, antes, despues, [f"Deshecho el cambio del {registro['fecha']}"] + resumen)
    contenido[clave] = despues
    escribir_archivo_mapeo(ruta, contenido)
    recargar_mapeo_en_memoria()

    # 3. Auditoria
    registrar("EDICION_RESTAURAR", usuario=usuario, detalle=f"{clave} a la version {version}")

    return f"{clave} regresó a como estaba antes del cambio del {registro['fecha']}", {"clave": clave, "version": nueva}
