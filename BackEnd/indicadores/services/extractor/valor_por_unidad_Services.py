"""
Lo que aporta cada unidad de un archivo del Extractor segun el bloque del mapeo: lo normal es
contar las filas que pasan los filtros; con "sumarHorasEntre" se suman las horas de estancia
(HOSP 01: horas paciente) y con "sumarColumna" se suman una o varias columnas, por las horas
del mes (HOSP 01: camas del IFU x dias x 24 = horas cama) o por los dias habiles que dice el
mapeo (HOSP 04: consultorios del IFU x 20 dias habiles).
Usado en: services/extractor/generar_por_partes_Services.py, services/extractor/subir_archivo_extractor_Services.py
"""
import calendar

from datos.excel_subido.lector_excel_Datos import LectorExcel
from services.extractor.conteo_por_unidad_Services import contar_por_unidad
from services.extractor.leer_archivo_extractor_Services import columnas_a_sumar, filas_que_cuentan, horas_entre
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

def _horas_del_mes(anio: int, mes_nombre: str, cual: str) -> int:
    if cual not in MES_DE_LOS_DIAS:
        raise ValueError(f"multiplicarPorHorasDelMes '{cual}' no existe -- opciones: {list(MES_DE_LOS_DIAS)}")

    mes, anio_del_mes = mes_desplazado(mes_nombre, anio, MES_DE_LOS_DIAS[cual])
    return calendar.monthrange(anio_del_mes, MESES_ESTANDAR.index(mes) + 1)[1] * 24


##--------------------------------------

def _numeros_de_columna(columna):
    """La columna como numeros (con coma de miles o como texto); lo que no sea numero cuenta como 0."""
    valores = columna.astype(str).str.strip().str.replace(",", "", regex=False)
    return valores.where(valores.str.fullmatch(r"-?\d+(\.\d+)?")).astype(float).fillna(0)


##--------------------------------------

def _multiplicador(regla: dict, anio: int, mes_nombre: str) -> int:
    if regla.get("multiplicarPorHorasDelMes"):
        return _horas_del_mes(anio, mes_nombre, regla["multiplicarPorHorasDelMes"])
    # HOSP 04: dias habiles fijos del mapeo (el usuario los fijo en 20 para todos los meses).
    if regla.get("multiplicarPorDiasHabiles"):
        return regla["multiplicarPorDiasHabiles"]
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

    multiplicador = _multiplicador(regla, anio, mes_nombre)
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

    return contar_por_unidad(lector, config, anio, mes_nombre)
