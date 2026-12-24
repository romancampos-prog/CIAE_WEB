"""
Indicador mensual del Extractor: con los conteos ya hechos calcula el resultado del mes, lo
semaforiza y lo guarda como FTP (definitivo, o semanal si es un previo); o arma la respuesta de
"falta un archivo".
Usado en: services/extractor/generar_*_Services.py, services/extractor/subir_archivo_extractor_Services.py
"""
from datos.bd_ciae.guardar_mes_Datos import guardar_mes_definitivo
from datos.bd_ciae.semanal_Datos import borrar_mes_semanal, guardar_mes_semanal
from schemas.model.mapeo_extractor_Model import IndicadorExtractorMapeo
from services.calculo.formulas_Services import evaluar_formula
from services.calculo.resultado_unidades_Services import CLAVE_TOTAL, calcular_unidades
from services.extractor.promedio_diario_por_consultorio_Services import (
    DENOMINADOR_DIAS_HABILES, por_consultorio_y_dias, total_ooad_por_consultorio,
)
from services.semaforo.color_semaforo_Services import semaforizar_unidades
from shared.MESES import MESES_ESTANDAR
from shared.UNIDADES import FUERA_DEL_TOTAL_OOAD


def calcular_y_guardar_mes(indicador: str, mapeo: IndicadorExtractorMapeo, anio: int, mes_nombre: str,
                            numerador: dict, denominador: dict, numerador_solo_total: int = 0,
                            poblacion_usada: str | None = None, semana: int | None = None) -> dict:
    """
    Indicador mensual: resultado y semaforo del mes con los conteos ya hechos, guardado como FTP/IAAS.
    numerador_solo_total: casos sin unidad que suman al TOTAL_OOAD (DM 05); poblacion_usada: con
    que censo/poblacion se calculo, para la leyenda del Excel; semana: el mes es el previo de esa semana.
    """

    # Si el mapeo arma el numerador con una formula (Neonatal 04: nacidos vivos - defunciones),
    # se aplica por unidad; 'numerador' y 'denominador' son los conteos de cada archivo.
    formula_numerador = mapeo.reporte.operacion.numerador.strip()

    if formula_numerador != "numerador":
        conteos = numerador
        numerador = {}
        for unidad in dict.fromkeys([*conteos, *denominador]):
            numerador[unidad] = evaluar_formula(formula_numerador, conteos.get(unidad, 0), denominador.get(unidad, 0))

    # El denominador puede no ser de un archivo (Censo DM): sin catalogo ni campos extra.
    fuente_denominador = mapeo.reporte.denominador
    fuera_del_total = FUERA_DEL_TOTAL_OOAD.get(getattr(fuente_denominador, "catalogoUnidades", None), [])

    # HOSP 04: consultas / consultorios por unidad y dias habiles de denominador (como el oficial);
    # su TOTAL se calcula aparte, no sumando los cocientes.
    por_dias_habiles = mapeo.reporte.operacion.denominador.strip() == DENOMINADOR_DIAS_HABILES
    if por_dias_habiles:
        consultas, consultorios = numerador, denominador
        numerador, denominador, dias = por_consultorio_y_dias(consultas, consultorios, anio, mes_nombre)

    resultados = calcular_unidades(
        numerador, denominador, mapeo.reporte.operacion.resultado,
        excluidas_del_total=fuera_del_total,
        cero_es_sin_dato=bool((fuente_denominador.model_extra or {}).get("ceroEsSinDato")),
        numerador_solo_total=numerador_solo_total,
    )
    if por_dias_habiles:
        resultados[CLAVE_TOTAL] = total_ooad_por_consultorio(consultas, consultorios, dias, fuera_del_total)

    mes_num = MESES_ESTANDAR.index(mes_nombre) + 1
    semaforizadas = semaforizar_unidades(resultados, mapeo.semaforo, mes=mes_num)

    # El definitivo borra el semanal de ese mes
    if semana is None:
        guardar_mes_definitivo(indicador, str(anio), f"{mes_num:02d}", semaforizadas, poblacion_usada)
        borrar_mes_semanal(indicador, str(anio), f"{mes_num:02d}")
    else:
        guardar_mes_semanal(indicador, str(anio), f"{mes_num:02d}", semana, semaforizadas, poblacion_usada)

    total = semaforizadas[CLAVE_TOTAL]

    return {
        "indicador": indicador,
        "anio": anio,
        "mes": mes_nombre,
        "tipo": "mensual",
        "numerador_por_unidad": numerador,
        "denominador_por_unidad": denominador,
        "total": {"numerador": total.numerador, "denominador": total.denominador, "%": total.resultado, "desempeno": total.color},
        "corte_generado": False,
        "cortes_recalculados": [],
    }


##--------------------------------------

def resultado_pendiente(indicador: str, anio: int, mes_nombre: str, partes_del_mes: dict, aviso: str) -> dict:
    return {
        "indicador": indicador,
        "anio": anio,
        "mes": mes_nombre,
        "tipo": "mensual",
        "numerador_por_unidad": partes_del_mes.get("numerador", {}),
        "denominador_por_unidad": partes_del_mes.get("denominador", {}),
        "pendiente": aviso,
        "corte_generado": False,
        "cortes_recalculados": [],
    }
