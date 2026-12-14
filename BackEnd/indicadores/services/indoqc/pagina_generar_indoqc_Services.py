"""
Lo que pide la pagina de captura de INDOQC: cada indicador con el reporte y las columnas que hay
que consultar en INDOQ Central, y sus unidades.
Usado en: Controller/indoqc_Controller.py
"""
from schemas.model.pagina_generar_Model import IndicadorGenerarIndoqc, UnidadIndoqc
from services.indoqc.catalogo_indoqc_Services import mapeo_y_unidades
from services.informacion.lista_indicadores_Services import indicadores_del_modulo


def indicadores_para_generar() -> list[IndicadorGenerarIndoqc]:
    """Lo comun del mapeo mas de que reporte y columnas de INDOQC sale cada valor."""
    lista = []

    for base in indicadores_del_modulo("indoqc"):
        mapeo, unidades = mapeo_y_unidades(base.indicador)
        reporte = mapeo.reporte
        lista.append(IndicadorGenerarIndoqc(
            **base.model_dump(),
            menu=reporte.consultaIndoqc.menu,
            tipoReporte=reporte.consultaIndoqc.tipoReporte,
            filtroUnidades=reporte.consultaIndoqc.unidades,
            columnaNumerador=reporte.numerador.columna,
            columnaDenominador=reporte.denominador.columna,
            unidades=[UnidadIndoqc(clave=clave, nombre=nombre) for clave, nombre in unidades.items()],
        ))

    return lista
