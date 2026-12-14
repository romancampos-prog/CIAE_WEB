"""
Candado para los archivos que no traen fecha (la tabla de INDOQC): si sus cifras son identicas
a las de otro mes ya guardado, casi seguro es el mismo archivo subido en el mes equivocado.
Usado en: services/extractor/subir_archivo_extractor_Services.py
"""
from datos.bd_ciae.extractor_Datos import leer_reporte_extractor


def validar_que_no_repita_otro_mes(indicador: str, anio: int, mes_nombre: str, numerador: dict, denominador: dict) -> None:
    if not any(denominador.values()):
        return

    for anio_guardado in (anio - 1, anio):
        for mes, guardado in leer_reporte_extractor(indicador, anio_guardado).get("MESES", {}).items():
            if (anio_guardado, mes) == (anio, mes_nombre):
                continue

            unidades = guardado.get("Reporte", {})

            if all(
                (unidades.get(unidad, {}).get("numerador"), unidades.get(unidad, {}).get("denominador"))
                == (numerador.get(unidad, 0), cantidad)
                for unidad, cantidad in denominador.items()
            ):
                raise ValueError(
                    f"No se guardó: este archivo trae las mismas cifras que {mes} {anio_guardado}. "
                    f"Revisa que sea el reporte de {mes_nombre} {anio}."
                )
