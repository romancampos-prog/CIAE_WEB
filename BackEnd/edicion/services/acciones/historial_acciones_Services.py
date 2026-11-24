"""
Historial de lo que se ha cambiado en una extraccion de Acciones y deshacer un cambio (el mapeo y los
colores vuelven a como estaban antes de el).
Usado en: edicion/Controller/edicion_acciones_Controller.py
"""
from fastapi import HTTPException

from compartido.auditoria_Services import registrar
from compartido.validar_archivo_Services import exigir_contrasena
from edicion.datos.acciones.mapeo_acciones_Datos import escribir_colores_claves, escribir_extraccion, leer_colores_claves, leer_extraccion
from edicion.datos.historial.historial_edicion_Datos import guardar_version, leer_version, listar_versiones
from edicion.services.acciones.acciones_para_editar_Services import exigir_extraccion
from edicion.services.acciones.agregar_a_acciones_Services import clave_de_historial
from epidemiologia.datos.ftp.claves_up_Datos import colores_claves


def historial_de_acciones(extraccion: str) -> tuple[str, list[dict]]:
    exigir_extraccion(extraccion)
    versiones = [{k: v[k] for k in ("version", "fecha", "usuario", "resumen")} for v in listar_versiones(clave_de_historial(extraccion))]
    return f"{len(versiones)} cambios en {extraccion}", versiones


##--------------------------------------

def deshacer_cambio_acciones(extraccion: str, version: str, usuario: str, password: str) -> tuple[str, dict]:

    # 1. Contraseña, extraccion y version
    exigir_contrasena(usuario, password)
    exigir_extraccion(extraccion)
    registro = leer_version(clave_de_historial(extraccion), version)
    if registro is None:
        raise HTTPException(status_code=404, detail=f"No encontré ese cambio en el historial de {extraccion}.")

    # 2. Como esta hoy (queda en el historial) y se regresa a como estaba antes de ese cambio
    hoy = {"mapeo": leer_extraccion(extraccion), "colores": leer_colores_claves()}
    anterior = registro["antes"]
    resumen = [f"Deshecho: {'; '.join(registro['resumen'])} ({registro['fecha']})"]
    nueva = guardar_version(clave_de_historial(extraccion), usuario, hoy, anterior, resumen)

    escribir_extraccion(extraccion, anterior["mapeo"])
    if anterior["colores"] != hoy["colores"]:
        escribir_colores_claves(anterior["colores"])
        colores_claves.cache_clear()

    # 3. Auditoria
    registrar("EDICION_ACCIONES_DESHACER", usuario=usuario, detalle=f"{extraccion}: version {version}")

    return f"{extraccion} regresó a como estaba antes del cambio del {registro['fecha']}", {"version": nueva}
