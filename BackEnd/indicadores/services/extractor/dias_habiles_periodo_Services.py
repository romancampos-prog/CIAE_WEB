"""
Dias habiles de un periodo IMSS (del 26 del mes anterior al 25): lunes a viernes sin los
festivos de mapeo/catalogos/festivos.json.
Usado en: services/extractor/valor_por_unidad_Services.py
"""
from datetime import date

import pandas as pd

from datos.lectura_mapeo.mapeo_indicadores_Datos import catalogo_festivos
from services.extractor.festivos_por_regla_Services import festivos_del_anio
from shared.MESES import MESES_ESTANDAR, mes_desplazado


def _festivos(anio: int) -> pd.DatetimeIndex:
    """La lista de festivos.json manda (por si el IMSS cambia un dia); si el año no esta, se calcula por regla."""
    dias = catalogo_festivos().get(str(anio)) or festivos_del_anio(anio)

    return pd.to_datetime(dias)


##--------------------------------------

def es_dia_habil(fechas: pd.Series, anio: int) -> pd.Series:
    """True por cada fecha que es lunes a viernes y no es festivo; sin fecha, False."""
    return fechas.notna() & (fechas.dt.weekday < 5) & ~fechas.dt.normalize().isin(_festivos(anio))


##--------------------------------------

def dias_habiles_del_periodo(anio: int, mes_nombre: str) -> int:
    """Cuantos dias habiles tiene el periodo IMSS del mes."""
    mes_anterior, anio_anterior = mes_desplazado(mes_nombre, anio, -1)
    dias = pd.Series(pd.date_range(
        date(anio_anterior, MESES_ESTANDAR.index(mes_anterior) + 1, 26),
        date(anio, MESES_ESTANDAR.index(mes_nombre) + 1, 25),
    ))
    return int(es_dia_habil(dias, anio).sum())
