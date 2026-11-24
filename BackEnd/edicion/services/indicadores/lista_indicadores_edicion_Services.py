"""
La lista de indicadores para la pantalla de inicio del editor: clave, familia, carpeta, titulo, de
donde sale su numerador y su denominador (fuente y resumen en palabras), fecha del ultimo cambio y el
color de cada familia.
Usado en: edicion/Controller/edicion_indicadores_Controller.py
"""
from edicion.datos.mapeo.archivos_mapeo_Datos import leer_catalogo_familias, todos_los_indicadores_crudos
from edicion.services.indicadores.resumen_lado_Services import resumen_de_lado


def _fuente_de(lado: dict | None) -> str:
    return (lado or {}).get("fuente") or "sinFuente"


##--------------------------------------

def lista_para_editar() -> tuple[str, dict]:

    # 1. Todos los indicadores del mapeo, tal cual estan escritos
    crudos = todos_los_indicadores_crudos()

    # 2. Lo que muestra la lista de cada uno
    indicadores = []

    for item in crudos:
        bloque = item["bloque"]
        reporte = bloque.get("reporte") or {}
        indicadores.append({
            "clave": item["clave"],
            "familia": item["clave"].rsplit(" ", 1)[0],
            "carpeta": item["carpeta"],
            "titulo": (bloque.get("informacion") or {}).get("titulo", ""),
            "fuenteNumerador": _fuente_de(reporte.get("numerador")),
            "fuenteDenominador": _fuente_de(reporte.get("denominador")),
            "resumenNumerador": resumen_de_lado(reporte.get("numerador")),
            "resumenDenominador": resumen_de_lado(reporte.get("denominador")),
            "fechaModificacion": bloque.get("fechaModificacion", ""),
        })

    # 3. Nombre, icono y colores de cada familia (del catalogo)
    familias = {
        clave: {
            "nombre": datos.get("nombre", clave), "imagen": datos.get("imagen", ""),
            "color": datos.get("color", ""), "colorOscuro": datos.get("colorOscuro", ""),
        }
        for clave, datos in leer_catalogo_familias().items()
    }

    return f"{len(indicadores)} indicadores en el mapeo", {"indicadores": indicadores, "familias": familias}
