"""
Las fechas que hay que poner en INDOQ Central para consultar un mes: del diaInicial del mes
anterior al diaFinal del mes (Enero 2026 = 2025-12-26 a 2026-01-25).
Usado en: services/indoqc/captura_guardada_indoqc_Services.py
"""
from datetime import date

from schemas.model.mapeo_indoqc_Model import ConsultaIndoqc


def fechas_de_consulta(consulta: ConsultaIndoqc, anio: str, mes: str) -> tuple[str, str]:
    """(FechaInicial, FechaFinal) como "AAAA-MM-DD", igual que las muestra INDOQC."""
    numero_mes, numero_anio = int(mes), int(anio)
    mes_anterior, anio_anterior = (12, numero_anio - 1) if numero_mes == 1 else (numero_mes - 1, numero_anio)

    inicial = date(anio_anterior, mes_anterior, consulta.diaInicial)
    final = date(numero_anio, numero_mes, consulta.diaFinal)

    return inicial.isoformat(), final.isoformat()
