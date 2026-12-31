"""
De los archivos de un mismo reporte en la carpeta de la unidad, bajar el del mes pedido. Si hay
varios se revisa la fecha de todos: se usa el correcto y se dice cual sobra. Entre los correctos
gana el que trae el periodo en el nombre y, si no, el que se subio al ultimo.
Usado en: indicadores/services/ftp/extraer_reporte_ftp_Services.py
"""
import io
from ftplib import FTP
from typing import NamedTuple

from compartido.ftp_imss.catalogo_reportes_ftp_Datos import periodo_en_nombre
from compartido.ftp_imss.fecha_reporte_Services import revisar_fecha_del_archivo
from compartido.ftp_imss.navegacion_ftp_Datos import descargar_archivo, fecha_de_subida


class ReporteElegido(NamedTuple):
    contenido:  io.BytesIO | None        # None si ninguno es del mes pedido
    rechazados: list[tuple[str, str]]    # (archivo, por que no es del mes)
    aviso_duplicado: str | None = None


##--------------------------------------

def descargar_reporte_del_mes(ftp: FTP, codigo_reporte: str, archivos: list[str], ano: str, mes: str) -> ReporteElegido:
    """Baja el archivo del mes pedido de la carpeta actual (archivos: los de ese reporte, al menos uno)."""

    # 1. Con un solo archivo no hay que elegir ni preguntar cuando se subio
    subidos = {archivo: fecha_de_subida(ftp, archivo) for archivo in archivos} if len(archivos) > 1 else {}
    if subidos:
        archivos = _ordenar_por_preferencia(subidos, periodo_en_nombre(ano, mes))

    # 2. Separar los del mes de los que traen otra fecha (solo se conserva el contenido del que se usa)
    contenido: io.BytesIO | None = None
    correctos: list[str] = []
    rechazados: list[tuple[str, str]] = []

    for archivo in archivos:
        descargado = descargar_archivo(ftp, archivo)
        motivo = revisar_fecha_del_archivo(codigo_reporte, archivo, descargado.getvalue(), ano, mes)

        if motivo:
            rechazados.append((archivo, motivo))
            continue

        correctos.append(archivo)
        contenido = contenido or descargado

    # 3. Si ninguno sirve, el problema es la fecha y no el duplicado
    if contenido is None or len(archivos) == 1:
        return ReporteElegido(contenido, rechazados)

    return ReporteElegido(contenido, rechazados, _aviso_duplicado(correctos, rechazados, subidos))


##--------------------------------------

def _ordenar_por_preferencia(subidos: dict[str, str], periodo: str) -> list[str]:
    """Primero los que traen el periodo en el nombre (ej. ...102026112026) y, de esos, el mas reciente."""
    def preferencia(archivo: str) -> tuple[bool, str]:
        return archivo.rsplit(".", 1)[0].strip().endswith(periodo), subidos[archivo]

    return sorted(subidos, key=preferencia, reverse=True)


##--------------------------------------

def _aviso_duplicado(correctos: list[str], rechazados: list[tuple[str, str]], subidos: dict[str, str]) -> str:
    """Un tramo por archivo separado con " · " (la pantalla los pone en renglones): Se usó / Borrar / Revisar."""
    usado, *otros = correctos
    tramos = [f"Se usó '{usado}'{_cuando(subidos[usado])}"]
    tramos += [f"Borrar '{archivo}': {motivo}" for archivo, motivo in rechazados]
    tramos += [f"Revisar '{archivo}'{_cuando(subidos[archivo])}: también es del mes, dejar solo el correcto" for archivo in otros]
    return " · ".join(tramos)


##--------------------------------------

def _cuando(subido: str) -> str:
    """ "20261203101500" -> ", subido el 03/12/2026"; vacio si el servidor no dijo la fecha."""
    return f", subido el {subido[6:8]}/{subido[4:6]}/{subido[:4]}" if subido else ""
