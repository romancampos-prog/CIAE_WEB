"""
Leer un reporte SIAIS ya bajado de las 46 unidades (services/ftp/descargar_reporte_ftp_Services.py)
y sacar de el cada lado (numerador/denominador) con el motor de extraccion. Un fallo en una
unidad no detiene a las demas (queda None y se registra).
Usado en: services/ftp/extraer_indicador_ftp_Services.py
"""
import io
from typing import Any

import pandas as pd

from compartido.extraccion_excel.encabezado_columnas_Services import columnas_con_otro_encabezado
from compartido.extraccion_excel.motor_extraccion_Services import extraer
from schemas.model.generacion_ftp_Model import DescargaUnidad, LogErrores
from services.ftp.errores_extraccion_ftp_Services import registrar_error


def extraer_lados_del_excel(
    buffer, detalles_por_lado: dict[str, dict[str, Any]], mes: str, columnas_por_mes: dict[str, dict[str, str]],
) -> tuple[dict[str, list[float] | None] | None, str | None, str | None]:
    """
    Un mismo archivo se baja UNA vez y de el se lee cada lado que pida ese reporte.
    Regresa (valores por lado, id_error, mensaje); si varios lados fallan se reporta el primer error.
    """

    valores_por_lado: dict[str, list[float] | None] = {}
    primer_error: tuple[str | None, str | None] = (None, None)
    hojas: dict[str, tuple] = {}

    for lado, detalle in detalles_por_lado.items():
        hoja = detalle["hoja"]

        if hoja not in hojas:
            buffer.seek(0)

            try:
                hojas[hoja] = (pd.read_excel(buffer, sheet_name=hoja, header=None), None, None)
            except ValueError:
                hojas[hoja] = (None, "HOJA_NO_ENCONTRADA", f"Hoja '{hoja}' no encontrada en el archivo")
            except Exception as error:
                hojas[hoja] = (None, "ARCHIVO_VACIO", f"No se pudo leer el archivo: {error}")

        df, id_error, mensaje = hojas[hoja]

        # Si el editor guardo el encabezado de cada letra y el reporte ya no lo trae, no se extrae de otra columna
        distintas = columnas_con_otro_encabezado(df, detalle["nombresColumna"]) if df is not None and detalle.get("nombresColumna") else []

        if df is None:
            valores_por_lado[lado] = None
        elif distintas:
            valores_por_lado[lado], id_error, mensaje = None, "ENCABEZADO_DISTINTO", f"Hoja '{hoja}' · " + "; ".join(distintas)
        else:
            valores_por_lado[lado], id_error, mensaje = extraer(
                df, detalle["modoExtraccion"], detalle, mes=mes, meses_dinamicos=columnas_por_mes,
            )

        if id_error and primer_error[0] is None:
            primer_error = (id_error, mensaje)

    if all(valor is None for valor in valores_por_lado.values()):
        return None, *primer_error

    return valores_por_lado, *primer_error


##--------------------------------------

def extraer_reporte_de_unidades(
    descargas: dict[str, DescargaUnidad], reporte: str, mes: str,
    detalles_por_lado: dict[str, dict[str, Any]], columnas_por_mes: dict[str, dict[str, str]],
    unidades_sin_servicio: list[str], log: LogErrores,
) -> dict[str, dict[str, list[float] | None] | None]:
    """
    Lee el reporte ya bajado de cada unidad, en serie y en el orden de las unidades (asi las
    restricciones salen en el mismo orden). Regresa {unidad: valores por lado, o None si no se pudo};
    un fallo en una unidad no detiene a las demas (queda None y se registra).
    """
    valores_por_unidad: dict[str, dict[str, list[float] | None] | None] = {}

    for unidad, descarga in descargas.items():
        valores_por_unidad[unidad] = None

        if descarga.duplicado:
            registrar_error(log, "ARCHIVO_DUPLICADO", unidad, reporte, descarga.carpeta)

        if descarga.contenido is None:
            registrar_error(log, descarga.id_error, unidad, reporte, descarga.mensaje)
            continue

        try:
            valores, id_error, mensaje = extraer_lados_del_excel(io.BytesIO(descarga.contenido), detalles_por_lado, mes, columnas_por_mes)
            valores_por_unidad[unidad] = valores

            if id_error:
                # Si la unidad no maneja ese servicio, la etiqueta faltante es esperada, no una falla.
                if id_error == "ETIQUETA_NO_ENCONTRADA" and unidad in unidades_sin_servicio:
                    id_error = "SERVICIO_NO_APLICA"
                registrar_error(log, id_error, unidad, reporte, mensaje or descarga.carpeta)
        except Exception as error:
            registrar_error(log, "DESCARGA_FALLIDA", unidad, reporte, f"{descarga.carpeta} · {error}")
            valores_por_unidad[unidad] = None

    return valores_por_unidad
