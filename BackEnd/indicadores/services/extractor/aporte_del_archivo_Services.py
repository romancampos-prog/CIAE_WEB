"""
Lo que un archivo del Extractor aporta a un lado de un indicador, contado igual que al subirlo pero
sin guardar nada: {unidad: casos} como quedaria guardado, y el resumen de sus filas (las que
cuentan, las de unidades fuera del catalogo y las que no traen fecha).
Usado en: services/extractor/vista_previa_extractor_Services.py
"""
from datos.excel_subido.lector_excel_Datos import LectorExcel
from schemas.model.mapeo_extractor_Model import IndicadorExtractorMapeo
from services.extractor.catalogo_extractor_Services import forma_de_guardar
from services.extractor.conteo_por_unidad_Services import contar_por_unidad_y_mes_de_nacimiento
from services.extractor.leer_archivo_extractor_Services import filas_que_cuentan, leer_fecha
from shared.MESES import mes_desplazado


def lados_del_archivo(mapeo: IndicadorExtractorMapeo, archivo: str) -> list[tuple[str, dict]]:
    """(lado, bloque del mapeo) de cada lado del indicador que sale de este archivo."""
    lados = []

    for lado, fuente in (("numerador", mapeo.reporte.numerador), ("denominador", mapeo.reporte.denominador)):
        if getattr(fuente, "fuente", None) == "extractor" and getattr(fuente, "archivo", None) == archivo:
            lados.append((lado, fuente.model_dump()))

    return lados


##--------------------------------------

def _defunciones_de_los_meses_que_guarda(lector: LectorExcel, config: dict, anio: int, mes_nombre: str, catalogo: dict) -> dict[str, int]:
    """Neonatal 04: las defunciones van al mes del reporte de su nacimiento y el archivo solo deja su parte en los 3 meses que puede tocar."""
    por_mes = contar_por_unidad_y_mes_de_nacimiento(lector, config, anio, mes_nombre)
    meses_que_guarda = {(anio_k, mes_k) for mes_k, anio_k in (mes_desplazado(mes_nombre, anio, k) for k in (0, 1, 2))}
    conteo = {nombre: 0 for nombre in catalogo.values()}

    for mes_del_reporte, por_unidad in por_mes.items():
        if mes_del_reporte in meses_que_guarda:
            for unidad, cantidad in por_unidad.items():
                conteo[unidad] += cantidad

    return conteo


##--------------------------------------

def aporte_del_archivo(indicador: str, mapeo: IndicadorExtractorMapeo, lado: str, config: dict,
                       lector: LectorExcel, anio: int, mes_nombre: str) -> tuple[dict[str, int], dict]:
    """
    ({unidad: casos}, resumen de filas). Usa las mismas piezas que la subida, asi que si el archivo
    no es del mes declarado o no trae las columnas, levanta el mismo error que levantaria Generar.
    """

    # 1. Las filas que pasan los filtros del mapeo, con su unidad (vacia si no es del catalogo)
    filas, catalogo = filas_que_cuentan(lector, config, anio, mes_nombre, con_fuera_de_catalogo=True)
    del_catalogo = filas[filas["unidad"].notna()]
    resumen = {"filasQueCuentan": len(filas), "fueraDeCatalogo": len(filas) - len(del_catalogo), "sinFecha": None, "error": None}

    # 2. Los que se acomodan por su fecha de ingreso no se pueden guardar si alguna fila no la trae legible
    forma = forma_de_guardar(indicador, mapeo)

    if forma == "porFechaDeIngreso":
        columna = config["columnaMesDeConteo"]
        sin_fecha = int(leer_fecha(filas[columna]).isna().sum())
        resumen["sinFecha"] = sin_fecha
        if sin_fecha:
            resumen["error"] = f"{sin_fecha} fila(s) que cuentan no traen una fecha legible en '{columna}': así no se puede guardar."

    # 3. Casos por unidad, como quedarian guardados
    if forma == "conDesfase" and lado == "numerador":
        return _defunciones_de_los_meses_que_guarda(lector, config, anio, mes_nombre, catalogo), resumen

    cuenta = del_catalogo["unidad"].value_counts()
    return {nombre: int(cuenta.get(nombre, 0)) for nombre in catalogo.values()}, resumen
