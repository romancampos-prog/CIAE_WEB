"""
Lo que muestra el apartado de Acciones del editor: por cada reporte de la extraccion, las claves que
se traen (con su descripcion y color) y las columnas que se guardan; mas el catalogo de claves UP y los
iconos que puede llevar una columna.
Usado en: edicion/Controller/edicion_acciones_Controller.py
"""
from fastapi import HTTPException

from edicion.datos.acciones.mapeo_acciones_Datos import (
    leer_catalogo_claves_up, leer_colores_claves, leer_extraccion, listar_extracciones,
)

# Los mismos nombres que entiende la tarjeta del registro en Acciones (features/acciones/DetalleRegistro.tsx)
ICONOS_DE_COLUMNA = ["unidad", "calendario", "credencial", "etiqueta", "persona", "clave"]


def exigir_extraccion(extraccion: str) -> None:
    if extraccion not in listar_extracciones():
        raise HTTPException(status_code=404, detail=f"No existe la extracción «{extraccion}» en el mapeo de Acciones.")


def columna_de_claves(reporte: dict) -> tuple[str, dict] | None:
    """(letra, filtro) de la columna con la lista de claves que se traen (el primer filtro tipo LISTA)."""
    for letra, filtro in (reporte.get("filtroColumna") or {}).items():
        if filtro.get("tipo") == "LISTA":
            return letra, filtro
    return None


##--------------------------------------

def lista_de_extracciones() -> tuple[str, list[str]]:
    extracciones = listar_extracciones()
    return f"{len(extracciones)} extracciones de Acciones", extracciones


##--------------------------------------

def acciones_para_editar(extraccion: str) -> tuple[str, dict]:

    # 1. La extraccion y los catalogos
    exigir_extraccion(extraccion)
    mapeo = leer_extraccion(extraccion)
    catalogo = leer_catalogo_claves_up()
    colores = leer_colores_claves()

    # 2. Cada reporte: claves que se traen y columnas que se guardan
    reportes = []
    for codigo, reporte in (mapeo.get("archivo") or {}).items():
        filtro = columna_de_claves(reporte)
        letra_claves, datos_filtro = filtro if filtro else ("", {})
        claves = [
            {
                "clave": clave,
                "descripcion": (catalogo.get(clave) or {}).get("descripcion", ""),
                "grupo": (catalogo.get(clave) or {}).get("grupo", ""),
                "color": colores.get(clave, ""),
                "enCatalogo": clave in catalogo,
            }
            for clave in (datos_filtro.get("filtro") or [])
        ]
        columnas = [
            {
                "letra": letra,
                "nombre": nombre,
                "icono": (mapeo.get("iconosColumna") or {}).get(nombre, ""),
                "etiqueta": (mapeo.get("etiquetasColumna") or {}).get(nombre, ""),
                "esFecha": nombre == mapeo.get("columnaFecha"),
                "esClave": letra == letra_claves,
            }
            for letra, nombre in (reporte.get("seleccionar") or {}).items()
        ]
        reportes.append({
            "codigo": codigo,
            "encabezado": reporte.get("encabezado"),
            "columnaClaves": {"letra": letra_claves, "nombre": datos_filtro.get("nombreColumna", "")},
            "claves": claves,
            "columnas": columnas,
        })

    # 3. Catalogo de claves UP para elegir una nueva
    catalogo_claves = [
        {"clave": clave, "descripcion": datos.get("descripcion", ""), "grupo": datos.get("grupo", "")}
        for clave, datos in catalogo.items()
    ]

    return f"{extraccion}: {len(reportes)} reporte(s)", {
        "extraccion": extraccion,
        "reportes": reportes,
        "catalogoClaves": catalogo_claves,
        "iconos": ICONOS_DE_COLUMNA,
    }
