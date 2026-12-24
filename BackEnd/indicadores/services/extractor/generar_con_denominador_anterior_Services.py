"""
Los archivos de fuera que salen tarde (IFU, 'usarElUltimo' en catalogos/archivos_extractor.json)
no frenan el mes: si el suyo no se ha subido, se usa el del ultimo mes anterior que si lo tenga.
Usado en: services/extractor/generar_por_partes_Services.py, generar_todo_el_anio_Services.py,
rellenar_meses_siguientes_Services.py
"""
from datos.bd_ciae.extractor_Datos import leer_partes
from datos.lectura_mapeo.mapeo_indicadores_Datos import catalogo_archivos_extractor
from schemas.model.mapeo_extractor_Model import IndicadorExtractorMapeo
from services.extractor.generar_mensual_Services import calcular_y_guardar_mes
from services.extractor.valor_por_unidad_Services import multiplicador_del_mes
from shared.MESES import mes_desplazado


def _ultimo_denominador(indicador: str, anio: int, mes_nombre: str) -> tuple[dict, str, int] | None:
    """(denominador, mes, año) del mes anterior mas cercano con su archivo subido; None si no hay en 11 meses."""

    for k in range(1, 12):
        mes, anio_mes = mes_desplazado(mes_nombre, anio, -k)
        partes = leer_partes(indicador, anio_mes).get(mes, {})
        if "denominador" in partes:
            return partes["denominador"], mes, anio_mes

    return None


##--------------------------------------

def generar_con_denominador_anterior(indicador: str, mapeo: IndicadorExtractorMapeo, anio: int, mes_nombre: str,
                                     numerador: dict, semana: int | None = None) -> dict | None:
    """El mes generado con el ultimo denominador subido; None si el archivo no lo permite o no hay ninguno."""

    # 1. Solo los archivos que el catalogo marca (los demas se esperan)
    fuente = mapeo.reporte.denominador
    if not catalogo_archivos_extractor().get(getattr(fuente, "archivo", None), {}).get("usarElUltimo"):
        return None

    anterior = _ultimo_denominador(indicador, anio, mes_nombre)
    if anterior is None:
        return None
    denominador, mes_origen, anio_origen = anterior

    # 2. Lo guardado ya viene por los dias de SU mes (camas x dias x 24): se pasa a los de este
    regla = fuente.model_dump().get("sumarColumna")
    if regla:
        antes = multiplicador_del_mes(regla, anio_origen, mes_origen)
        ahora = multiplicador_del_mes(regla, anio, mes_nombre)
        denominador = {unidad: _sin_decimal_de_sobra(valor / antes * ahora) for unidad, valor in denominador.items()}

    # 3. Calcular y guardar, dejando dicho con cual se hizo (sale en el Excel)
    aviso = f"Calculado con el IFU de {mes_origen} {anio_origen}"
    resultado = calcular_y_guardar_mes(indicador, mapeo, anio, mes_nombre, numerador, denominador, poblacion_usada=aviso, semana=semana)
    return {**resultado, "detalle": f"{aviso}."}


##--------------------------------------

def _sin_decimal_de_sobra(valor: float) -> int | float:
    valor = round(valor, 2)
    return int(valor) if valor.is_integer() else valor
