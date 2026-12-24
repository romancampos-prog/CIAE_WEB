"""
Cuando se puede subir un archivo del Extractor como previo, es decir, como la semana de un mes que
todavia no cierra.
Usado en: services/extractor/subir_archivo_extractor_Services.py
"""
from fastapi import HTTPException

from services.extractor.catalogo_extractor_Services import admite_previo, nombre_archivo
from services.extractor.estado_archivos_Services import estado_del_mes

SEMANAS = range(1, 6)


def validar_semana(archivo: str, semana: int) -> None:
    if semana not in SEMANAS:
        raise HTTPException(400, f"Semana inválida: {semana} -- debe ser de la {SEMANAS[0]} a la {SEMANAS[-1]}.")

    if not admite_previo(archivo):
        raise HTTPException(400, f"{nombre_archivo(archivo)} no se sube por semana: solo se usa el del mes ya cerrado.")


##--------------------------------------

def validar_sin_definitivo(archivo: str, anio: int, mes_nombre: str) -> None:
    """Un avance no puede tomar el lugar de un mes que ya tiene su archivo definitivo (o la cifra del reporte oficial)."""
    if estado_del_mes(archivo, anio, mes_nombre) not in ("pendiente", "previo"):
        raise ValueError(f"{mes_nombre} {anio} ya tiene su {nombre_archivo(archivo)} definitivo: no se cambió por el de una semana.")
