"""
Consulta tipada de lo guardado en BD_CIAE para las graficas y el Excel: el reporte del año
(con sus cortes del Extractor) y el semanal (previo) de FTP y del Extractor.
Usado en: services/grafica/*, services/excel/leer_hoja_excel_Services.py
"""
from datos.bd_ciae.archivos_bd_ciae_Datos import leer_json_para_actualizar, ruta_definitivo
from datos.bd_ciae.semanal_Datos import leer_semanal_indicador
from schemas.model.reporte_guardado_Model import MesReporte, ReporteIndicador, ReportePrevio
from services.extractor.catalogo_extractor_Services import indicadores_extractor_de_corte
from shared.MESES import MESES_ESTANDAR


def normalizar_meses(bloque_meses: dict, envuelto: bool = True) -> dict:
    """
    {mes: {"Poblacion", "Reporte": {unidad: datos}}} con el semaforo siempre como "desempeno"
    (algunos meses viejos de FTP lo guardaron como "color"). envuelto=False es el MESES crudo
    del Extractor de corte, que se guarda plano ({mes: {unidad: datos}}): se envuelve aqui,
    solo en memoria.
    """
    return {
        mes: {
            "Poblacion": contenido.get("Poblacion") if envuelto else None,
            "Reporte": {
                unidad: (
                    {**vals, "desempeno": vals["color"]}
                    if isinstance(vals, dict) and "color" in vals and "desempeno" not in vals
                    else vals
                )
                for unidad, vals in (contenido.get("Reporte", {}) if envuelto else contenido).items()
            },
        }
        for mes, contenido in bloque_meses.items()
    }


##--------------------------------------

def cargar_reporte_indicador(indicador: str, ano: str) -> tuple[ReporteIndicador, dict[str, MesReporte]] | None:
    """
    (reporte, cortes) de un indicador/año, o None si no existe. cortes es CORTES.MESES ya
    tipado (solo el Extractor de corte lo trae; en los demas queda {}).
    """

    ruta = ruta_definitivo(indicador, ano)

    if not ruta.exists():
        return None

    datos = leer_json_para_actualizar(ruta, {})

    datos["MESES"] = normalizar_meses(datos.get("MESES", {}), envuelto=datos.get("INDICADOR") not in indicadores_extractor_de_corte())
    reporte = ReporteIndicador.model_validate(datos)

    if reporte.INDICADOR != indicador:
        return None

    cortes_guardados = normalizar_meses(datos.get("CORTES", {}).get("MESES", {}))
    cortes = {mes: MesReporte.model_validate(contenido) for mes, contenido in cortes_guardados.items()}

    return reporte, cortes


##--------------------------------------

def cargar_semanal(indicador: str, ano: str) -> ReportePrevio | None:
    """El semanal (previo) del año, o None si no hay ningun mes semanal guardado."""
    crudo = leer_semanal_indicador(indicador, ano)

    if not crudo.get("MES"):
        return None

    semanas = {mes: contenido.get("Semana") for mes, contenido in crudo["MES"].items()}
    crudo["MES"] = {mes: {**contenido, "Semana": semanas[mes]} for mes, contenido in normalizar_meses(crudo["MES"]).items()}
    return ReportePrevio.model_validate(crudo)


##--------------------------------------

def previo_por_mostrar(indicador: str, ano: str, definitivos: dict[str, MesReporte]) -> ReportePrevio | None:
    """El previo del mes que sigue al ultimo definitivo, con su semana; None si no lo hay."""
    semanal = cargar_semanal(indicador, ano)

    if semanal is None or not definitivos:
        return None

    # Por calendario y no por el orden del JSON: un mes que se lleno despues queda al final
    siguiente = max(MESES_ESTANDAR.index(mes) for mes in definitivos) + 1
    mes = MESES_ESTANDAR[siguiente] if siguiente < len(MESES_ESTANDAR) else None

    if mes not in semanal.MES:
        return None

    return ReportePrevio(SEMANA=semanal.MES[mes].Semana or semanal.SEMANA, MES={mes: semanal.MES[mes]})
