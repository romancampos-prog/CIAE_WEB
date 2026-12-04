"""
Lo unico que se cambia de Acciones desde el editor: traer una clave nueva (se agrega a la lista del
filtro, con su color) o guardar una columna nueva del reporte (letra + nombre, y si se quiere su icono
y como se muestra). Confirma la contraseña, deja la version anterior en el historial y escribe.
Lo ya extraido no cambia: aplica a las extracciones que se hagan desde ahora.
Usado en: edicion/Controller/edicion_acciones_Controller.py
"""
import copy
import re

from fastapi import HTTPException

from compartido.auditoria_Services import registrar
from compartido.validar_archivo_Services import exigir_contrasena
from edicion.datos.acciones.mapeo_acciones_Datos import (
    escribir_colores_claves, escribir_extraccion, leer_catalogo_claves_up, leer_colores_claves, leer_extraccion,
)
from edicion.datos.historial.historial_edicion_Datos import guardar_version
from edicion.services.acciones.acciones_para_editar_Services import ICONOS_DE_COLUMNA, columna_de_claves, exigir_extraccion
from epidemiologia.datos.ftp.claves_up_Datos import colores_claves

LETRA = re.compile(r"^[A-Z]{1,3}$")
CLAVE = re.compile(r"^[A-Z0-9]{2,12}$")
# Acciones ya usa estos nombres en cada fila (y los que empiezan con "_"): una columna asi pisaria el dato
NOMBRES_RESERVADOS = ("unidad", "periodo", "estatus")


def clave_de_historial(extraccion: str) -> str:
    return f"ACCIONES {extraccion}"


def _reporte_o_404(mapeo: dict, extraccion: str, codigo: str) -> dict:
    reporte = (mapeo.get("archivo") or {}).get(codigo)
    if reporte is None:
        raise HTTPException(status_code=404, detail=f"{extraccion} no tiene el reporte {codigo}.")
    return reporte


def _guardar(extraccion: str, usuario: str, antes: dict, mapeo: dict, colores: dict, resumen: list[str], evento: str) -> str:
    """Historial (como estaba el mapeo y los colores), escribir y que Acciones vea los colores nuevos."""

    version = guardar_version(clave_de_historial(extraccion), usuario, antes, {"mapeo": mapeo, "colores": colores}, resumen)
    escribir_extraccion(extraccion, mapeo)
    if colores != antes["colores"]:
        escribir_colores_claves(colores)
        colores_claves.cache_clear()
    registrar(evento, usuario=usuario, detalle=f"{extraccion}: {'; '.join(resumen)} (version {version})")
    return version


##--------------------------------------

def agregar_clave(extraccion: str, codigo: str, clave: str, color: str | None, usuario: str, password: str) -> tuple[str, dict]:

    # 1. Contraseña, extraccion y reporte
    exigir_contrasena(usuario, password)
    exigir_extraccion(extraccion)
    mapeo = leer_extraccion(extraccion)
    colores = leer_colores_claves()
    antes = {"mapeo": copy.deepcopy(mapeo), "colores": dict(colores)}
    reporte = _reporte_o_404(mapeo, extraccion, codigo)

    # 2. Que la clave se pueda agregar
    clave = clave.strip().upper().replace(" ", "")
    filtro = columna_de_claves(reporte)
    if filtro is None:
        raise HTTPException(status_code=422, detail=f"{codigo} no tiene una lista de claves a la cual agregar.")
    _, datos_filtro = filtro
    lista = datos_filtro.setdefault("filtro", [])
    if not CLAVE.match(clave):
        raise HTTPException(status_code=422, detail=f"«{clave}» no parece una clave (solo letras y números, ej. UP415).")
    if clave in lista:
        raise HTTPException(status_code=409, detail=f"{clave} ya se trae en {codigo}.")

    # 3. Se agrega al final de la lista; el color, si se eligio
    lista.append(clave)
    resumen = [f"Clave nueva {clave} en {codigo}"]
    if color:
        colores[clave] = color
        resumen.append(f"color {color}")
    if clave not in leer_catalogo_claves_up():
        resumen.append("(no está en el catálogo de claves UP)")

    version = _guardar(extraccion, usuario, antes, mapeo, colores, resumen, "EDICION_ACCIONES_CLAVE")
    return f"{clave} se traerá desde la próxima extracción de {codigo}", {"version": version, "cambios": resumen}


##--------------------------------------

def agregar_columna(extraccion: str, codigo: str, letra: str, nombre: str, icono: str | None, etiqueta: str | None,
                    usuario: str, password: str) -> tuple[str, dict]:

    # 1. Contraseña, extraccion y reporte
    exigir_contrasena(usuario, password)
    exigir_extraccion(extraccion)
    mapeo = leer_extraccion(extraccion)
    colores = leer_colores_claves()
    antes = {"mapeo": copy.deepcopy(mapeo), "colores": dict(colores)}
    reporte = _reporte_o_404(mapeo, extraccion, codigo)
    seleccionar = reporte.setdefault("seleccionar", {})

    # 2. Que la columna se pueda agregar
    letra, nombre = letra.strip().upper(), " ".join(nombre.split())
    etiqueta = (etiqueta or "").strip()
    if not LETRA.match(letra):
        raise HTTPException(status_code=422, detail=f"«{letra}» no es una letra de columna de Excel (A, V, AB…).")
    if not nombre:
        raise HTTPException(status_code=422, detail="Falta el nombre de la columna.")
    if nombre.casefold() in NOMBRES_RESERVADOS or nombre.startswith("_"):
        raise HTTPException(status_code=422, detail=f"«{nombre}» es un nombre que Acciones ya usa; ponle otro (ej. «{nombre.lstrip('_')} del reporte»).")
    if letra in seleccionar:
        raise HTTPException(status_code=409, detail=f"La columna {letra} ya se guarda como «{seleccionar[letra]}».")
    if nombre in seleccionar.values():
        raise HTTPException(status_code=409, detail=f"Ya hay una columna que se llama «{nombre}».")
    if icono and icono not in ICONOS_DE_COLUMNA:
        raise HTTPException(status_code=422, detail=f"El ícono «{icono}» no existe: {', '.join(ICONOS_DE_COLUMNA)}.")

    # 3. Se agrega en el orden de las columnas del Excel (como las demas)
    columnas = dict(seleccionar)
    columnas[letra] = nombre
    reporte["seleccionar"] = dict(sorted(columnas.items(), key=lambda par: (len(par[0]), par[0])))
    resumen = [f"Columna nueva {letra} «{nombre}» en {codigo}"]
    if icono:
        mapeo.setdefault("iconosColumna", {})[nombre] = icono
        resumen.append(f"ícono {icono}")
    if etiqueta and etiqueta != nombre:
        mapeo.setdefault("etiquetasColumna", {})[nombre] = etiqueta
        resumen.append(f"se muestra como «{etiqueta}»")

    version = _guardar(extraccion, usuario, antes, mapeo, colores, resumen, "EDICION_ACCIONES_COLUMNA")
    return f"La columna {letra} se guardará desde la próxima extracción de {codigo}", {"version": version, "cambios": resumen}
