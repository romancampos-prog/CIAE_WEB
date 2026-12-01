"""
Módulo  : respaldo_bd_ciae_Services.py
Carpeta : compartido/
Qué hace: Respaldo diario de BD_CIAE: un .zip por día (BD_CIAE_AAAA-MM-DD.zip) en Documentos,
          guardando solo los últimos DIAS_DE_RESPALDO. Corre dentro del backend: todos los días a
          HORA_RESPALDO (7 pm); si el backend arranca después de esa hora y falta el de hoy, lo
          hace al arrancar; si falla, reintenta cada hora. No depende de una tarea de Windows.
Usado en: main.py
"""
import asyncio
import zipfile
from datetime import date, datetime, timedelta

from configs.settings import DATA_DIR, DIAS_DE_RESPALDO, HORA_RESPALDO, RESPALDOS_BD_CIAE
from compartido.auditoria_Services import registrar

PREFIJO = "BD_CIAE_"
REINTENTAR_EN = 60 * 60   # segundos: si el respaldo falló, se vuelve a intentar en una hora


def _comprimir_bd_ciae(destino) -> int:
    """Escribe el .zip con todo BD_CIAE; regresa cuántos archivos metió."""
    archivos = [ruta for ruta in DATA_DIR.rglob("*") if ruta.is_file()]

    with zipfile.ZipFile(destino, "w", zipfile.ZIP_DEFLATED) as zip_respaldo:
        for ruta in archivos:
            zip_respaldo.write(ruta, ruta.relative_to(DATA_DIR.parent))

    return len(archivos)


##--------------------------------------

def _borrar_respaldos_viejos() -> None:
    """Deja solo los últimos DIAS_DE_RESPALDO (el nombre lleva la fecha, así que ordenar por nombre = por día)."""
    respaldos = sorted(RESPALDOS_BD_CIAE.glob(f"{PREFIJO}*.zip"))

    for viejo in respaldos[:-DIAS_DE_RESPALDO]:
        viejo.unlink()


##--------------------------------------

def respaldar(reemplazar: bool) -> str | None:
    """
    Crea el respaldo de hoy. Con reemplazar=False no hace nada si ya existe (regresa None);
    con reemplazar=True lo vuelve a hacer (el de las 7 pm reemplaza al que se haya hecho antes ese día).
    """

    # 1. ¿Ya está el de hoy?
    RESPALDOS_BD_CIAE.mkdir(parents=True, exist_ok=True)
    destino = RESPALDOS_BD_CIAE / f"{PREFIJO}{date.today().isoformat()}.zip"

    if destino.exists() and not reemplazar:
        return None

    # 2. Comprimir a un temporal y renombrar al final: si algo truena a la mitad no queda un
    #    .zip a medias con el nombre de hoy (y el respaldo anterior sigue intacto)
    temporal = destino.with_suffix(".tmp")
    cantidad = _comprimir_bd_ciae(temporal)
    temporal.replace(destino)

    # 3. Quitar los que ya pasaron de DIAS_DE_RESPALDO y dejar constancia
    _borrar_respaldos_viejos()
    registrar("RESPALDO_BD_CIAE", detalle=f"{destino.name} ({cantidad} archivos)")

    return str(destino)


##--------------------------------------

def _segundos_hasta_las_7pm() -> float:
    """Hasta la próxima HORA_RESPALDO (hoy si todavía no llega, si no mañana)."""
    ahora = datetime.now()
    siguiente = datetime.combine(ahora.date(), HORA_RESPALDO)

    if siguiente <= ahora:
        siguiente += timedelta(days=1)

    return (siguiente - ahora).total_seconds()


##--------------------------------------

async def _intentar_respaldo(reemplazar: bool) -> bool:
    """Un intento; un error se avisa (consola y auditoría) sin tumbar el backend. Regresa si salió bien."""
    try:
        creado = await asyncio.to_thread(respaldar, reemplazar)
        if creado:
            print(f"Respaldo de BD_CIAE creado: {creado}")
        return True
    except Exception as error:
        print(f"No se pudo respaldar BD_CIAE: {error}")
        registrar("RESPALDO_BD_CIAE_FALLIDO", detalle=str(error))
        return False


##--------------------------------------

async def respaldo_diario() -> None:
    """
    Tarea de fondo del backend: respaldo todos los días a las 7 pm.
    Si el backend arranca después de las 7 pm y el de hoy no está (la PC estaba apagada a esa
    hora), se hace al arrancar. Si un intento falla, se reintenta cada hora hasta que salga.
    """

    # 1. Al arrancar: ya pasaron las 7 pm y falta el de hoy
    if datetime.now().time() >= HORA_RESPALDO:
        while not await _intentar_respaldo(reemplazar=False):
            await asyncio.sleep(REINTENTAR_EN)

    # 2. Cada día a las 7 pm
    while True:
        await asyncio.sleep(_segundos_hasta_las_7pm())

        while not await _intentar_respaldo(reemplazar=True):
            await asyncio.sleep(REINTENTAR_EN)
