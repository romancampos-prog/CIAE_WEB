"""
Bajar un reporte SIAIS de la carpeta del FTP de cada una de las 46 unidades, repartiendo las
unidades entre las conexiones abiertas (cada conexion atiende una unidad a la vez: ftplib no se
puede compartir entre hilos). Solo baja: leer el Excel y registrar errores va despues, en serie y
en el orden de siempre (services/ftp/extraer_reporte_ftp_Services.py).
Usado en: services/ftp/extraer_indicador_ftp_Services.py
"""
from concurrent.futures import ThreadPoolExecutor
from ftplib import FTP
from queue import Queue

from compartido.ftp_imss.catalogo_reportes_ftp_Datos import es_de_piramides
from compartido.ftp_imss.navegacion_ftp_Datos import descargar_archivo, navegar_alguna_ruta
from compartido.ftp_imss.reportes_siais_ftp_Datos import elegir_archivo_del_periodo, listar_reportes, rutas_de_la_unidad
from schemas.model.generacion_ftp_Model import DescargaUnidad
from shared.UNIDADES import CLAVE_UNIDADES_F, NOMBREUNIDADESARCHIVO, UNIDADES_FINALES, UNIDADES_PREVIOS

# La clave del catalogo, no la de la carpeta mensual: no siempre coinciden
# (Salvatierra: carpeta 111302, PB02 111303).
_CLAVE_POR_UNIDAD = {nombre: clave for clave, nombre in CLAVE_UNIDADES_F.items()}


def descargar_reporte_de_unidades(conexiones: list[FTP], reporte: str, ano: str, mes: str, semana: int | None) -> dict[str, DescargaUnidad]:
    """Regresa {unidad: lo que se bajo o por que no}, en el orden de NOMBREUNIDADESARCHIVO."""

    unidades_ruta = UNIDADES_PREVIOS if semana is not None else UNIDADES_FINALES
    libres: Queue[FTP] = Queue()

    for ftp in conexiones:
        libres.put(ftp)

    def bajar_con_conexion_libre(unidad_ruta: str, unidad: str) -> DescargaUnidad:
        ftp = libres.get()
        try:
            return _descargar_de_unidad(ftp, reporte, ano, mes, semana, unidad_ruta, unidad)
        finally:
            libres.put(ftp)

    # map regresa en el orden de entrada aunque las unidades terminen en otro orden
    with ThreadPoolExecutor(max_workers=len(conexiones)) as hilos:
        descargas = list(hilos.map(bajar_con_conexion_libre, unidades_ruta, NOMBREUNIDADESARCHIVO))

    return dict(zip(NOMBREUNIDADESARCHIVO, descargas))


##--------------------------------------

def _descargar_de_unidad(ftp: FTP, reporte: str, ano: str, mes: str, semana: int | None, unidad_ruta: str, unidad: str) -> DescargaUnidad:
    """Navega a la carpeta del reporte en la unidad, elige el archivo del periodo y lo baja a memoria."""

    # Las rutas salen de compartido/ftp_imss/catalogo_ftp.json (piramides: una sola carpeta del año, sin mes ni semana).
    rutas = rutas_de_la_unidad(reporte, ano, mes, unidad_ruta, semana)
    carpeta = rutas[0]
    duplicado = False

    try:
        carpeta, navegacion = navegar_alguna_ruta(ftp, rutas)

        if not navegacion.ok:
            return DescargaUnidad(carpeta, id_error="RUTA_INVALIDA",
                                  mensaje=f"{carpeta}  ✗ fallo en: '{navegacion.segmento_fallido}' — {navegacion.diagnostico}")

        de_piramides = es_de_piramides(reporte)
        clave = _CLAVE_POR_UNIDAD.get(unidad) if de_piramides else None

        if de_piramides and not clave:
            return DescargaUnidad(carpeta, id_error="ARCHIVO_NO_ENCONTRADO",
                                  mensaje=f"{carpeta} · la unidad no tiene clave en CLAVE_UNIDADES_F")

        archivos = listar_reportes(ftp, reporte, clave)
        duplicado = len(archivos) > 1

        if not archivos:
            return DescargaUnidad(carpeta, id_error="ARCHIVO_NO_ENCONTRADO", mensaje=carpeta)

        archivo = elegir_archivo_del_periodo(archivos, ano, mes)

        return DescargaUnidad(carpeta, contenido=descargar_archivo(ftp, archivo).getvalue(), duplicado=duplicado)
    except Exception as error:
        return DescargaUnidad(carpeta, duplicado=duplicado, id_error="DESCARGA_FALLIDA", mensaje=f"{carpeta} · {error}")
