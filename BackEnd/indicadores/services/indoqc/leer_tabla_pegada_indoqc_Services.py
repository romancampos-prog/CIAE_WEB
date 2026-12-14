"""
Leer la tabla de INDOQ Central copiada del navegador y pegada en la captura: ubica las columnas
del mapeo por su encabezado (clave, numerador y denominador) y regresa los valores por unidad
para llenar la tabla (no guarda nada: el usuario revisa y guarda).
Usado en: Controller/indoqc_Controller.py
"""
import re

from fastapi import HTTPException

from services.indoqc.catalogo_indoqc_Services import mapeo_y_unidades


def _normalizar(texto: str) -> str:
    """Sin espacios ni mayusculas: "Cve Presupuestal" y "Cve presupuestal" son el mismo encabezado."""
    return re.sub(r"\s+", "", texto).lower()


##--------------------------------------

def _numero(texto: str) -> int | None:
    limpio = texto.strip().replace(",", "")
    return int(limpio) if limpio.isdigit() else None


##--------------------------------------

def leer_tabla_pegada(indicador: str, texto: str) -> tuple[str, dict]:
    """Endpoint de leer la tabla pegada; regresa (mensaje, {valores, noReconocidas, faltantes})."""

    # 1. Columnas que se buscan (del mapeo) y las unidades del indicador
    mapeo, unidades = mapeo_y_unidades(indicador)
    reporte = mapeo.reporte
    buscadas = {
        "clave":       _normalizar(reporte.consultaIndoqc.columnaClave),
        "numerador":   _normalizar(reporte.numerador.columna),
        "denominador": _normalizar(reporte.denominador.columna),
    }

    # 2. El navegador copia una fila por renglon y las celdas separadas por tabulador
    filas = [linea.split("\t") for linea in texto.splitlines() if linea.strip()]
    encabezado = next((i for i, celdas in enumerate(filas) if set(buscadas.values()) <= {_normalizar(c) for c in celdas}), None)

    if encabezado is None:
        nombres = ", ".join(f'"{c}"' for c in (reporte.consultaIndoqc.columnaClave, reporte.denominador.columna, reporte.numerador.columna))
        raise HTTPException(status_code=400, detail=f"No se encontraron los encabezados {nombres}. Copia la tabla de INDOQC completa, con su renglón de encabezados.")

    posicion = {campo: [_normalizar(c) for c in filas[encabezado]].index(nombre) for campo, nombre in buscadas.items()}

    # 3. Valores por unidad: la fila se reconoce por la clave presupuestal
    valores: dict[str, dict] = {}
    no_reconocidas: list[str] = []

    for celdas in filas[encabezado + 1:]:
        if len(celdas) <= max(posicion.values()):
            continue

        clave = celdas[posicion["clave"]].strip()

        if clave == reporte.consultaIndoqc.claveTotal:
            continue

        numerador, denominador = _numero(celdas[posicion["numerador"]]), _numero(celdas[posicion["denominador"]])

        if clave in unidades:
            valores[unidades[clave]] = {"numerador": numerador, "denominador": denominador}
        elif clave and (numerador or denominador):
            # Una clave que no esta en el catalogo pero trae datos se avisa (las unidades en 0 no)
            no_reconocidas.append(clave)

    faltantes = [nombre for nombre in unidades.values() if nombre not in valores]
    datos = {"valores": valores, "noReconocidas": no_reconocidas, "faltantes": faltantes}

    return f"Se leyeron {len(valores)} de {len(unidades)} unidades", datos
