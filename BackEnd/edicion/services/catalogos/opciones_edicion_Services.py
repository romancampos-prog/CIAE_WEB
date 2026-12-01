"""
Las opciones que muestran las listas del editor: de donde puede salir cada lado, los modos de
extraccion con su nombre en palabras sencillas, periodicidades en uso, grupos de edad y sexos de la
poblacion, archivos del Extractor y carpetas del mapeo.
Usado en: edicion/Controller/catalogos_edicion_Controller.py
"""
from edicion.datos.catalogos.opciones_mapeo_Datos import leer_archivos_extractor, leer_mapeo_poblacion
from edicion.datos.mapeo.archivos_mapeo_Datos import CARPETAS_DE_INDICADORES, todos_los_indicadores_crudos
from shared.UNIDADES import CATALOGOS_UNIDADES

MODOS_FTP = [
    {"clave": "INTERSECCION_COLUMNA", "nombre": "Buscar el renglón que dice un texto"},
    {"clave": "INTERSECCION_FILA",    "nombre": "Tomar un renglón por su número"},
    {"clave": "ULTIMA_FILA",          "nombre": "Tomar el último renglón (totales)"},
]

FUENTES = [
    {"clave": "ftp",                "nombre": "Reporte del FTP",     "descripcion": "SIAIS de cada unidad"},
    {"clave": "extractor",          "nombre": "Archivo que subo",    "descripcion": "Excel del Extractor"},
    {"clave": "xlsxWeb",            "nombre": "Archivo que subo",    "descripcion": "Excel de IAAS"},
    {"clave": "poblacionInfoSalud", "nombre": "Población InfoSalud", "descripcion": "grupos de edad y sexo"},
    {"clave": "capturaWeb",         "nombre": "Captura manual",      "descripcion": "se escribe por unidad"},
    {"clave": "censoDM",            "nombre": "Censo DM",            "descripcion": "censo de pacientes con DM"},
]

# Como se saca el dato de un Excel que se sube (Extractor o IAAS)
MODOS_ARCHIVO = [
    {"clave": "FILTRO_CONTEO",       "nombre": "Contar las filas que cumplen"},
    {"clave": "FILTRO_UNIDAD_VALOR", "nombre": "Tomar un valor por unidad"},
]

REGLAS_DE_FILTRO = [
    {"clave": "LISTA",   "nombre": "es alguno de estos"},
    {"clave": "RANGO",   "nombre": "está entre"},
    {"clave": "PREFIJO", "nombre": "empieza con"},
    {"clave": "SUFIJO",  "nombre": "termina con"},
]


def opciones_del_editor() -> tuple[str, dict]:

    # 1. Periodicidades que ya usa el mapeo
    periodicidades = sorted({item["bloque"].get("periodicidad") for item in todos_los_indicadores_crudos() if item["bloque"].get("periodicidad")})

    # 2. Poblacion InfoSalud: grupos de edad (sin el total) y sexos
    poblacion = leer_mapeo_poblacion()
    grupos = [g for g in poblacion.get("encabezados_edad", []) if g not in ("Total", "No especificada")]
    sexos = list(poblacion.get("bloques_edad", {}).keys())

    # 3. Archivos del Extractor con su nombre legible
    archivos = [{"clave": clave, "nombre": datos.get("nombre", clave)} for clave, datos in leer_archivos_extractor().items()]

    return "Opciones del editor", {
        "fuentes": FUENTES, "modosFtp": MODOS_FTP, "modosArchivo": MODOS_ARCHIVO, "reglasFiltro": REGLAS_DE_FILTRO,
        "catalogosUnidades": [{"clave": clave, "nombre": f"{clave.replace('_', ' ').capitalize()} ({len(unidades)} unidades)"} for clave, unidades in CATALOGOS_UNIDADES.items()],
        "periodicidades": periodicidades, "gruposEdad": grupos, "sexos": sexos,
        "archivosExtractor": archivos, "carpetas": list(CARPETAS_DE_INDICADORES),
    }
