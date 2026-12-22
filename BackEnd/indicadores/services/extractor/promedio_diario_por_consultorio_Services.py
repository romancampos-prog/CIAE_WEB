"""
HOSP 04 como lo muestra el oficial: por unidad, numerador = consultas / consultorios y
denominador = dias habiles del periodo. El TOTAL no suma esos cocientes: es el total de consultas
entre el total de consultorios (calcularlo con la suma de los cocientes daria otro numero).
Usado en: services/extractor/generar_mensual_Services.py
"""
from schemas.model.unidad_resultado_Model import ResultadoUnidad
from services.extractor.dias_habiles_periodo_Services import dias_habiles_del_periodo

# Valor de operacion.denominador en el mapeo que pide este calculo.
DENOMINADOR_DIAS_HABILES = "diasHabilesDelPeriodo"


def por_consultorio_y_dias(consultas: dict, consultorios: dict, anio: int, mes_nombre: str) -> tuple[dict, dict, int]:
    """({unidad: consultas / consultorios}, {unidad: dias habiles}, dias habiles del periodo)."""

    dias = dias_habiles_del_periodo(anio, mes_nombre)
    numerador, denominador = {}, {}

    for unidad in dict.fromkeys([*consultas, *consultorios]):
        total_consultas, total_consultorios = consultas.get(unidad, 0), consultorios.get(unidad, 0)

        if total_consultorios > 0:
            numerador[unidad], denominador[unidad] = round(total_consultas / total_consultorios, 2), dias
        else:
            # Sin consultorios no hay promedio: con consultas es un dato inconsistente (queda Gris), sin ellas un cero.
            numerador[unidad], denominador[unidad] = total_consultas, 0

    return numerador, denominador, dias


##--------------------------------------

def total_ooad_por_consultorio(consultas: dict, consultorios: dict, dias: int, fuera_del_total: list[str] = ()) -> ResultadoUnidad:
    """TOTAL_OOAD: total de consultas / total de consultorios (de las unidades que cuentan) y los mismos dias habiles."""

    unidades = [u for u in dict.fromkeys([*consultas, *consultorios]) if u not in fuera_del_total and consultorios.get(u, 0) > 0]
    suma_consultas = sum(consultas.get(u, 0) for u in unidades)
    suma_consultorios = sum(consultorios[u] for u in unidades)

    if not unidades:
        return ResultadoUnidad(numerador=0, denominador=None, resultado=None)

    promedio = round(suma_consultas / suma_consultorios, 2)
    return ResultadoUnidad(numerador=promedio, denominador=dias, resultado=round(promedio / dias, 2) if dias else 0)
