"""
Historial de cambios del editor de indicadores: cada guardado deja una copia de como estaba y como
quedo el indicador en BD_CIAE/EDICION_INDICADORES/historial/<CLAVE>/<fecha>.json (datos, fuera de git).
Usado en: edicion/services/indicadores/{guardar,historial}_indicador_Services.py
"""
import json
from datetime import datetime
from pathlib import Path

from configs.settings import DATA_EDICION_INDICADORES

RUTA_HISTORIAL = DATA_EDICION_INDICADORES / "historial"


def _carpeta_de(clave: str) -> Path:
    return RUTA_HISTORIAL / clave.replace(" ", "_").replace("/", "-")


##--------------------------------------

def guardar_version(clave: str, usuario: str, antes: dict | None, despues: dict, resumen: list[str]) -> str:
    """Guarda una version y regresa su id (el nombre del archivo sin .json)."""

    carpeta = _carpeta_de(clave)
    carpeta.mkdir(parents=True, exist_ok=True)

    ahora = datetime.now()
    version = ahora.strftime("%Y%m%d_%H%M%S_%f")
    registro = {"clave": clave, "fecha": ahora.strftime("%d/%m/%Y %H:%M"), "usuario": usuario, "resumen": resumen, "antes": antes, "despues": despues}

    (carpeta / f"{version}.json").write_text(json.dumps(registro, ensure_ascii=False, indent=2), encoding="utf-8")
    return version


##--------------------------------------

def listar_versiones(clave: str) -> list[dict]:
    """Versiones del indicador, la mas reciente primero."""

    carpeta = _carpeta_de(clave)
    if not carpeta.exists():
        return []

    versiones = []
    for ruta in sorted(carpeta.glob("*.json"), reverse=True):
        registro = json.loads(ruta.read_text(encoding="utf-8"))
        versiones.append({"version": ruta.stem, **registro})

    return versiones


##--------------------------------------

def leer_version(clave: str, version: str) -> dict | None:
    ruta = _carpeta_de(clave) / f"{Path(version).name}.json"
    return json.loads(ruta.read_text(encoding="utf-8")) if ruta.exists() else None
