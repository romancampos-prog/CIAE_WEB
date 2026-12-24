"""
Lo que pide la pagina de Generar FTP: los indicadores (con los reportes SIAIS que lee cada
uno), los meses que ya estan generados y la semana de los meses con previo.
Usado en: Controller/ftp_Controller.py
"""
from compartido.ftp_imss.catalogo_reportes_ftp_Datos import codigo_base
from datos.bd_ciae.historico_indicador_Datos import meses_con_datos
from datos.bd_ciae.semanal_Datos import leer_semanal_indicador
from datos.lectura_mapeo.mapeo_por_modulo_Datos import cargar_indicador_ftp
from schemas.model.mapeo_ftp_Model import FuenteArchivosFTP
from schemas.model.pagina_generar_Model import IndicadorGenerarFTP
from services.informacion.lista_indicadores_Services import indicadores_del_modulo
from shared.MESES import MESES_ESTANDAR


def indicadores_para_generar() -> list[IndicadorGenerarFTP]:
    """Lo comun del mapeo de cada indicador de FTP mas los reportes SIAIS que lee."""
    lista = []

    for base in indicadores_del_modulo("ftp"):
        reporte = cargar_indicador_ftp(base.indicador).reporte
        # "CP03_A"/"CP03_B" son dos hojas del mismo reporte: se lista una vez como "CP03".
        reportes = []

        for fuente in (reporte.numerador, reporte.denominador):
            if not isinstance(fuente, FuenteArchivosFTP):
                continue

            for codigo in fuente.archivo:
                if codigo_base(codigo) not in reportes:
                    reportes.append(codigo_base(codigo))

        lista.append(IndicadorGenerarFTP(**base.model_dump(), reportes=reportes))

    return lista


##--------------------------------------

def meses_generados_ftp(indicador: str, ano: str) -> list[str]:
    """Meses definitivos ya guardados del indicador ("01".."12"), para marcarlos en la pagina."""
    return meses_con_datos(indicador, ano)


##--------------------------------------

def semanas_previas_ftp(indicador: str, ano: str) -> dict[str, int]:
    """Semana con la que se saco el previo de cada mes ({"09": 3}); vacio si no hay previos."""
    semanal = leer_semanal_indicador(indicador, ano)

    # Los previos guardados antes no traen "Semana" por mes: queda la del archivo
    return {
        f"{MESES_ESTANDAR.index(mes) + 1:02d}": dato.get("Semana", semanal.get("SEMANA"))
        for mes, dato in semanal.get("MES", {}).items()
    }
