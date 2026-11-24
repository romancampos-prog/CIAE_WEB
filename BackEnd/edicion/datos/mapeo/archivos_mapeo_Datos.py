"""
Lectura y escritura cruda de los JSON del mapeo de indicadores (indicadores/mapeo/<carpeta>/<FAMILIA>.json)
para el editor. Sin reglas de negocio: encuentra el archivo de cada indicador, lo lee y lo escribe
respetando el formato que ya tienen (sangria de 4 y saltos de linea de Windows).
Usado en: edicion/services/indicadores/*
"""
import json
from pathlib import Path

RUTA_MAPEO = Path(__file__).resolve().parents[3] / "indicadores" / "mapeo"

# La carpeta es el modulo del indicador; sin_generar son los que todavia no se automatizan
CARPETAS_DE_INDICADORES = ("ftp", "iaas", "extractor", "sin_generar")


def _leer(ruta: Path) -> dict:
    return json.loads(ruta.read_text(encoding="utf-8"))


##--------------------------------------

def todos_los_indicadores_crudos() -> list[dict]:
    """[{clave, carpeta, archivo, bloque}] de todo el mapeo, en el orden de carpetas y archivos."""

    indicadores = []

    for carpeta in CARPETAS_DE_INDICADORES:
        for ruta in sorted((RUTA_MAPEO / carpeta).glob("*.json")):
            for clave, bloque in _leer(ruta).items():
                indicadores.append({"clave": clave, "carpeta": carpeta, "archivo": ruta.name, "bloque": bloque})

    return indicadores


##--------------------------------------

def ubicar_indicador(clave: str) -> tuple[str, Path] | None:
    """(carpeta, ruta del JSON) donde vive el indicador; None si no existe."""

    for carpeta in CARPETAS_DE_INDICADORES:
        for ruta in sorted((RUTA_MAPEO / carpeta).glob("*.json")):
            if clave in _leer(ruta):
                return carpeta, ruta

    return None


##--------------------------------------

def leer_archivo_mapeo(ruta: Path) -> dict:
    return _leer(ruta)


##--------------------------------------

def escribir_archivo_mapeo(ruta: Path, contenido: dict) -> None:
    """Escribe el JSON completo de la familia (sangria de 4, acentos tal cual, saltos \\r\\n como los demas)."""

    texto = json.dumps(contenido, ensure_ascii=False, indent=4)
    with open(ruta, "w", encoding="utf-8", newline="\r\n") as archivo:
        archivo.write(texto + "\n")


##--------------------------------------

def ruta_de_familia(carpeta: str, familia: str) -> Path:
    """Ruta del JSON de una familia en una carpeta (exista o no)."""
    return RUTA_MAPEO / carpeta / f"{familia}.json"


##--------------------------------------

def leer_catalogo_familias() -> dict:
    return _leer(RUTA_MAPEO / "catalogos" / "familias.json")
