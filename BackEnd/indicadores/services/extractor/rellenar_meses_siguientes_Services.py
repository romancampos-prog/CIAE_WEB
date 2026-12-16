"""
Al subir un IFU, los meses que vienen despues sin el suyo (con el numerador ya guardado) se
generan o se vuelven a calcular con el, hasta el siguiente mes que si tenga IFU.
Usado en: services/extractor/generar_por_partes_Services.py
"""
from datos.bd_ciae.extractor_Datos import leer_partes
from schemas.model.mapeo_extractor_Model import IndicadorExtractorMapeo
from services.extractor.generar_con_denominador_anterior_Services import generar_con_denominador_anterior
from shared.MESES import mes_desplazado


def rellenar_meses_siguientes(indicador: str, mapeo: IndicadorExtractorMapeo, anio: int, mes_nombre: str) -> list[str]:
    generados = []

    for k in range(1, 12):
        mes, anio_mes = mes_desplazado(mes_nombre, anio, k)
        partes = leer_partes(indicador, anio_mes).get(mes, {})

        if "denominador" in partes:
            break
        if "numerador" in partes and generar_con_denominador_anterior(indicador, mapeo, anio_mes, mes, partes["numerador"]):
            generados.append(f"{mes} {anio_mes}")

    return generados
