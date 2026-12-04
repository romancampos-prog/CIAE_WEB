"""
Guardar un indicador editado (o crear uno nuevo) en el mapeo: confirma la contraseña, valida, deja la
version anterior en el historial, escribe el JSON de su familia y recarga lo que estaba en memoria.
Lo ya generado en BD_CIAE no se recalcula: aplica a lo que se genere desde ahora.
Usado en: edicion/Controller/edicion_indicadores_Controller.py
"""
from datetime import datetime

from fastapi import HTTPException

from compartido.auditoria_Services import registrar
from compartido.validar_archivo_Services import exigir_contrasena
from edicion.datos.historial.historial_edicion_Datos import guardar_version
from edicion.datos.mapeo.archivos_mapeo_Datos import (
    CARPETAS_DE_INDICADORES, escribir_archivo_mapeo, leer_archivo_mapeo, leer_catalogo_familias, ruta_de_familia, ubicar_indicador,
)
from edicion.services.indicadores.cambios_indicador_Services import resumen_de_cambios
from edicion.services.indicadores.completar_indicador_nuevo_Services import completar_indicador_nuevo
from edicion.services.indicadores.recargar_mapeo_Services import recargar_mapeo_en_memoria
from edicion.services.indicadores.validar_indicador_Services import errores_del_indicador

# Lo que el editor no muestra: si lo que llega no lo trae, se conserva lo que ya estaba
CAMPOS_QUE_SE_CONSERVAN = ("nombreArchivoFinal", "mostrarGenerar", "mostrarGrafica", "excel")


def _validar_o_rechazar(indicador: dict, carpeta: str) -> None:
    errores = errores_del_indicador(indicador, carpeta)
    if errores:
        raise HTTPException(status_code=422, detail="No se guardó. Revisa:\n" + "\n".join(errores))


##--------------------------------------

def _con_fecha_de_hoy(indicador: dict) -> dict:
    return {**indicador, "fechaModificacion": datetime.now().strftime("%d/%m/%Y")}


##--------------------------------------

def guardar_indicador(clave: str, indicador: dict, usuario: str, password: str) -> tuple[str, dict]:

    # 1. Contraseña del admin otra vez y que el indicador exista
    exigir_contrasena(usuario, password)
    ubicacion = ubicar_indicador(clave)
    if ubicacion is None:
        raise HTTPException(status_code=404, detail=f"{clave} no existe en el mapeo.")
    carpeta, ruta = ubicacion

    # 2. Que se pueda guardar
    _validar_o_rechazar(indicador, carpeta)

    # 3. Que cambio (si nada, no se escribe)
    contenido = leer_archivo_mapeo(ruta)
    antes = contenido[clave]
    indicador = {**{campo: antes[campo] for campo in CAMPOS_QUE_SE_CONSERVAN if campo in antes}, **indicador}
    resumen = resumen_de_cambios(antes, indicador)
    if not resumen:
        return "No había cambios que guardar", {"clave": clave, "cambios": []}

    # 4. Historial, JSON de la familia (mismo lugar y orden) y memoria
    despues = _con_fecha_de_hoy(indicador)
    version = guardar_version(clave, usuario, antes, despues, resumen)
    contenido[clave] = despues
    escribir_archivo_mapeo(ruta, contenido)
    recargar_mapeo_en_memoria()

    # 5. Auditoria
    registrar("EDICION_INDICADOR", usuario=usuario, detalle=f"{clave} ({len(resumen)} cambios, version {version})")

    return f"{clave} guardado con {len(resumen)} cambio(s)", {"clave": clave, "version": version, "cambios": resumen}


##--------------------------------------

def crear_indicador(clave: str, carpeta: str, indicador: dict, usuario: str, password: str) -> tuple[str, dict]:

    # 1. Contraseña, clave libre, familia del catalogo y carpeta valida
    exigir_contrasena(usuario, password)
    clave = " ".join(clave.split())
    familia = clave.rsplit(" ", 1)[0]

    if ubicar_indicador(clave) is not None:
        raise HTTPException(status_code=409, detail=f"{clave} ya existe en el mapeo.")
    if familia not in leer_catalogo_familias():
        raise HTTPException(status_code=422, detail=f"La familia «{familia}» no está en el catálogo de familias.")
    if carpeta not in CARPETAS_DE_INDICADORES:
        raise HTTPException(status_code=422, detail=f"«{carpeta}» no es una carpeta del mapeo: {', '.join(CARPETAS_DE_INDICADORES)}.")

    # 2. Completar lo que el editor no pide y que se pueda guardar
    indicador = completar_indicador_nuevo(clave, carpeta, indicador)
    _validar_o_rechazar(indicador, carpeta)

    # 3. Se agrega al final del JSON de su familia en esa carpeta (se crea si no existe)
    ruta = ruta_de_familia(carpeta, familia)
    contenido = leer_archivo_mapeo(ruta) if ruta.exists() else {}
    despues = _con_fecha_de_hoy(indicador)
    contenido[clave] = despues

    version = guardar_version(clave, usuario, None, despues, ["Indicador nuevo"])
    escribir_archivo_mapeo(ruta, contenido)
    recargar_mapeo_en_memoria()

    # 4. Auditoria
    registrar("EDICION_INDICADOR_NUEVO", usuario=usuario, detalle=f"{clave} en {carpeta}/{ruta.name}")

    return f"{clave} creado en {carpeta}/{ruta.name}", {"clave": clave, "version": version, "carpeta": carpeta}
