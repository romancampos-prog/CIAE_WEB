"""
Al subir un IFU, los meses que vienen despues sin el suyo (con el numerador ya guardado) se
generan o se vuelven a calcular con el, hasta el siguiente mes que si tenga IFU. Si el numerador
es el de una semana, el mes sigue siendo un previo.
Usado en: services/extractor/generar_por_partes_Services.py
"""
from schemas.model.mapeo_extractor_Model import IndicadorExtractorMapeo
from services.extractor.generar_con_denominador_anterior_Services import generar_con_denominador_anterior
from services.extractor.partes_para_generar_Services import partes_para_generar, semana_del_previo
from shared.MESES import mes_desplazado, texto_del_mes


def rellenar_meses_siguientes(indicador: str, mapeo: IndicadorExtractorMapeo, anio: int, mes_nombre: str) -> list[str]:
    generados = []

    for k in range(1, 12):
        mes, anio_mes = mes_desplazado(mes_nombre, anio, k)
        semana = semana_del_previo(indicador, anio_mes, mes, mapeo.reporte.numerador.archivo)
        partes = partes_para_generar(indicador, anio_mes, mes, semana)[anio_mes].get(mes, {})

        if "denominador" in partes:
            break
        if "numerador" in partes and generar_con_denominador_anterior(indicador, mapeo, anio_mes, mes, partes["numerador"], semana):
            generados.append(texto_del_mes(mes, anio_mes, semana))

    return generados
