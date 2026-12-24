"""
Guardar lo que conto un archivo del Extractor: como definitivo (EXTRACTOR_PARTES) o, si se subio
antes de que cerrara el mes, como el previo de una semana (EXTRACTOR_PREVIOS).
Usado en: services/extractor/subir_archivo_extractor_Services.py, services/extractor/generar_*_Services.py
"""
from datos.bd_ciae.extractor_Datos import guardar_parte_mes
from datos.bd_ciae.previo_extractor_Datos import borrar_previo, guardar_previo


def guardar_partes(indicador: str, anio: int, mes_nombre: str, archivo: str, partes: list[dict], semana: int | None) -> None:
    """
    partes: [{"anio", "mes", "lado", "conteo"}], cada una en el mes del reporte que le toca (casi
    siempre el del archivo). El definitivo quita el previo que hubiera dejado ese mismo archivo.
    """
    if semana is not None:
        guardar_previo(indicador, anio, mes_nombre, archivo, semana, partes)
        return

    for parte in partes:
        guardar_parte_mes(indicador, parte["anio"], parte["mes"], parte["lado"], parte["conteo"])

    borrar_previo(indicador, anio, mes_nombre, archivo)
