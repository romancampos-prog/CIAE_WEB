"""
BD_CIAE/POBLACION_INFOSALUD/POBLACION_{año}.json: la poblacion de Guanajuato por unidad que
ya se cargo del Excel nacional, y el mes/año del reporte del que salio.
Usado en: services/poblacion/*, services/ftp/*, services/extractor/corte_semestral_Services.py,
          datos/excel_subido/excel_poblacion_Datos.py
"""
import json
from pathlib import Path

from configs.settings import DATA_POBLACION_INFOSALUD


def ruta_poblacion(anio: str | int) -> Path:
    return DATA_POBLACION_INFOSALUD / f"POBLACION_{anio}.json"


##--------------------------------------

def anio_poblacion_mas_reciente() -> int | None:
    """El ultimo año con poblacion guardada; None si no hay ninguna."""
    anios = [ruta.stem.removeprefix("POBLACION_") for ruta in DATA_POBLACION_INFOSALUD.glob("POBLACION_*.json")]
    return max((int(anio) for anio in anios if anio.isdigit()), default=None)


##--------------------------------------

def leer_poblacion(anio: str | int) -> dict:
    ruta = ruta_poblacion(anio)
    if not ruta.exists():
        return {}
    with open(ruta, encoding="utf-8") as f:
        return json.load(f)


##--------------------------------------

def leer_periodo_poblacion(anio: str | int) -> tuple[str | None, int | None]:
    """Mes/año detectado del titulo del reporte vigente, o (None, None) si no hay o no se pudo detectar al subirla."""
    datos = leer_poblacion(anio)
    return datos.get("MES_DETECTADO"), datos.get("ANIO_DETECTADO")


##--------------------------------------

def texto_poblacion_vigente(anio: str | int) -> str | None:
    """"Mes Año" de la poblacion vigente, para dejar registrado con que poblacion se calculo cada mes."""
    mes, anio_detectado = leer_periodo_poblacion(anio)
    return f"{mes} {anio_detectado}" if mes and anio_detectado else None


##--------------------------------------

def guardar_poblacion(anio: str | int, contenido: dict) -> None:
    """Escribe POBLACION_{anio}.json (reemplaza el que hubiera)."""
    ruta = ruta_poblacion(anio)
    ruta.parent.mkdir(parents=True, exist_ok=True)

    with open(ruta, "w", encoding="utf-8") as f:
        json.dump(contenido, f, indent=2, ensure_ascii=False)
