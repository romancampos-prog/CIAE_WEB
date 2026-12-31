"""
Validar que la fecha que trae ADENTRO un reporte SIAIS sea la del mes que se pide (el nombre del
archivo puede decir un periodo y el contenido otro). En que hoja y celda viene, y de que tipo es,
sale de "fechaEnArchivo" en catalogo_ftp.json:
  corte: "Del 26/10/2026 al 25/11/2026" -> estricto, los dos dias del corte 26 al 25
  mes:   "NOVIEMBRE - 2026", o "202611" -> solo mes y año
  anio:  "2026"                         -> solo el año (con "mesEnNombre", el mes se revisa en el nombre)
Un reporte que no esta en "fechaEnArchivo" no se valida (ej. PB02, la piramide anual).
Usado en: compartido/ftp_imss/elegir_reporte_Services.py, epidemiologia/services/ftp/ftpExtraer.py
"""
import io
import re

import pandas as pd

from compartido.extraccion_excel.columnas_excel import letra_a_numero
from compartido.ftp_imss.catalogo_reportes_ftp_Datos import FECHA_EN_ARCHIVO, codigo_base

_MESES = ["ENERO", "FEBRERO", "MARZO", "ABRIL", "MAYO", "JUNIO", "JULIO", "AGOSTO", "SEPTIEMBRE", "OCTUBRE", "NOVIEMBRE", "DICIEMBRE"]
_FILAS_A_LEER = 10


def revisar_fecha_del_archivo(codigo_reporte: str, archivo: str, contenido: bytes, ano: str, mes: str) -> str | None:
    """None si la fecha es la correcta (o el reporte no se valida); si no, por que no es la del mes."""
    regla = FECHA_EN_ARCHIVO.get(codigo_base(codigo_reporte))

    if regla is None:
        return None

    try:
        libro = pd.ExcelFile(io.BytesIO(contenido))
    except Exception:
        return None  # archivo dañado: lo reporta la extraccion, que ya tiene su propio error

    with libro:
        hoja = libro.parse(regla["hoja"], header=None, nrows=_FILAS_A_LEER) if regla["hoja"] in libro.sheet_names else None

    motivo = revisar_fecha_de_hojas(codigo_reporte, {regla["hoja"]: hoja}, ano, mes)

    if motivo is None and regla.get("mesEnNombre"):
        return _revisar_mes_del_nombre(codigo_base(codigo_reporte), archivo, ano, mes)

    return motivo


##--------------------------------------

def revisar_fecha_de_hojas(codigo_reporte: str, hojas: dict[str, pd.DataFrame | None], ano: str, mes: str) -> str | None:
    """Lo mismo que revisar_fecha_del_archivo, con las hojas ya leidas (para no abrir dos veces un archivo pesado)."""
    regla = FECHA_EN_ARCHIVO.get(codigo_base(codigo_reporte))

    if regla is None:
        return None

    hoja = hojas.get(regla["hoja"])
    lugar = f"hoja '{regla['hoja']}', celda {' y '.join(regla['celdas'])}"

    if hoja is None:
        return f"El archivo no trae la hoja donde viene la fecha (hoja '{regla['hoja']}')"

    encontrado = " ".join(texto for celda in regla["celdas"] if (texto := _texto_de_celda(hoja, celda)))
    esperado = _fecha_esperada(regla["tipo"], ano, mes)

    if not encontrado:
        return f"No tiene fecha, la celda donde se lee viene vacía ({lugar}) y debe decir '{esperado}'"
    if _es_la_fecha(regla["tipo"], encontrado, ano, mes):
        return None

    return f"{_motivo(regla['tipo'], encontrado, ano, mes)}: el archivo dice '{encontrado}' ({lugar}) y debe decir '{esperado}'"


##--------------------------------------

def _revisar_mes_del_nombre(codigo: str, archivo: str, ano: str, mes: str) -> str | None:
    """El nombre trae año y mes ("CIP01U202611110105"); con otro formato no se puede saber y se acepta."""
    partes = re.match(rf"{codigo}U(\d{{4}})(0[1-9]|1[0-2])", archivo.strip().upper())

    if partes is None or partes.groups() == (str(ano), f"{int(mes):02d}"):
        return None

    encontrado = _fecha_esperada("mes", *partes.groups())
    return f"Es el reporte de otro mes: el nombre dice '{encontrado}' y debe decir '{_fecha_esperada('mes', ano, mes)}'"


##--------------------------------------

def _motivo(tipo: str, encontrado: str, ano: str, mes: str) -> str:
    """En pocas palabras, que tiene mal lo encontrado (que puede no ser una fecha)."""
    junto = re.search(r"\b20\d{2}(0[1-9]|1[0-2])\b", encontrado)  # "202611"
    trae_anio = junto or re.search(r"\b20\d{2}\b", encontrado)
    trae_mes = junto or any(nombre in encontrado.upper() for nombre in _MESES)

    if not trae_anio and not trae_mes:
        return "No tiene fecha, lo que dice la celda no es una fecha"
    if not trae_anio:
        return "La fecha no trae el año"
    if tipo == "anio":
        return "Es el reporte de otro año"
    if tipo == "mes":
        if not trae_mes:
            return "La fecha no trae el mes"
        mismo_mes = junto[1] == f"{int(mes):02d}" if junto else _MESES[int(mes) - 1] in encontrado.upper()
        return "Es el reporte de otro año" if mismo_mes else "Es el reporte de otro mes"

    fechas = re.findall(r"\d{2}/\d{2}/\d{4}", encontrado)
    inicio, fin = _corte_del_mes(ano, mes)

    if len(fechas) != 2:
        return "La fecha no trae los dos días del corte"
    if fechas[1][3:] == fin[3:]:  # termina en el mes pedido, pero con otros dias
        antes_del_25 = fechas[0] == inicio and fechas[1][:2] < fin[:2]
        return "El corte está incompleto, se sacó antes del día 25" if antes_del_25 else "El corte no va del 26 al 25"
    if fechas[1][3:5] == fin[3:5]:
        return "Es el reporte de otro año"
    return "Es el reporte de otro mes"


##--------------------------------------

def _corte_del_mes(ano: str, mes: str) -> tuple[str, str]:
    """El corte va del 26 del mes anterior al 25 del mes: enero 2027 -> ("26/12/2026", "25/01/2027")."""
    anio, numero = int(ano), int(mes)
    mes_inicio, anio_inicio = (12, anio - 1) if numero == 1 else (numero - 1, anio)
    return f"26/{mes_inicio:02d}/{anio_inicio}", f"25/{numero:02d}/{anio}"


##--------------------------------------

def _fecha_esperada(tipo: str, ano: str, mes: str) -> str:
    if tipo == "corte":
        inicio, fin = _corte_del_mes(ano, mes)
        return f"Del {inicio} al {fin}"
    if tipo == "mes":
        return f"{_MESES[int(mes) - 1]} {ano}"
    return str(ano)


##--------------------------------------

def _es_la_fecha(tipo: str, encontrado: str, ano: str, mes: str) -> bool:
    if tipo == "corte":
        return re.findall(r"\d{2}/\d{2}/\d{4}", encontrado) == list(_corte_del_mes(ano, mes))

    # Palabras y numeros sueltos: "NOVIEMBRE - 2026" -> {"NOVIEMBRE", "2026"}
    partes = set(re.findall(r"[A-Z]+|\d+", encontrado.upper()))

    if tipo == "mes":
        return f"{ano}{int(mes):02d}" in partes or {_MESES[int(mes) - 1], str(ano)} <= partes

    return str(ano) in partes


##--------------------------------------

def _texto_de_celda(hoja: pd.DataFrame, celda: str) -> str:
    """El texto de una celda ("K6"); vacio si no existe. Los numeros van sin decimales (2026.0 -> "2026")."""
    letra, fila = re.fullmatch(r"([A-Z]+)(\d+)", celda).groups()
    renglon, columna = int(fila) - 1, letra_a_numero(letra)

    if renglon >= hoja.shape[0] or columna >= hoja.shape[1] or pd.isna(hoja.iat[renglon, columna]):
        return ""

    return re.sub(r"\.0$", "", str(hoja.iat[renglon, columna]).strip())
