"""
Los encabezados guardados de un reporte del FTP por hoja ({letra: nombre}), para que el editor llene
el nombre de la columna al escribir su letra y avise si no coincide. Vacio si no hay referencia.
Usado en: edicion/Controller/catalogos_edicion_Controller.py
"""
from edicion.datos.catalogos.encabezados_reportes_Datos import leer_encabezados


def encabezados_de_reporte(reporte: str) -> tuple[str, dict]:
    guardado = leer_encabezados(reporte)

    if guardado is None:
        return f"No hay encabezados guardados de {reporte}", {"reporte": reporte, "hojas": {}}

    hojas = {hoja: {"primeraFilaDatos": datos.get("primeraFilaDatos"), "columnas": datos.get("columnas", {})} for hoja, datos in guardado.get("hojas", {}).items()}
    return f"Encabezados de {reporte}: {len(hojas)} hoja(s)", {"reporte": reporte, "hojas": hojas}
