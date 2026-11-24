"""
Lectura y escritura del mapeo de Acciones (epidemiologia/mapeo/ftp/<extraccion>.json), del catalogo de
claves UP y de los colores de cada clave (epidemiologia/mapeo/ftp/catalogos/).
Mismo formato que ya tienen: sangria de 4, acentos tal cual, saltos \\r\\n.
Usado en: edicion/services/acciones/*
"""
import json
from pathlib import Path

from epidemiologia.config import RUTA_CLAVES_UP, RUTA_COLORES_CLAVES, RUTA_FTP_ACCIONES


def _leer(ruta: Path) -> dict:
    return json.loads(ruta.read_text(encoding="utf-8"))


##--------------------------------------

def listar_extracciones() -> list[str]:
    """Nombres de las extracciones de Acciones (un JSON por extraccion, ej. "AccionesOC30")."""
    return sorted(ruta.stem for ruta in RUTA_FTP_ACCIONES.glob("*.json"))


def leer_extraccion(nombre: str) -> dict:
    return _leer(RUTA_FTP_ACCIONES / f"{nombre}.json")


def _es_simple(valor) -> bool:
    return not isinstance(valor, (dict, list))


def _formatear(valor, nivel: int) -> str:
    """Como esta escrito a mano: listas de valores en una linea, y en el primer nivel tambien los
    diccionarios de valores sueltos ({ "NSS": ... }); lo demas, una llave por linea."""

    texto = lambda v: json.dumps(v, ensure_ascii=False)
    sangria, adentro = "    " * nivel, "    " * (nivel + 1)

    if isinstance(valor, list):
        if all(_es_simple(v) for v in valor):
            return "[" + ", ".join(texto(v) for v in valor) + "]"
        return "[\n" + ",\n".join(adentro + _formatear(v, nivel + 1) for v in valor) + "\n" + sangria + "]"

    if isinstance(valor, dict):
        if not valor:
            return "{}"
        if nivel == 1 and all(_es_simple(v) for v in valor.values()):
            return "{ " + ", ".join(f"{texto(k)}: {texto(v)}" for k, v in valor.items()) + " }"
        return "{\n" + ",\n".join(f"{adentro}{texto(k)}: {_formatear(v, nivel + 1)}" for k, v in valor.items()) + "\n" + sangria + "}"

    return texto(valor)


def escribir_extraccion(nombre: str, contenido: dict) -> None:
    with open(RUTA_FTP_ACCIONES / f"{nombre}.json", "w", encoding="utf-8", newline="\r\n") as archivo:
        archivo.write(_formatear(contenido, 0) + "\n")


##--------------------------------------

def leer_catalogo_claves_up() -> dict[str, dict]:
    """Se lee del archivo cada vez (no del lru_cache de epidemiologia) para ver siempre lo ultimo."""
    return _leer(RUTA_CLAVES_UP)["claves"]


##--------------------------------------

def leer_colores_claves() -> dict[str, str]:
    return _leer(RUTA_COLORES_CLAVES)["colores"]


def escribir_colores_claves(colores: dict[str, str]) -> None:
    """Reescribe solo "colores" y deja "_nota" y lo demas; las claves alineadas como ya estaban."""

    contenido = _leer(RUTA_COLORES_CLAVES)
    ancho = max((len(clave) for clave in colores), default=0) + 3   # comillas y dos puntos

    lineas = ["{"]
    for llave, valor in contenido.items():
        if llave == "colores":
            continue
        lineas.append(f"    {json.dumps(llave, ensure_ascii=False)}: {json.dumps(valor, ensure_ascii=False)},")
    lineas.append('    "colores": {')
    filas = [f"        {(json.dumps(clave, ensure_ascii=False) + ':').ljust(ancho)} {json.dumps(color)}" for clave, color in colores.items()]
    lineas.append(",\n".join(filas))
    lineas.append("    }")
    lineas.append("}")

    with open(RUTA_COLORES_CLAVES, "w", encoding="utf-8", newline="\r\n") as archivo:
        archivo.write("\n".join(lineas) + "\n")
