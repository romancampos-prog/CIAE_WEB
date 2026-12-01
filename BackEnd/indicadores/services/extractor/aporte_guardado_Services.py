"""
Lo que ya esta guardado en BD_CIAE de un archivo del Extractor para un lado de un indicador y un mes:
{unidad: casos}, leido de donde lo deja la subida segun la forma de guardar del indicador. None si
ese mes no se ha subido.
Usado en: services/extractor/vista_previa_extractor_Services.py
"""
from datos.bd_ciae.extractor_Datos import leer_partes, leer_reporte_extractor
from schemas.model.mapeo_extractor_Model import IndicadorExtractorMapeo
from services.calculo.resultado_unidades_Services import CLAVE_TOTAL
from services.extractor.catalogo_extractor_Services import forma_de_guardar
from services.extractor.conteo_por_unidad_Services import FUERA_DE_UNIDADES
from services.extractor.generar_con_desfase_Services import clave_defunciones
from shared.MESES import mes_desplazado


def _sumar(conteos: list[dict[str, int]]) -> dict[str, int]:
    total: dict[str, int] = {}

    for conteo in conteos:
        for unidad, cantidad in conteo.items():
            if unidad not in (FUERA_DE_UNIDADES, CLAVE_TOTAL):
                total[unidad] = total.get(unidad, 0) + (cantidad or 0)

    return total


##--------------------------------------

def aporte_guardado(indicador: str, mapeo: IndicadorExtractorMapeo, lado: str, anio: int, mes_nombre: str) -> dict[str, int] | None:
    forma = forma_de_guardar(indicador, mapeo)

    # Mensual: el mes ya calculado, con el numerador y el denominador de cada unidad
    if forma == "mensual":
        reporte = leer_reporte_extractor(indicador, anio)["MESES"].get(mes_nombre, {}).get("Reporte")
        return None if reporte is None else _sumar([{unidad: datos.get(lado) for unidad, datos in reporte.items()}])

    # Por fecha de ingreso: el archivo dejo sus casos repartidos por mes de ingreso; se juntan
    if forma == "porFechaDeIngreso":
        por_mes_de_ingreso = leer_partes(indicador, anio).get(mes_nombre, {}).get("numerador")
        return None if por_mes_de_ingreso is None else _sumar(list(por_mes_de_ingreso.values()))

    # Por partes: cada lado tal cual lo conto su archivo
    if forma == "porPartes":
        return leer_partes(indicador, anio).get(mes_nombre, {}).get(lado)

    # Con desfase: Nacimientos queda en el mes del reporte (mes + desfase) y Defunciones en los 3 meses que puede tocar
    if lado == "denominador":
        mes_reporte, anio_reporte = mes_desplazado(mes_nombre, anio, mapeo.reporte.denominador.model_extra["mesDelReporte"]["desfaseMeses"])
        return leer_partes(indicador, anio_reporte).get(mes_reporte, {}).get("denominador")

    clave = clave_defunciones(anio, mes_nombre)
    partes = []

    for k in (0, 1, 2):
        mes_reporte, anio_reporte = mes_desplazado(mes_nombre, anio, k)
        parte = leer_partes(indicador, anio_reporte).get(mes_reporte, {}).get(clave)
        if parte is not None:
            partes.append(parte)

    return _sumar(partes) if partes else None
