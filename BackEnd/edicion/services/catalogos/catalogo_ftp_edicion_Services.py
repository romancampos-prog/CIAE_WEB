"""
Los reportes del FTP agrupados por su carpeta (del catalogo compartido), con que indicadores ya usan
cada uno y si hay encabezados de referencia guardados. Es la lista de "Elegir el reporte del FTP".
Usado en: edicion/Controller/catalogos_edicion_Controller.py
"""
from compartido.ftp_imss.catalogo_reportes_ftp_Datos import CARPETAS
from edicion.datos.catalogos.encabezados_reportes_Datos import reportes_con_encabezados
from edicion.datos.mapeo.archivos_mapeo_Datos import todos_los_indicadores_crudos


def catalogo_reportes_ftp() -> tuple[str, dict]:

    # 1. Que indicadores usan cada reporte (numerador o denominador)
    usos: dict[str, list[str]] = {}

    for item in todos_los_indicadores_crudos():
        reporte = item["bloque"].get("reporte") or {}
        for lado in ("numerador", "denominador"):
            bloque = reporte.get(lado) or {}
            if bloque.get("fuente") == "ftp":
                for codigo in bloque.get("archivo") or {}:
                    usos.setdefault(codigo, [])
                    if item["clave"] not in usos[codigo]:
                        usos[codigo].append(item["clave"])

    # 2. Carpetas con sus reportes
    con_encabezados = set(reportes_con_encabezados())
    carpetas = [
        {
            "carpeta": carpeta,
            "reportes": [
                {"codigo": codigo, "nombre": nombre, "usadoEn": usos.get(codigo, []), "conEncabezados": codigo in con_encabezados}
                for codigo, nombre in datos["archivos"].items()
            ],
        }
        for carpeta, datos in CARPETAS.items()
    ]

    total = sum(len(c["reportes"]) for c in carpetas)
    return f"{total} reportes en {len(carpetas)} carpetas", {"carpetas": carpetas}
