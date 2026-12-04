"""
Revisa las formulas de un indicador antes de guardarlas: que esten bien escritas, que solo usen lo que
de verdad se va a extraer en ese lado, que no pidan mas columnas de las elegidas y que no traigan
codigo (las formulas se ejecutan con eval al generar).
Usado en: edicion/services/indicadores/validar_indicador_Services.py
"""
import ast
import math

FUNCIONES = {"sum": sum, "round": round, "abs": abs}
OPERADORES = (ast.Add, ast.Sub, ast.Mult, ast.Div, ast.FloorDiv, ast.Mod, ast.UAdd, ast.USub)
PARTES_SIMPLES = (ast.Expression, ast.BinOp, ast.UnaryOp, ast.Load, ast.Slice, ast.List, ast.Tuple)


def _es_de_math(nodo) -> bool:
    return isinstance(nodo, ast.Attribute) and isinstance(nodo.value, ast.Name) and nodo.value.id == "math" \
        and not nodo.attr.startswith("_") and hasattr(math, nodo.attr)


##--------------------------------------

def _permitido(nodo) -> bool:
    if isinstance(nodo, (*PARTES_SIMPLES, *OPERADORES, ast.Name, ast.Subscript)):
        return True
    if isinstance(nodo, ast.Constant):
        return isinstance(nodo.value, (int, float))
    if isinstance(nodo, ast.Call):
        return not nodo.keywords and (_es_de_math(nodo.func) or (isinstance(nodo.func, ast.Name) and nodo.func.id in FUNCIONES))
    return _es_de_math(nodo)


##--------------------------------------

def _columnas_de_mas(arbol, fuentes: dict) -> list[str]:
    """CP02[3] o CP02[0:4] con solo 3 columnas: el rango sumaria de menos sin avisar."""
    errores = []
    for nodo in ast.walk(arbol):
        if not (isinstance(nodo, ast.Subscript) and isinstance(nodo.value, ast.Name)):
            continue
        cuantas = fuentes.get(nodo.value.id)
        corte = nodo.slice
        if isinstance(corte, ast.Slice):
            pedida = corte.upper.value if isinstance(corte.upper, ast.Constant) else 0
        else:
            pedida = corte.value + 1 if isinstance(corte, ast.Constant) else 0
        if cuantas is not None and pedida > cuantas:
            errores.append(f"usa la posición {pedida - 1} de {nodo.value.id}, pero solo hay {cuantas} columna(s) elegida(s).")
    return errores


##--------------------------------------

def errores_de_formula(donde: str, formula: str, fuentes: dict[str, int | None]) -> list[str]:
    """fuentes: {nombre que puede usar: cuantas columnas trae, o None si es un solo numero}."""

    # 1. Bien escrita
    try:
        arbol = ast.parse(formula.strip(), mode="eval")
    except SyntaxError:
        return [f"{donde}: la fórmula «{formula}» está mal escrita (revisa paréntesis y signos)."]

    if not all(_permitido(nodo) for nodo in ast.walk(arbol)):
        return [f"{donde}: la fórmula «{formula}» solo puede llevar números, + - * /, sum, round, abs y math."]

    # 2. Solo nombres que existen en este lado
    usados = {n.id for n in ast.walk(arbol) if isinstance(n, ast.Name)} - FUNCIONES.keys() - {"math"}
    desconocidos = sorted(usados - fuentes.keys())

    if desconocidos:
        return [f"{donde}: la fórmula usa {', '.join(desconocidos)}; aquí solo se puede usar {', '.join(fuentes) or 'nada (falta elegir la fuente)'}."]
    if not usados:
        return [f"{donde}: la fórmula no usa ningún dato ({', '.join(fuentes)})."]

    errores = [f"{donde}: la fórmula {texto}" for texto in _columnas_de_mas(arbol, fuentes)]
    if errores:
        return errores

    # 3. Una corrida de prueba con numeros inventados
    contexto = {**FUNCIONES, "math": math}
    for numero, (nombre, cuantas) in enumerate(fuentes.items(), start=3):
        contexto[nombre] = numero if cuantas is None else [numero] * cuantas

    try:
        resultado = eval(compile(arbol, "formula", "eval"), {"__builtins__": None}, contexto)
    except Exception as error:
        return [f"{donde}: la fórmula «{formula}» falla al calcular ({error})."]

    if not isinstance(resultado, (int, float)):
        return [f"{donde}: la fórmula «{formula}» no da un número (¿falta la posición, como CP02[0], o un sum?)."]

    return []
