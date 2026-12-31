"""
El Excel de infecciones de cada unidad dice en una celda de que fechas es ("Periodo 26-04-2026 -
25-05-2026"): tienen que ser las del mes que se genera. La celda y los dias del periodo estan en
catalogos/archivos_iaas.json.
Usado en: services/iaas/{generar_mes_iaas,completar_unidad_iaas}_Services.py
"""
import re
from datetime import date, datetime

from datos.excel_subido.lector_excel_Datos import LectorExcel
from datos.lectura_mapeo.mapeo_indicadores_Datos import catalogo_archivos_iaas
from services.extractor.periodo_de_consulta_Services import fechas_del_periodo
from services.iaas.leer_excel_iaas_Services import ErroresValidacionExcel
from shared.MESES import nombre_del_mes

_FECHA = r"(\d{2}[-/]\d{2}[-/]\d{4})"
_PERIODO = rf"{_FECHA}\s*-\s*{_FECHA}"


def _fechas_de_la_celda(texto: str) -> tuple[date, date] | None:
    partes = re.search(_PERIODO, texto)

    if partes is None:
        return None

    try:
        inicial, final = (datetime.strptime(fecha.replace("/", "-"), "%d-%m-%Y").date() for fecha in partes.groups())
    except ValueError:   # 31-02-2026
        return None

    return inicial, final


##--------------------------------------

def _error_de_periodo(contenido: bytes, anio: int, mes_nombre: str) -> str | None:
    """Que tiene mal el periodo del Excel; None si es el del mes."""
    regla = catalogo_archivos_iaas()["INFECCIONES_UNIDAD"]
    inicial, final = fechas_del_periodo(regla["periodo"], anio, mes_nombre)
    debe_decir = f"debe decir 'Periodo {inicial:%d-%m-%Y} - {final:%d-%m-%Y}'"

    # La hoja se llama distinto segun como se convirtio el archivo: se usa la que trae el periodo
    celdas = LectorExcel(contenido).celda_en_cada_hoja(regla["celdaPeriodo"])
    hoja, texto = next(((h, t) for h, t in celdas if _fechas_de_la_celda(t)), celdas[0])
    lugar = f"(hoja '{hoja}', celda {regla['celdaPeriodo']})"
    del_archivo = _fechas_de_la_celda(texto)

    if not texto:
        return f"No tiene fecha, la celda donde se lee viene vacía {lugar} y {debe_decir}."
    if del_archivo is None:
        return f"No tiene fecha, lo que dice la celda no es un periodo: el archivo dice '{texto}' {lugar} y {debe_decir}."
    if del_archivo == (inicial, final):
        return None

    otro_mes = (del_archivo[1].year, del_archivo[1].month) != (final.year, final.month)
    motivo = "Es el reporte de otro mes" if otro_mes else f"El periodo no va del {inicial.day} al {final.day}"
    return f"{motivo}: el archivo dice '{texto}' {lugar} y {debe_decir}."


##--------------------------------------

def validar_periodo_iaas(exceles_por_unidad: dict[str, bytes], anio: str, mes: str) -> None:
    """Levanta ErroresValidacionExcel con las unidades cuyo Excel es de otro mes o no trae fecha."""
    mes_nombre = nombre_del_mes(mes)
    revisados = {unidad: _error_de_periodo(contenido, int(anio), mes_nombre) for unidad, contenido in exceles_por_unidad.items()}
    errores = [f"[{unidad}] {error}" for unidad, error in revisados.items() if error]

    if errores:
        raise ErroresValidacionExcel(errores)
