"""
Archivo que trae todos los meses del año (Parte II: HOSP 05, 06 y 07): con una sola subida se
genera cada mes ya cerrado (HOSP 05 ademas necesita el IFU de ese mes como denominador); los que siguen abiertos no se guardan, para no mostrar datos a
medias. Volver a subir un corte mas nuevo actualiza los meses y agrega los que ya cerraron.
Usado en: services/extractor/subir_archivo_extractor_Services.py
"""
import pandas as pd

from datos.bd_ciae.extractor_Datos import guardar_parte_mes
from datos.excel_subido.lector_excel_Datos import LectorExcel
from datos.lectura_mapeo.mapeo_por_modulo_Datos import cargar_indicador_extractor
from services.extractor.catalogo_extractor_Services import archivo_denominador_aparte, nombre_archivo
from services.extractor.generar_con_denominador_anterior_Services import generar_con_denominador_anterior
from services.extractor.generar_mensual_Services import calcular_y_guardar_mes
from services.extractor.leer_archivo_extractor_Services import filas_que_cuentan
from services.extractor.valor_por_unidad_Services import valor_por_unidad
from shared.MESES import MESES_ESTANDAR


def _meses_cerrados(lector: LectorExcel, config: dict, anio: int) -> tuple[list[str], list[str]]:
    """(cerrados, abiertos): un mes sigue abierto si alguna unidad del catalogo lo trae abierto."""

    columnas = config["mesesEnElArchivo"]
    filas, _ = filas_que_cuentan(lector, config, anio, None)
    mes = pd.to_numeric(filas[columnas["mes"]], errors="coerce")
    esta_abierto = filas[columnas["estatus"]].astype(str).str.strip() == columnas["abierto"]

    todos = sorted(int(m) for m in mes.dropna().unique())
    abiertos = set(mes[esta_abierto].dropna().astype(int))

    return ([MESES_ESTANDAR[m - 1] for m in todos if m not in abiertos],
            [MESES_ESTANDAR[m - 1] for m in todos if m in abiertos])


##--------------------------------------

def _generar_indicador(indicador: str, anio: int, lector: LectorExcel) -> tuple[dict, list[str]]:
    mapeo = cargar_indicador_extractor(indicador)
    numerador = mapeo.reporte.numerador.model_dump()
    denominador = mapeo.reporte.denominador.model_dump()
    otro_archivo = archivo_denominador_aparte(indicador)

    # 1. Que meses del año ya estan cerrados en el archivo
    cerrados, abiertos = _meses_cerrados(lector, numerador, anio)

    if not cerrados:
        raise ValueError(f"El archivo no trae ningún mes cerrado de {anio}.")

    # 2. Cada mes cerrado se calcula y se guarda como cualquier mensual; si el denominador viene de
    #    otro archivo (HOSP 05: IFU) se guarda el numerador y se genera el mes que ya lo tenga.
    generados, sin_denominador = [], []

    for mes in cerrados:
        conteo = valor_por_unidad(lector, numerador, anio, mes)

        if not otro_archivo:
            calcular_y_guardar_mes(indicador, mapeo, anio, mes, conteo, valor_por_unidad(lector, denominador, anio, mes))
            generados.append(mes)
            continue

        partes = guardar_parte_mes(indicador, anio, mes, "numerador", conteo)

        if "denominador" in partes:
            calcular_y_guardar_mes(indicador, mapeo, anio, mes, conteo, partes["denominador"])
            generados.append(mes)
        elif generar_con_denominador_anterior(indicador, mapeo, anio, mes, conteo):
            generados.append(mes)
        else:
            sin_denominador.append(mes)

    detalle = ""

    if generados:
        detalle = f"Generado {generados[0]}." if len(generados) == 1 else f"Generados {len(generados)} meses: {generados[0]} a {generados[-1]}."
    if sin_denominador:
        detalle += f" Numerador guardado; falta subir el {nombre_archivo(otro_archivo)} de: {', '.join(sin_denominador)}."
    if abiertos:
        detalle += f" Sin generar por seguir abierto: {', '.join(abiertos)}."

    return {"indicador": indicador, "anio": anio, "tipo": "mensual", "detalle": detalle.strip()}, cerrados


##--------------------------------------

def generar_todo_el_anio(indicadores: list[str], anio: int, lector: LectorExcel) -> tuple[dict, str]:
    """
    Regresa (resultado por indicador, meses generados para el mensaje). Cada indicador va por
    su cuenta: si uno falla, los demas se guardan.
    """

    resultados = {}
    generados = set()

    for indicador in indicadores:
        try:
            resultados[indicador], meses = _generar_indicador(indicador, anio, lector)
            generados.update(meses)
        except (FileNotFoundError, KeyError, ValueError) as exc:
            resultados[indicador] = {"indicador": indicador, "anio": anio, "error": str(exc)}

    ordenados = sorted(generados, key=MESES_ESTANDAR.index)
    etiqueta = " a ".join(dict.fromkeys([ordenados[0], ordenados[-1]])) if ordenados else ""

    return resultados, etiqueta
