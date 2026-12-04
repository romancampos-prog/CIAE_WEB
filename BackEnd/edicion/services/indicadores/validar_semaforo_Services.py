"""
Revisa las reglas del semaforo con la MISMA funcion que pinta los colores (condicion_de_umbral): si aqui
pasan, al generar y al graficar se pueden leer. Esperado y Bajo son obligatorios (sin ellos el color
truena o todo sale "Medio"); Medio es el unico que puede ir vacio.
Usado en: edicion/services/indicadores/validar_indicador_Services.py
"""
from services.semaforo.umbrales_semaforo_Services import condicion_de_umbral

NIVELES = ("Esperado", "Medio", "Bajo", "Alto")


def _vacia(regla) -> bool:
    return regla is None or not str(regla).strip()


##--------------------------------------

def _errores_de_reglas(donde: str, reglas: dict) -> list[str]:
    errores = [f"{donde}: «{nivel}» no es un nivel del semáforo." for nivel in reglas if nivel not in NIVELES]

    if _vacia(reglas.get("Esperado")):
        errores.append(f"{donde}: falta la regla de Esperado.")
    if _vacia(reglas.get("Bajo")) and _vacia(reglas.get("Alto")):
        errores.append(f"{donde}: falta la regla de Bajo.")

    for nivel, regla in reglas.items():
        if _vacia(regla):
            continue
        # Medio no se evalua (es lo que no cae en los otros dos) y puede llevar dos rangos (MT 03)
        partes = str(regla).split(" o ") if nivel == "Medio" else [regla]
        try:
            for parte in partes:
                condicion_de_umbral(parte)
        except ValueError:
            errores.append(f"{donde} · {nivel}: «{regla}» no se entiende. Ejemplos: >= 80, <= 67.53, > 1.7 a < 2.3, < 1 o > 7 (decimales con punto).")

    return errores


##--------------------------------------

def errores_del_semaforo(semaforo: dict) -> list[str]:
    if not semaforo:
        return ["Semáforo: está vacío."]

    # Por mes o por tipo de unidad ({"Enero": reglas, ...}) o las reglas directas
    if any(isinstance(valor, dict) for valor in semaforo.values()):
        errores = []
        for grupo, reglas in semaforo.items():
            if isinstance(reglas, dict):
                errores += _errores_de_reglas(f"Semáforo {grupo}", reglas)
            else:
                errores.append(f"Semáforo {grupo}: faltan sus reglas.")
        return errores

    return _errores_de_reglas("Semáforo", semaforo)
