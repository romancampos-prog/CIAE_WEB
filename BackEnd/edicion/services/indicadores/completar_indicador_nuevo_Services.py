"""
Lo que un indicador nuevo necesita y el editor no pide: nombre de sus archivos, en que paginas se
muestra y, en IAAS, los textos de su Excel. Tambien corrige lo que una copia arrastra de su origen.
Usado en: edicion/services/indicadores/guardar_indicador_Services.py
"""


def _excel_iaas(clave: str, indicador: dict) -> dict:
    informacion = indicador.get("informacion") or {}
    base = {
        "titulo": informacion.get("titulo", clave),
        "columnaNumerador": informacion.get("descNum", "Numerador"),
        "columnaDenominador": informacion.get("descDen", "Denominador"),
    }
    return {**base, **(indicador.get("excel") or {}), "codigo": clave}


##--------------------------------------

def completar_indicador_nuevo(clave: str, carpeta: str, indicador: dict) -> dict:
    completo = {
        **indicador,
        "informacion": {"objetivo": "", **(indicador.get("informacion") or {})},
        # Como los demas: "CAMA 40-49" se llama "CAMA 40_49"
        "nombreArchivoFinal": clave.replace("-", "_"),
        "mostrarGenerar": carpeta != "sin_generar",
        "mostrarGrafica": True,
    }
    if carpeta == "iaas":
        completo["excel"] = _excel_iaas(clave, indicador)

    return completo
