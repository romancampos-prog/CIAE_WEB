"""
Vista previa del Excel de un mes de un archivo del Extractor, ANTES de guardarlo: lee el archivo
con los mismos pasos que la subida y responde que trae (periodo, filas, casos por unidad de cada
indicador) junto a lo que ya estaba guardado de ese mes y al mes anterior. No escribe nada: para
guardar, el front manda el mismo archivo a /generar.
Usado en: Controller/extractor_Controller.py
"""
import pandas as pd

from datos.excel_subido.lector_excel_Datos import LectorExcel
from datos.lectura_mapeo.mapeo_por_modulo_Datos import cargar_indicador_extractor
from schemas.model.mapeo_extractor_Model import IndicadorExtractorMapeo
from schemas.model.vista_previa_extractor_Model import ConteoUnidadVistaPrevia, LadoVistaPrevia, PeriodoDelArchivo, VistaPreviaExtractor
from compartido.validar_archivo_Services import validar_archivo_subido
from services.extractor.aporte_del_archivo_Services import aporte_del_archivo, lados_del_archivo
from services.extractor.aporte_guardado_Services import aporte_guardado
from services.extractor.catalogo_extractor_Services import indicadores_del_archivo, nombre_archivo
from services.extractor.leer_archivo_extractor_Services import hoja_del_archivo, periodo_del_archivo
from services.extractor.subir_archivo_extractor_Services import validar_mes
from shared.MESES import MESES_ESTANDAR, mes_desplazado

# Un cambio contra el mes anterior se marca si es de al menos 5 casos Y de al menos la mitad de lo
# que habia (de 0 a 7 si, de 2 a 4 no: en unidades chicas brincar unos cuantos casos es normal).
DIFERENCIA_MINIMA = 5
CAMBIO_FUERTE = 0.5
REGLA_ALERTA = (f"Cambio fuerte: una diferencia de {DIFERENCIA_MINIMA} casos o más que además es "
                f"{int(CAMBIO_FUERTE * 100)} % o más de lo que tuvo la unidad el mes anterior.")


def _hay_alerta(del_archivo: int, mes_anterior: int | None) -> bool:
    if mes_anterior is None:
        return False

    diferencia = abs(del_archivo - mes_anterior)
    return diferencia >= DIFERENCIA_MINIMA and diferencia >= CAMBIO_FUERTE * max(mes_anterior, 1)


##--------------------------------------

def _conteo(unidad: str, del_archivo: int, guardado: int | None, mes_anterior: int | None) -> ConteoUnidadVistaPrevia:
    return ConteoUnidadVistaPrevia(unidad=unidad, archivo=del_archivo, guardado=guardado, mesAnterior=mes_anterior,
                                   alerta=_hay_alerta(del_archivo, mes_anterior))


##--------------------------------------

def _lado_vista_previa(indicador: str, mapeo: IndicadorExtractorMapeo, lado: str, config: dict,
                       lector: LectorExcel, anio: int, mes_nombre: str) -> LadoVistaPrevia:
    """Un lado: lo que trae el archivo por unidad junto a lo guardado de ese mes y del anterior."""

    # 1. Lo que trae el archivo (si Generar fallaria con el, aqui sale el mismo error)
    try:
        del_archivo, resumen = aporte_del_archivo(indicador, mapeo, lado, config, lector, anio, mes_nombre)
    except (KeyError, ValueError) as error:
        return LadoVistaPrevia(indicador=indicador, lado=lado, error=str(error))

    # 2. Lo guardado: el mes que se va a reemplazar y el anterior
    mes_anterior, anio_anterior = mes_desplazado(mes_nombre, anio, -1)
    guardado = aporte_guardado(indicador, mapeo, lado, anio, mes_nombre)
    anterior = aporte_guardado(indicador, mapeo, lado, anio_anterior, mes_anterior)

    # 3. Unidad por unidad, y el total
    unidades = [
        _conteo(unidad, del_archivo.get(unidad, 0),
                None if guardado is None else guardado.get(unidad, 0),
                None if anterior is None else anterior.get(unidad, 0))
        for unidad in dict.fromkeys([*del_archivo, *(guardado or {}), *(anterior or {})])
    ]
    total = _conteo("Total", sum(del_archivo.values()),
                    None if guardado is None else sum(guardado.values()),
                    None if anterior is None else sum(anterior.values()))

    return LadoVistaPrevia(indicador=indicador, lado=lado, **resumen, unidades=unidades, total=total,
                           alertas=sum(u.alerta for u in unidades))


##--------------------------------------

def _primera_hoja_que_abre(lector: LectorExcel, configs: list[dict]) -> tuple[pd.DataFrame, dict]:
    """
    La hoja segun el primer indicador cuya configuracion la encuentre: si uno tiene mal sus columnas,
    los demas se siguen pudiendo guardar. Si ninguno puede, sale el error del primero.
    """
    errores = []

    for config in configs:
        try:
            return hoja_del_archivo(lector, config), config
        except (KeyError, ValueError) as error:
            errores.append(error)

    raise ValueError(str(errores[0]))


##--------------------------------------

def vista_previa_archivo(anio: int, mes: str, nombre_subido: str, contenido: bytes, peso: int, archivo: str) -> tuple[str, dict]:
    """Endpoint de vista previa: (mensaje, datos) sin guardar nada."""

    # 1. Validar el mes y el archivo subido, igual que al generar
    validar_mes(mes)
    validar_archivo_subido(contenido, peso, nombre_subido, archivo)

    # 2. Los lados de cada indicador que salen de este archivo (del mapeo)
    lados = []

    for indicador in indicadores_del_archivo(archivo):
        mapeo = cargar_indicador_extractor(indicador)
        lados += [(indicador, mapeo, lado, config) for lado, config in lados_del_archivo(mapeo, archivo)]

    mes_anterior, anio_anterior = mes_desplazado(mes, anio, -1)
    vista = VistaPreviaExtractor(archivo=archivo, nombreArchivo=nombre_archivo(archivo), anio=anio, mes=mes,
                                 mesAnterior=f"{mes_anterior} {anio_anterior}", reglaAlerta=REGLA_ALERTA)
    # Lo de "se va a reemplazar" depende de BD_CIAE, no del archivo: se sabe aunque el archivo no sirva
    vista.yaSubido = any(aporte_guardado(indicador, mapeo, lado, anio, mes) is not None for indicador, mapeo, lado, _ in lados)

    # 3. La hoja del archivo: cuantas filas trae y de que periodo dice ser
    try:
        lector = LectorExcel(contenido)
    except Exception:   # pandas, openpyxl, xlrd y zip levantan cada uno su propio error con un archivo que no es Excel
        vista.errorArchivo = "No se pudo abrir el archivo como Excel: revisa que se haya convertido y guardado como .xlsx."
        return f"No se pudo leer el {vista.nombreArchivo}", vista.model_dump()

    try:
        df, config_que_abre = _primera_hoja_que_abre(lector, [config for _, _, _, config in lados])
    except ValueError as error:   # ninguna hoja trae las columnas del mapeo (el mensaje dice cual se parecio mas)
        vista.errorArchivo = str(error)
        return f"No se pudo leer el {vista.nombreArchivo}", vista.model_dump()

    periodo = periodo_del_archivo(df, config_que_abre.get("columnasPeriodo"))
    vista.filasLeidas = len(df)

    if periodo:
        vista.periodo = PeriodoDelArchivo(**periodo)
        vista.periodoCoincide = periodo["mes"] == MESES_ESTANDAR.index(mes) + 1 and periodo["anio"] == anio

    # 4. Cada lado contra lo guardado
    vista.lados = [_lado_vista_previa(indicador, mapeo, lado, config, lector, anio, mes) for indicador, mapeo, lado, config in lados]

    return f"Vista previa de {vista.nombreArchivo} de {mes} {anio}: todavía no se guardó nada", vista.model_dump()
