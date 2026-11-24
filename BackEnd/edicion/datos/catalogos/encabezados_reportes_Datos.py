"""
Encabezados de referencia de los reportes SIAIS (WEB_CIAE/encabezados_reportes/<REPORTE>.json): por
hoja, {letra: nombre del encabezado}. Sirven para que el editor llene el nombre al escribir la letra.
Usado en: edicion/services/catalogos/*
"""
import json
from pathlib import Path

RUTA_ENCABEZADOS = Path(__file__).resolve().parents[4] / "encabezados_reportes"


def reportes_con_encabezados() -> list[str]:
    return sorted(ruta.stem for ruta in RUTA_ENCABEZADOS.glob("*.json"))


##--------------------------------------

def leer_encabezados(reporte: str) -> dict | None:
    """{"hojas": {hoja: {"primeraFilaDatos", "columnas": {letra: nombre}}}} o None si no hay archivo."""

    ruta = RUTA_ENCABEZADOS / f"{Path(reporte).name}.json"
    return json.loads(ruta.read_text(encoding="utf-8")) if ruta.exists() else None
