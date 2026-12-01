"""
Leer el Excel crudo mensual del Extractor: la hoja que trae las columnas del mapeo, validar que
sea del mes declarado, las filas que pasan los filtros con su unidad, y las fechas tal como
vienen (2025 en texto, 2026 como fecha de Excel).
Usado en: services/extractor/conteo_*_Services.py
"""
import pandas as pd

from compartido.extraccion_excel.detalle_extraccion_Model import DetalleFiltroConteo
from compartido.extraccion_excel.modos_por_filtro.mascara_filtros_Services import mascara_filtros
from compartido.extraccion_excel.motor_extraccion_Services import columnas_esperadas
from datos.excel_subido.lector_excel_Datos import LectorExcel, numeros_escritos_como_texto
from shared.MESES import MESES_ESTANDAR
from shared.UNIDADES import CATALOGOS_UNIDADES, CLAVE_UNIDADES_F

# Sin catalogoUnidades se agrupa por la UMF de adscripcion: el SUI-13 trae la clave recortada
# ("11011125"), y sus 6 primeras cifras identifican la unidad (EH 03, DM 04, DM 05).
DIGITOS_CLAVE_UMF = 6


def columnas_por_nombre(config: dict) -> list[str]:
    """Columnas que el codigo usa por nombre (no por letra): la de unidad y las fechas (sobrevida, mes de conteo)."""
    nombres = [config["agrupacion"]] if config.get("agrupacion") else []

    regla = config.get("mesDelReporte") or {}

    for columna in ("columnaFechaNacimiento", "columnaFechaDefuncion"):
        if regla.get(columna):
            nombres.append(regla[columna])

    if config.get("columnaMesDeConteo"):
        nombres.append(config["columnaMesDeConteo"])

    return nombres


##--------------------------------------

def periodo_del_archivo(df, columnas: dict | None = None) -> dict | None:
    """
    El mes y año que dice el propio archivo en sus columnas de periodo (en el SUI-13 "mes"/"anio",
    en Egresos TOCO "mesm"/"aniom" -- las dice 'columnasPeriodo' del mapeo): el valor que MAS SE
    REPITE en cada una, y que parte de las filas lo trae (es normal que haya algunas de un mes
    vecino). None si el archivo no trae esas columnas o vienen vacias.
    """

    col_mes  = (columnas or {}).get("mes", "mes")
    col_anio = (columnas or {}).get("anio", "anio")

    if col_mes not in df.columns or col_anio not in df.columns:
        return None

    combinaciones = df[[col_mes, col_anio]].dropna()

    if combinaciones.empty:
        return None

    mes_mas_comun, anio_mas_comun = combinaciones.mode().iloc[0]
    mes, anio = int(mes_mas_comun), int(anio_mas_comun)
    del_periodo = (pd.to_numeric(combinaciones[col_mes], errors="coerce") == mes) & (pd.to_numeric(combinaciones[col_anio], errors="coerce") == anio)

    return {"mes": mes, "anio": anio, "porcentaje": round(100 * float(del_periodo.mean()), 1)}


##--------------------------------------

def validar_mes_anio_archivo(df, anio: int, mes_nombre: str, columnas: dict | None = None) -> None:
    """
    Detecta el error mas comun: subir el archivo de un mes mientras se declara otro. Las columnas
    de periodo las declaro quien lo exporto, no necesariamente el mes real de cada fila; se compara
    contra el valor que mas se repite (no exige el 100%). No depende del nombre del archivo.
    """

    periodo = periodo_del_archivo(df, columnas)

    if periodo is None:
        return  # el archivo no trae estas columnas -- no se puede validar, se deja pasar

    if periodo["mes"] != MESES_ESTANDAR.index(mes_nombre) + 1 or periodo["anio"] != int(anio):
        raise ValueError(
            f"El archivo parece ser de {periodo['mes']:02d}/{periodo['anio']} "
            f"(según sus propias columnas mes/anio), pero declaraste {mes_nombre} {anio}. "
            f"Revisa que sea el archivo correcto antes de subirlo."
        )


##--------------------------------------

def hoja_del_archivo(lector: LectorExcel, config: dict) -> pd.DataFrame:
    """La hoja que trae los encabezados del mapeo en sus letras (y las columnas que se usan por nombre), con sus numeros ya como numero."""
    df = lector.hoja_con_columnas(columnas_esperadas("FILTRO_CONTEO", config), config.get("encabezado", 1), columnas_por_nombre(config))
    return numeros_escritos_como_texto(df, config)


##--------------------------------------

def filas_que_cuentan(lector: LectorExcel, config: dict, anio: int, mes_nombre: str,
                      con_fuera_de_catalogo: bool = False) -> tuple[pd.DataFrame, dict]:
    """
    Las filas del archivo que pasan los filtros del bloque del mapeo (filtroColumna +
    filtroGrupoColumnas, la misma regla que FILTRO_CONTEO), con su unidad en la columna
    "unidad" (de 'agrupacion' buscada en 'catalogoUnidades'); las de unidades fuera del
    catalogo se quitan, salvo con_fuera_de_catalogo (quedan con "unidad" vacia: DM 05 las
    suma al TOTAL_OOAD). Regresa (filas, catalogo).
    """

    nombre_catalogo = config.get("catalogoUnidades")
    catalogo = CLAVE_UNIDADES_F if nombre_catalogo is None else CATALOGOS_UNIDADES.get(nombre_catalogo)

    if catalogo is None:
        raise ValueError(f"catalogoUnidades '{nombre_catalogo}' no existe -- opciones: {list(CATALOGOS_UNIDADES)}")

    df = hoja_del_archivo(lector, config)
    validar_mes_anio_archivo(df, anio, mes_nombre, config.get("columnasPeriodo"))

    filas = df[mascara_filtros(df, DetalleFiltroConteo.model_validate(config))].copy()
    # Una clave numerica con celdas vacias en la columna llega como float ("110804012151.0").
    claves = filas[config["agrupacion"]].astype(str).str.strip().str.replace(r"\.0$", "", regex=True)
    if nombre_catalogo is None:
        claves = claves.str[:DIGITOS_CLAVE_UMF]
    filas["unidad"] = claves.map(catalogo)

    return (filas if con_fuera_de_catalogo else filas[filas["unidad"].notna()]), catalogo


##--------------------------------------

def leer_fecha(columna: pd.Series) -> pd.Series:
    """
    Fechas como vienen en los reportes: 2026 trae fecha de Excel ("2026-01-17 14:32:00") y
    2025 texto con "p. m." ("28/12/2025 02:12:00 p. m."); el SUI-13 las trae pegadas DDMMAAAA
    ("11072025", o como numero sin el cero inicial). Lo que no se pueda leer queda vacio.
    """
    texto = columna.astype(str).str.strip().str.replace("p. m.", "PM", regex=False).str.replace("a. m.", "AM", regex=False)
    fechas = pd.Series(pd.NaT, index=columna.index)

    for formato in ("%Y-%m-%d %H:%M:%S", "%Y-%m-%d", "%d/%m/%Y %I:%M:%S %p", "%d/%m/%Y %H:%M:%S", "%d/%m/%Y"):
        fechas = fechas.fillna(pd.to_datetime(texto, errors="coerce", format=formato))

    pegadas = texto.str.replace(r"\.0$", "", regex=True)
    pegadas = pegadas.where(pegadas.str.fullmatch(r"\d{7,8}")).str.zfill(8)
    return fechas.fillna(pd.to_datetime(pegadas, errors="coerce", format="%d%m%Y"))
