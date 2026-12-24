"""
Indicador mensual con numerador y denominador en archivos distintos, o anualizado (Neonatal 06):
cada archivo guarda su lado y el mes se genera cuando ya esta lo que falta; el anualizado suma
la ventana de 12 meses y genera o recalcula los 11 meses siguientes. El previo de una semana solo
genera el suyo.
Usado en: services/extractor/subir_archivo_extractor_Services.py
"""
from datos.bd_ciae.extractor_Datos import leer_partes
from datos.excel_subido.lector_excel_Datos import LectorExcel
from datos.lectura_mapeo.mapeo_indicadores_Datos import catalogo_archivos_extractor
from schemas.model.mapeo_extractor_Model import IndicadorExtractorMapeo
from services.extractor.catalogo_extractor_Services import ANUALIZADO, nombre_archivo
from services.extractor.generar_con_denominador_anterior_Services import generar_con_denominador_anterior
from services.extractor.generar_mensual_Services import calcular_y_guardar_mes, resultado_pendiente
from services.extractor.guardar_partes_Services import guardar_partes
from services.extractor.mes_repetido_Services import validar_que_no_repita_otra_parte
from services.extractor.partes_para_generar_Services import partes_para_generar, semana_del_previo
from services.extractor.rellenar_meses_siguientes_Services import rellenar_meses_siguientes
from services.extractor.valor_por_unidad_Services import valor_por_unidad
from shared.MESES import mes_desplazado, texto_del_mes
from shared.reglas_periodicidad import clave_periodicidad


def _aviso_lado_faltante(mapeo: IndicadorExtractorMapeo, partes_del_mes: dict, mes_nombre: str, semana: int | None) -> str | None:
    faltan = [lado for lado in ("numerador", "denominador") if lado not in partes_del_mes]

    if not faltan:
        return None

    fuente_faltante = mapeo.reporte.numerador if faltan[0] == "numerador" else mapeo.reporte.denominador
    archivo_faltante = nombre_archivo(fuente_faltante.archivo)
    return f"Se generará al subir el {archivo_faltante} de {mes_nombre}{f' (semana {semana})' if semana else ''}."


##--------------------------------------

def _generar_anualizado(indicador: str, mapeo: IndicadorExtractorMapeo, anio: int, mes_nombre: str,
                        semana: int | None) -> tuple[dict | None, list[str]]:
    """Suma los 12 meses de la ventana y guarda el mes; (None, meses que faltan) si la ventana no esta completa."""

    partes_por_anio = partes_para_generar(indicador, anio, mes_nombre, semana)
    ventana = [mes_desplazado(mes_nombre, anio, -k) for k in range(11, -1, -1)]
    faltan = []

    for mes, anio_mes in ventana:
        partes_del_mes = partes_por_anio[anio_mes].get(mes, {})
        if "numerador" not in partes_del_mes or "denominador" not in partes_del_mes:
            faltan.append(f"{mes} {anio_mes}")

    if faltan:
        return None, faltan

    numerador, denominador = {}, {}

    for mes, anio_mes in ventana:
        partes_del_mes = partes_por_anio[anio_mes][mes]
        for unidad, cantidad in partes_del_mes["numerador"].items():
            numerador[unidad] = numerador.get(unidad, 0) + cantidad
        for unidad, cantidad in partes_del_mes["denominador"].items():
            denominador[unidad] = denominador.get(unidad, 0) + cantidad

    return calcular_y_guardar_mes(indicador, mapeo, anio, mes_nombre, numerador, denominador, semana=semana), []


##--------------------------------------

def _generar_meses_siguientes(indicador: str, mapeo: IndicadorExtractorMapeo, anio: int, mes_nombre: str) -> list[str]:
    """
    El mes entra en la ventana de los 11 siguientes: si ya estaban completos se recalculan, y si era
    el que les faltaba se generan (el que solo tiene previo se rehace como previo).
    """
    generados = []

    for k in range(1, 12):
        mes, anio_mes = mes_desplazado(mes_nombre, anio, k)
        semana = semana_del_previo(indicador, anio_mes, mes, mapeo.reporte.numerador.archivo)
        resultado, _ = _generar_anualizado(indicador, mapeo, anio_mes, mes, semana)
        if resultado:
            generados.append(texto_del_mes(mes, anio_mes, semana))

    return generados


##--------------------------------------

def procesar_mes_por_partes(indicador: str, mapeo: IndicadorExtractorMapeo, anio: int, mes_nombre: str,
                             lector: LectorExcel, archivo: str, semana: int | None = None) -> dict:
    """
    Indicador mensual con numerador y denominador en archivos distintos (Neonatal 06:
    Defunciones / Nacimientos) o anualizado: cuenta el lado que trae este archivo, lo guarda
    y, si ya esta lo que falta, genera el mes. Da igual que archivo se suba primero.
    """

    # 1. Conteo del lado (o los dos) que trae este archivo
    partes_del_archivo = []

    for lado, fuente in (("numerador", mapeo.reporte.numerador), ("denominador", mapeo.reporte.denominador)):
        if fuente.archivo == archivo:
            valores = valor_por_unidad(lector, fuente.model_dump(), anio, mes_nombre)

            # El archivo que sale de una consulta por fechas no dice de que mes es.
            if catalogo_archivos_extractor().get(archivo, {}).get("periodo"):
                validar_que_no_repita_otra_parte(leer_partes(indicador, anio), mes_nombre, lado, valores)

            partes_del_archivo.append({"anio": anio, "mes": mes_nombre, "lado": lado, "conteo": valores})

    guardar_partes(indicador, anio, mes_nombre, archivo, partes_del_archivo, semana)
    partes = partes_para_generar(indicador, anio, mes_nombre, semana)[anio].get(mes_nombre, {})

    # 2. No anualizado: el mes se genera con sus dos lados
    if clave_periodicidad(mapeo.periodicidad) != ANUALIZADO:
        # Si este archivo es el denominador, los meses siguientes que no tienen el suyo lo aprovechan.
        if getattr(mapeo.reporte.denominador, "archivo", None) == archivo:
            rellenar_meses_siguientes(indicador, mapeo, anio, mes_nombre)

        aviso = _aviso_lado_faltante(mapeo, partes, mes_nombre, semana)
        if not aviso:
            return calcular_y_guardar_mes(indicador, mapeo, anio, mes_nombre, partes["numerador"], partes["denominador"], semana=semana)

        con_anterior = "numerador" in partes and generar_con_denominador_anterior(indicador, mapeo, anio, mes_nombre, partes["numerador"], semana)
        return con_anterior or resultado_pendiente(indicador, anio, mes_nombre, partes, aviso)

    # 3. Anualizado: el mes se reporta con sus ultimos 12 meses y, si ya es el definitivo, entra en
    #    la ventana de los 11 siguientes
    resultado, faltan = _generar_anualizado(indicador, mapeo, anio, mes_nombre, semana)
    otros = _generar_meses_siguientes(indicador, mapeo, anio, mes_nombre) if semana is None else []

    if len(otros) == 1:
        tambien = f" También quedó generado {otros[0]}."
    elif otros:
        tambien = f" También quedaron generados {', '.join(otros)}."
    else:
        tambien = ""

    if resultado:
        inicio = mes_desplazado(mes_nombre, anio, -11)
        return {**resultado, "detalle": f"Suma de {inicio[0]} {inicio[1]} a {mes_nombre} {anio}.{tambien}"}

    aviso = _aviso_lado_faltante(mapeo, partes, mes_nombre, semana) or (
        f"Se guardó {mes_nombre} {anio}. Para reportarlo "
        f"{'falta 1' if len(faltan) == 1 else f'faltan {len(faltan)}'} de sus 12 meses: {', '.join(faltan)}.")

    return resultado_pendiente(indicador, anio, mes_nombre, partes, aviso + tambien)
