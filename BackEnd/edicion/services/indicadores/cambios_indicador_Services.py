"""
Resumen legible de que cambio entre dos versiones de un indicador: una linea por dato que cambio
("reporte.numerador.archivo.CP02.columna_dato: ['CQ'] → ['CR']"). Se guarda en el historial.
Usado en: edicion/services/indicadores/{guardar,historial}_indicador_Services.py
"""
import json

_CAMPOS_QUE_NO_CUENTAN = ("fechaModificacion",)


def _corto(valor) -> str:
    texto = "—" if valor is None else json.dumps(valor, ensure_ascii=False)
    return texto if len(texto) <= 80 else texto[:77] + "…"


##--------------------------------------

def _diferencias(antes, despues, ruta: str, salida: list[str]) -> None:
    if antes == despues:
        return

    if isinstance(antes, dict) and isinstance(despues, dict):
        for clave in dict.fromkeys([*antes, *despues]):
            if clave not in _CAMPOS_QUE_NO_CUENTAN:
                _diferencias(antes.get(clave), despues.get(clave), f"{ruta}.{clave}" if ruta else clave, salida)
        return

    salida.append(f"{ruta}: {_corto(antes)} → {_corto(despues)}")


##--------------------------------------

def resumen_de_cambios(antes: dict | None, despues: dict) -> list[str]:
    salida: list[str] = []
    _diferencias(antes or {}, despues, "", salida)
    return salida
