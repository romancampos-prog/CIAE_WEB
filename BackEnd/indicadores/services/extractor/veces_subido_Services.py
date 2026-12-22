"""
Cuantas veces se ha subido cada archivo del Extractor en cada mes (sale de la auditoria, que
registra cada subida): distingue la primera vez de un mes regenerado.
Usado en: services/extractor/estado_archivos_Services.py
"""
import re
from collections import Counter

from configs.settings import DATA_DIR

_RUTA_LOG = DATA_DIR / "auditoria.log"
_SUBIDA = re.compile(r"SUBIDA_ARCHIVO .*?archivo=extractor-(\w+)\((\w+) (\d{4}),")


def veces_subido_por_mes() -> Counter:
    """{(archivo, mes, año): veces} de todo el registro; vacio si todavia no hay registro."""
    if not _RUTA_LOG.exists():
        return Counter()

    veces: Counter = Counter()

    with _RUTA_LOG.open(encoding="utf-8", errors="ignore") as registro:
        for linea in registro:
            encontrada = _SUBIDA.search(linea)
            if encontrada:
                archivo, mes, anio = encontrada.groups()
                veces[(archivo, mes, int(anio))] += 1

    return veces
