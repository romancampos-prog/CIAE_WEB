"""
Revisa las opciones avanzadas de un lado que sale de un Excel que se sube (Extractor o IAAS), ahora que el
editor las deja cambiar: grupos de columnas, alternativas «o», catalogo de unidades, columnas del periodo,
mes por nacimiento/defuncion, cero = sin dato y tomar un valor por unidad. Lo que el motor ya valida con su
modelo (MODELOS_DETALLE) no se repite aqui; esto es lo que el modelo deja pasar y fallaria al generar.
Usado en: edicion/services/indicadores/validar_indicador_Services.py
"""
import re

from shared.UNIDADES import CATALOGOS_UNIDADES

LETRA_DE_COLUMNA = re.compile(r"^[A-Z]{1,3}$")
CAMPOS_MES_DEL_REPORTE = ("columnaFechaNacimiento", "columnaFechaDefuncion", "diaDeCorte", "desfaseMeses", "edadMaximaDias")


def letras_mal(letras, donde: str) -> list[str]:
    # "_0" / "_0:A": llave provisional del editor (sin letra, o con la letra de otra condicion)
    return [
        f"{donde}: hay una columna sin letra o con una letra repetida." if str(letra).startswith("_")
        else f"{donde}: «{letra}» no es una letra de columna."
        for letra in letras if not LETRA_DE_COLUMNA.match(str(letra))
    ]


##--------------------------------------

def _errores_grupos(lado: str, grupos: list) -> list[str]:
    errores = []
    for numero, grupo in enumerate(grupos, start=1):
        donde = f"{lado} · grupo de columnas {numero}"
        if not grupo.get("columnas"):
            errores.append(f"{donde}: elige al menos una columna.")
        errores += letras_mal((grupo.get("columnas") or {}).keys(), donde)
    return errores


##--------------------------------------

def _errores_alternativas(lado: str, alternativas: list) -> list[str]:
    errores = []
    for numero, alternativa in enumerate(alternativas, start=1):
        donde = f"{lado} · alternativa {numero}"
        if not alternativa:
            errores.append(f"{donde}: no tiene condiciones (quítala o agrégale una).")
        errores += letras_mal(alternativa.keys(), donde)
    return errores


##--------------------------------------

def _errores_mes_del_reporte(lado: str, regla: dict) -> list[str]:
    """En el numerador va la regla completa (defunciones por mes de nacimiento); en el denominador solo el
    desfase de meses (Neonatal 04: los nacimientos se reportan un mes despues)."""
    donde = f"{lado} · mes por nacimiento"
    obligatorios = CAMPOS_MES_DEL_REPORTE if lado == "numerador" else ("desfaseMeses",)
    faltan = [campo for campo in obligatorios if regla.get(campo) in (None, "")]
    if faltan:
        return [f"{donde}: falta {', '.join(faltan)}."]

    errores = []
    if "diaDeCorte" in regla and not (isinstance(regla["diaDeCorte"], int) and 1 <= regla["diaDeCorte"] <= 31):
        errores.append(f"{donde}: el día de corte va de 1 a 31.")
    if not (isinstance(regla["desfaseMeses"], int) and 0 <= regla["desfaseMeses"] <= 12):
        errores.append(f"{donde}: los meses de desfase van de 0 a 12.")
    if "edadMaximaDias" in regla and not (isinstance(regla["edadMaximaDias"], int) and regla["edadMaximaDias"] > 0):
        errores.append(f"{donde}: la edad máxima en días debe ser mayor a 0.")
    return errores


##--------------------------------------

def errores_avanzados(lado: str, bloque: dict) -> list[str]:
    errores = []

    # 1. Condiciones extra del conteo
    errores += _errores_grupos(lado, bloque.get("filtroGrupoColumnas") or [])
    errores += _errores_alternativas(lado, bloque.get("filtroAlternativas") or [])

    # 2. Agrupacion y periodo (Extractor)
    catalogo = bloque.get("catalogoUnidades")
    if catalogo is not None and catalogo not in CATALOGOS_UNIDADES:
        errores.append(f"{lado}: el catálogo de unidades «{catalogo}» no existe ({', '.join(CATALOGOS_UNIDADES)}).")

    periodo = bloque.get("columnasPeriodo")
    if periodo is not None and not (str(periodo.get("mes", "")).strip() and str(periodo.get("anio", "")).strip()):
        errores.append(f"{lado}: en columnas del periodo faltan el mes o el año.")

    if bloque.get("mesDelReporte") is not None:
        errores += _errores_mes_del_reporte(lado, bloque["mesDelReporte"])

    if "ceroEsSinDato" in bloque and not isinstance(bloque["ceroEsSinDato"], bool):
        errores.append(f"{lado}: «cero es sin dato» debe ser sí o no.")

    # 3. Tomar un valor por unidad (IAAS)
    if bloque.get("modoExtraccion") == "FILTRO_UNIDAD_VALOR":
        errores += letras_mal((bloque.get("columnaUnidad") or {}).keys(), f"{lado} · columna de la unidad")
        errores += letras_mal((bloque.get("tomarValor") or {}).keys(), f"{lado} · columna del valor")
        if len(bloque.get("columnaUnidad") or {}) != 1 or len(bloque.get("tomarValor") or {}) != 1:
            errores.append(f"{lado}: «tomar un valor por unidad» lleva una columna de unidad y una columna del valor.")

    return errores
