"""
Lo que aporta cada unidad de un archivo del Extractor segun el bloque del mapeo: lo normal es
contar las filas que pasan los filtros; con "sumarHorasEntre" se suman las horas de estancia
(HOSP 01: horas paciente) y con "sumarColumna" se suman una o varias columnas, por las horas
del mes (HOSP 01: camas del IFU x dias x 24 = horas cama) o por los dias habiles que dice el
mapeo (HOSP 04: consultorios del IFU x 20 dias habiles; HOSP 09: salas x 12 h x dias habiles del
periodo). Con "sumarOcupacion" se suman las horas de cirugia dentro del horario diurno (HOSP 09).
Usado en: services/extractor/generar_por_partes_Services.py, services/extractor/subir_archivo_extractor_Services.py
"""
import calendar

import pandas as pd

from datos.excel_subido.lector_excel_Datos import LectorExcel
from services.extractor.conteo_por_unidad_Services import contar_por_unidad
from services.extractor.dias_habiles_periodo_Services import dias_habiles_del_periodo, es_dia_habil
from services.extractor.leer_archivo_extractor_Services import columnas_a_sumar, filas_que_cuentan, horas_entre, leer_fecha
from shared.MESES import MESES_ESTANDAR, mes_desplazado

# Que mes da los dias de "horas del mes". El oficial de HOSP 01 usa los del mes ANTERIOR
# (enero con 31 de diciembre, marzo con 28 de febrero), aunque la ficha diga "dias del periodo".
MES_DE_LOS_DIAS = {"ANTERIOR": -1, "MISMO": 0}


def _sumar_horas(lector: LectorExcel, config: dict, anio: int, mes_nombre: str) -> dict[str, float]:
    """{unidad: horas de estancia}; solo suman las estancias positivas (la ficha excluye negativas, nulas y sin egreso)."""

    regla = config["sumarHorasEntre"]
    filas, catalogo = filas_que_cuentan(lector, config, anio, mes_nombre)
    horas = horas_entre(filas, regla["inicio"], regla["fin"])
    por_unidad = horas[horas > 0].groupby(filas["unidad"]).sum()

    # 4 decimales (no 2): las horas van en minutos (1/60) y el TOTAL_OOAD, que se redondea a 2
    # al sumar, saldria 0.01 distinto del oficial si cada unidad ya viniera redondeada.
    return {nombre: round(float(por_unidad.get(nombre, 0)), 4) for nombre in catalogo.values()}


##--------------------------------------

def _sumar_ocupacion(lector: LectorExcel, config: dict, anio: int, mes_nombre: str) -> dict[str, float]:
    """
    {unidad: horas de quirofano usadas} (HOSP 09): de cada cirugia en dia habil, la parte entre
    'desdeHora' y 'hastaHora' (horas en decimal: 14.5 = 14:30) mas 'minutosExtra' de preparacion
    y limpieza; las que quedan fuera del horario no cuentan.
    """

    regla = config["sumarOcupacion"]
    filas, catalogo = filas_que_cuentan(lector, config, anio, mes_nombre)
    filas = filas[es_dia_habil(leer_fecha(filas[regla["fecha"]]), anio)]

    inicio = pd.to_numeric(filas[regla["inicio"]], errors="coerce")
    fin = pd.to_numeric(filas[regla["fin"]], errors="coerce")
    fin = fin.where(fin >= inicio, fin + 24)   # termino al dia siguiente

    dentro = fin.clip(upper=regla["hastaHora"]) - inicio.clip(lower=regla["desdeHora"])
    horas = (dentro + regla["minutosExtra"] / 60).where(dentro > 0, 0)
    por_unidad = horas.groupby(filas["unidad"]).sum()

    return {nombre: round(float(por_unidad.get(nombre, 0)), 4) for nombre in catalogo.values()}


##--------------------------------------

def _horas_del_mes(anio: int, mes_nombre: str, cual: str) -> int:
    if cual not in MES_DE_LOS_DIAS:
        raise ValueError(f"multiplicarPorHorasDelMes '{cual}' no existe -- opciones: {list(MES_DE_LOS_DIAS)}")

    mes, anio_del_mes = mes_desplazado(mes_nombre, anio, MES_DE_LOS_DIAS[cual])
    return calendar.monthrange(anio_del_mes, MESES_ESTANDAR.index(mes) + 1)[1] * 24


##--------------------------------------

def _dias_del_mes(anio: int, mes_nombre: str, cual: str) -> int:
    return _horas_del_mes(anio, mes_nombre, cual) // 24


##--------------------------------------

def _numeros_de_columna(columna):
    """La columna como numeros (con coma de miles o como texto); lo que no sea numero cuenta como 0."""
    valores = columna.astype(str).str.strip().str.replace(",", "", regex=False)
    return valores.where(valores.str.fullmatch(r"-?\d+(\.\d+)?")).astype(float).fillna(0)


##--------------------------------------

def multiplicador_del_mes(regla: dict, anio: int, mes_nombre: str) -> int:
    """Por cuanto se multiplica la columna sumada en ese mes (horas, dias o dias habiles); 1 si no se pide."""
    if regla.get("multiplicarPorHorasDelMes"):
        return _horas_del_mes(anio, mes_nombre, regla["multiplicarPorHorasDelMes"])
    # HOSP 05: cada cama esta disponible todos los dias del periodo (26 al 25).
    if regla.get("multiplicarPorDiasDelMes"):
        return _dias_del_mes(anio, mes_nombre, regla["multiplicarPorDiasDelMes"])
    # HOSP 04: dias habiles del periodo (26 al 25), calculados cada mes con los festivos del año.
    if regla.get("multiplicarPorDiasHabilesDelPeriodo"):
        return dias_habiles_del_periodo(anio, mes_nombre)
    if regla.get("multiplicarPorDiasHabiles"):
        return regla["multiplicarPorDiasHabiles"]
    # HOSP 09: cada sala esta disponible estas horas en cada dia habil del periodo.
    if regla.get("multiplicarPorHorasPorDiaHabil"):
        return regla["multiplicarPorHorasPorDiaHabil"] * dias_habiles_del_periodo(anio, mes_nombre)
    return 1


##--------------------------------------

def _sumar_columna(lector: LectorExcel, config: dict, anio: int, mes_nombre: str) -> dict[str, int | float]:
    """
    {unidad: suma de la(s) columna(s)}, multiplicada por las horas del mes (camas 60202 del IFU
    x dias x 24) o por los dias habiles del mapeo (consultorios del IFU x 20) si lo pide.
    Unidad que no aparece en el archivo = 0.
    """

    regla = config["sumarColumna"]
    filas, catalogo = filas_que_cuentan(lector, config, anio, mes_nombre)
    numeros = sum(_numeros_de_columna(filas[columna]) for columna in columnas_a_sumar(regla))
    por_unidad = numeros.groupby(filas["unidad"]).sum()

    multiplicador = multiplicador_del_mes(regla, anio, mes_nombre)
    resultado = {}

    for nombre in catalogo.values():
        valor = float(por_unidad.get(nombre, 0)) * multiplicador
        resultado[nombre] = int(valor) if valor.is_integer() else round(valor, 2)

    return resultado


##--------------------------------------

def valor_por_unidad(lector: LectorExcel, config: dict, anio: int, mes_nombre: str) -> dict[str, int | float]:
    """{unidad: valor} de un bloque del mapeo: suma de horas, suma de una columna o, lo normal, conteo de filas."""

    if config.get("sumarHorasEntre"):
        return _sumar_horas(lector, config, anio, mes_nombre)
    if config.get("sumarColumna"):
        return _sumar_columna(lector, config, anio, mes_nombre)
    if config.get("sumarOcupacion"):
        return _sumar_ocupacion(lector, config, anio, mes_nombre)

    return contar_por_unidad(lector, config, anio, mes_nombre)
