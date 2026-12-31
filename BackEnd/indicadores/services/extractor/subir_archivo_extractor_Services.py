"""
Subir el Excel de un mes de un archivo del Extractor (SUI-13, Egresos TOCO, Nacimientos,
Defunciones...): se procesa para los indicadores que el mapeo le asigna a ESE archivo, cada uno
segun su periodicidad:
  - de corte (Semestral Anualizado: EH 03, DM 04) -> generar_corte_Services (por fecha de ingreso)
  - mensual del mismo archivo (MT 03)             -> generar_mensual_Services
  - mensual con dos archivos o anualizado (Neonatal 06) -> generar_por_partes_Services
  - mensual con desfase (Neonatal 04)             -> generar_con_desfase_Services
  - anualizado con el Censo DM (DM 05)            -> generar_anualizado_censo_Services
  - archivo con todo el año (Parte II: HOSP 06/07) -> generar_todo_el_anio_Services
Con 'semana' el mes todavia no cierra: todo se guarda aparte, como previo, hasta que llegue el
definitivo (sin semana).
Usado en: Controller/extractor_Controller.py
"""
from fastapi import HTTPException

from datos.excel_subido.lector_excel_Datos import LectorExcel
from datos.lectura_mapeo.mapeo_indicadores_Datos import catalogo_archivos_extractor
from datos.lectura_mapeo.mapeo_por_modulo_Datos import cargar_indicador_extractor
from schemas.model.mapeo_extractor_Model import FuenteExtractor
from services.extractor.catalogo_extractor_Services import (
    ANUALIZADO, archivo_denominador_aparte, archivos_del_indicador, columnas_periodo, indicadores_extractor, tiene_desfase,
    trae_todo_el_anio, usa_censo_dm,
)
from compartido.auditoria_Services import registrar
from compartido.validar_archivo_Services import validar_archivo_subido
from services.extractor.estado_archivos_Services import pide_confirmar_mes
from services.extractor.generar_anualizado_censo_Services import procesar_anualizado_con_censo
from services.extractor.generar_con_desfase_Services import procesar_con_desfase
from services.extractor.generar_corte_Services import procesar_corte
from services.extractor.generar_mensual_Services import calcular_y_guardar_mes
from services.extractor.generar_por_partes_Services import procesar_mes_por_partes
from services.extractor.guardar_partes_Services import guardar_partes
from services.extractor.mes_repetido_Services import validar_que_no_repita_otro_mes
from services.extractor.previo_permitido_Services import validar_semana, validar_sin_definitivo
from services.extractor.reemplazo_con_admin_Services import exigir_admin_para_reemplazar
from services.extractor.validar_fecha_de_corte_Services import validar_fecha_de_corte
from services.extractor.validar_fecha_por_renglon_Services import validar_fecha_por_renglon
from services.extractor.validar_periodo_portada_Services import validar_periodo_portada
from services.extractor.generar_todo_el_anio_Services import generar_todo_el_anio
from services.extractor.valor_por_unidad_Services import valor_por_unidad
from shared.MESES import MESES_ESTANDAR, texto_del_mes
from shared.reglas_periodicidad import clave_periodicidad, es_periodicidad_de_corte

# Lo que el Extractor sabe procesar hoy; otra periodicidad en un indicador
# "Extractor" es un error claro, no un guardado a medias.
PERIODICIDADES_CORTE_SOPORTADAS  = {"semestral anualizado"}   # ventana_corte solo arma Junio/Diciembre

PERIODICIDADES_MENSUAL_SOPORTADAS = {"mensual", "mensual mensual acumulado", "mensual anualizado"}


def _procesar_indicador(indicador: str, anio: int, mes_nombre: str, lector: LectorExcel, archivo: str, semana: int | None) -> dict:
    mapeo = cargar_indicador_extractor(indicador)
    periodicidad = clave_periodicidad(mapeo.periodicidad)

    if es_periodicidad_de_corte(mapeo.periodicidad):
        if periodicidad not in PERIODICIDADES_CORTE_SOPORTADAS:
            raise ValueError(f"{indicador}: la periodicidad '{mapeo.periodicidad}' no está soportada por el Extractor.")
        return procesar_corte(indicador, mapeo, anio, mes_nombre, lector, archivo, semana)

    if periodicidad not in PERIODICIDADES_MENSUAL_SOPORTADAS:
        raise ValueError(f"{indicador}: la periodicidad '{mapeo.periodicidad}' no está soportada por el Extractor.")
    if usa_censo_dm(mapeo):
        return procesar_anualizado_con_censo(indicador, mapeo, anio, mes_nombre, lector, archivo, semana)
    if tiene_desfase(mapeo):
        return procesar_con_desfase(indicador, mapeo, anio, mes_nombre, lector, archivo, semana)
    # Anualizado necesita guardar los conteos de cada mes para sumar la ventana, aunque salgan del mismo archivo.
    if archivo_denominador_aparte(indicador) or periodicidad == ANUALIZADO:
        return procesar_mes_por_partes(indicador, mapeo, anio, mes_nombre, lector, archivo, semana)

    if not isinstance(mapeo.reporte.denominador, FuenteExtractor):
        raise ValueError(f"{indicador}: un indicador mensual del Extractor necesita el denominador del mismo archivo (fuente 'extractor').")

    numerador   = valor_por_unidad(lector, mapeo.reporte.numerador.model_dump(), anio, mes_nombre)
    denominador = valor_por_unidad(lector, mapeo.reporte.denominador.model_dump(), anio, mes_nombre)

    # El archivo que sale de una consulta por fechas no dice de que mes es.
    if catalogo_archivos_extractor().get(archivo, {}).get("periodo"):
        validar_que_no_repita_otro_mes(indicador, anio, mes_nombre, numerador, denominador)

    resultado = calcular_y_guardar_mes(indicador, mapeo, anio, mes_nombre, numerador, denominador, semana=semana)
    # Con un solo archivo no hay partes que juntar: aqui solo queda dicho de que semana es
    guardar_partes(indicador, anio, mes_nombre, archivo, [], semana)
    return resultado


##--------------------------------------

def respuesta_de_subida(resultados: dict, periodo: str, usuario: str | None, detalle_auditoria: str) -> tuple[str, dict]:
    """
    Cada indicador se procesa por separado: si todos fallaron (ej. el archivo es de otro mes)
    es un error de la subida; si solo algunos, los demas ya quedaron guardados.
    """

    fallidos = {ind: r["error"] for ind, r in resultados.items() if "error" in r}
    procesados = [ind for ind in resultados if ind not in fallidos]

    if not procesados:
        raise HTTPException(status_code=422, detail="\n".join(dict.fromkeys(fallidos.values())))

    cortes_recalc = sorted({c for r in resultados.values() for c in r.get("cortes_recalculados", [])})
    registrar(
        "SUBIDA_ARCHIVO",
        usuario=usuario,
        detalle=f"{detalle_auditoria} indicadores={procesados}"
                + (f" fallidos={list(fallidos)}" if fallidos else "")
                + (f" cortes_recalculados={cortes_recalc}" if cortes_recalc else ""),
    )

    mensaje = f"{periodo} procesado para {', '.join(procesados)}"

    if any(r.get("corte_generado") for r in resultados.values()):
        mensaje += " (corte generado)"
    if cortes_recalc:
        mensaje += f" -- se recalculó también el corte de {', '.join(cortes_recalc)}, que ya estaba cerrado"
    if fallidos:
        mensaje += f" -- no se pudo procesar {', '.join(fallidos)}"

    return mensaje, resultados


##--------------------------------------

def validar_mes(mes: str) -> None:
    if mes not in MESES_ESTANDAR:
        raise HTTPException(status_code=400, detail=f"Mes invalido: '{mes}' -- debe ser uno de {MESES_ESTANDAR}")


##--------------------------------------

def generar_archivo_mensual(usuario: str | None, anio: int, mes: str, nombre_archivo: str, contenido: bytes, peso: int,
                            archivo: str, password: str = "", semana: int | None = None,
                            guardar_incompleto: bool = False) -> tuple[str, dict]:
    """
    Endpoint de subir el Excel de un mes de un archivo base: se procesa para los
    indicadores que el mapeo le asigna a ESE archivo, leyendo cada hoja una sola vez. Si uno
    falla, los demas se guardan igual (su resultado trae "error" en vez de los conteos).
    semana: el mes no ha cerrado y el archivo es el avance de esa semana; None = es el definitivo.
    guardar_incompleto: el usuario ya confirmo que es el definitivo aunque no llegue al cierre.
    """

    # 1. Validar el mes y el archivo subido
    validar_mes(mes)
    validar_archivo_subido(contenido, peso, nombre_archivo, archivo)
    if semana is not None:
        validar_semana(archivo, semana)

    # 2. Que indicadores alimenta el archivo (sale del mapeo)
    archivos_base = []
    indicadores = []

    for indicador in indicadores_extractor():
        archivos_del_ind = archivos_del_indicador(indicador)
        archivos_base += [clave for clave in archivos_del_ind if clave not in archivos_base]
        if archivo in archivos_del_ind:
            indicadores.append(indicador)

    if archivo not in archivos_base:
        raise ValueError(f"'{archivo}' no es un archivo del Extractor -- opciones: {archivos_base}")

    # 3. Un avance nunca reemplaza al definitivo; y si el archivo no trae fecha, reemplazar un mes
    #    ya cargado lo autoriza un administrador
    ficha_archivo = catalogo_archivos_extractor().get(archivo, {})
    if semana is not None:
        validar_sin_definitivo(archivo, anio, mes)
    elif pide_confirmar_mes(ficha_archivo):
        exigir_admin_para_reemplazar(archivo, anio, mes, password)

    # 4. Que diga de que mes es y no sea de otro: por la fecha de corte (IFU) o el periodo (INDOCE)
    #    de la portada, o por las columnas de mes y año (los demas del Extractor)
    lector = LectorExcel(contenido)
    if ficha_archivo.get("fechaDeCorte"):
        validar_fecha_de_corte(lector, ficha_archivo["fechaDeCorte"], anio, mes)
    if ficha_archivo.get("periodoEnPortada"):
        validar_periodo_portada(lector, ficha_archivo["periodo"], anio, mes, semana)
    if ficha_archivo.get("fechaPorRenglon"):
        validar_fecha_por_renglon(lector, ficha_archivo["fechaPorRenglon"], columnas_periodo(archivo), anio, mes, semana, guardar_incompleto)

    # 5. Procesar cada indicador por su cuenta
    resultados = {}

    # El archivo de todo el año no depende del mes elegido en la pagina: genera los cerrados.
    if trae_todo_el_anio(archivo):
        resultados, mes = generar_todo_el_anio(indicadores, anio, lector)
        indicadores = []

    for indicador in indicadores:
        try:
            resultados[indicador] = _procesar_indicador(indicador, anio, mes, lector, archivo, semana)
        except (FileNotFoundError, KeyError, ValueError) as exc:
            resultados[indicador] = {"indicador": indicador, "anio": anio, "mes": mes, "error": str(exc)}

    # 6. Auditar y armar el mensaje
    periodo = texto_del_mes(mes, anio, semana)
    return respuesta_de_subida(
        resultados, periodo, usuario,
        f"archivo=extractor-{archivo}({periodo}, {nombre_archivo}) bytes={len(contenido)}",
    )
