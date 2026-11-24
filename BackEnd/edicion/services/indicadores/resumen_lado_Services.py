"""
Resumen en palabras de un lado del indicador (numerador o denominador) para las tarjetas del inicio del
editor: "CP02 · columna CQ", "SUI_13 · filtra por edadAnios, tipoIngreso y 2 más".
Usado en: edicion/services/indicadores/lista_indicadores_edicion_Services.py
"""

_MAX_NOMBRES = 2


def _lista_corta(nombres: list[str]) -> str:
    if len(nombres) <= _MAX_NOMBRES:
        return " y ".join(nombres)
    return f"{', '.join(nombres[:_MAX_NOMBRES])} y {len(nombres) - _MAX_NOMBRES} más"


def _resumen_ftp(lado: dict) -> str:
    partes = []
    for codigo, detalle in (lado.get("archivo") or {}).items():
        columnas = detalle.get("columna_dato") or []
        if isinstance(columnas, str):
            columnas = [columnas]
        texto = codigo
        if columnas:
            texto += f" · {'columna' if len(columnas) == 1 else 'columnas'} {_lista_corta([str(c) for c in columnas])}"
        partes.append(texto)
    return " + ".join(partes) or "Reporte del FTP"


def _resumen_archivo(nombre: str, lado: dict) -> str:
    filtros = lado.get("filtroColumna") or {}
    nombres = [str((datos or {}).get("nombreColumna") or letra) for letra, datos in filtros.items()]
    if not nombres:
        return f"{nombre} · todas las filas"
    return f"{nombre} · filtra por {_lista_corta(nombres)}"


##--------------------------------------

def resumen_de_lado(lado: dict | None) -> str:
    lado = lado or {}
    fuente = lado.get("fuente")

    if fuente == "ftp":
        return _resumen_ftp(lado)
    if fuente == "extractor":
        return _resumen_archivo(str(lado.get("archivo") or "Extractor"), lado)
    if fuente == "xlsxWeb":
        return _resumen_archivo(str(lado.get("nombreArchivo") or "Archivo"), lado)
    if fuente == "poblacionInfoSalud":
        return "Población de InfoSalud"
    if fuente == "capturaWeb":
        return "Lo captura la unidad en la web"
    if fuente == "censoDM":
        return "Censo DM del año"
    return "Todavía no se genera"
