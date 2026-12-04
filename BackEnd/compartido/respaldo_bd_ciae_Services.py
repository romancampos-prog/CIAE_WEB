"""
Módulo  : respaldo_bd_ciae_Services.py
Carpeta : compartido/
Qué hace: Respaldo diario de BD_CIAE: un .zip por día (BD_CIAE_AAAA-MM-DD.zip) en Documentos,
          guardando solo los últimos DIAS_DE_RESPALDO. Corre dentro del backend: todos los días a
          HORA_RESPALDO (7 pm); si el backend arranca después de esa hora y falta el de hoy, lo
          hace al arrancar; si falla, reintenta cada hora. No depende de una tarea de Windows.
          Si BD_CIAE se ve incompleta (borrada o vaciada), la copia se guarda aparte como
          ..._REVISAR.zip y no se reemplaza ni se borra ningún respaldo bueno.
Usado en: main.py
"""
import asyncio
import zipfile
from datetime import date, datetime, timedelta

from configs.settings import DATA_DIR, DIAS_DE_RESPALDO, HORA_RESPALDO, RESPALDOS_BD_CIAE
from compartido.auditoria_Services import registrar

PREFIJO = "BD_CIAE_"
REINTENTAR_EN = 60 * 60   # segundos: si el respaldo falló, se vuelve a intentar en una hora
RESPALDOS_BUENOS = f"{PREFIJO}????-??-??.zip"   # deja fuera los _REVISAR
CARPETAS_OBLIGATORIAS = ("INDICADORES", "USUARIOS", "POBLACION_INFOSALUD")
MINIMO_CONTRA_EL_ANTERIOR = 0.8   # con menos del 80% de los archivos del último respaldo, algo se borró


def _archivos_del_ultimo_bueno() -> int:
    """Cuántos archivos trae el respaldo bueno más reciente que se pueda abrir; 0 si no hay."""
    for respaldo in sorted(RESPALDOS_BD_CIAE.glob(RESPALDOS_BUENOS), reverse=True):
        try:
            with zipfile.ZipFile(respaldo) as zip_respaldo:
                return len(zip_respaldo.namelist())
        except zipfile.BadZipFile:
            continue

    return 0


##--------------------------------------

def _motivo_de_sospecha() -> str | None:
    """Por qué BD_CIAE no parece estar completa; None si se ve bien."""
    vacias = [carpeta for carpeta in CARPETAS_OBLIGATORIAS if not any(r.is_file() for r in (DATA_DIR / carpeta).rglob("*"))]

    if vacias:
        return f"faltan o están vacías: {', '.join(vacias)}"

    ahora = sum(1 for ruta in DATA_DIR.rglob("*") if ruta.is_file())
    antes = _archivos_del_ultimo_bueno()

    if ahora < antes * MINIMO_CONTRA_EL_ANTERIOR:
        return f"hay {ahora} archivos y el último respaldo tenía {antes}"

    return None


##--------------------------------------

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
    respaldos = sorted(RESPALDOS_BD_CIAE.glob(RESPALDOS_BUENOS))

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

    # 2. Si BD_CIAE se ve incompleta, la copia va aparte y los buenos no se tocan
    motivo = _motivo_de_sospecha()
    if motivo:
        destino = destino.with_name(f"{destino.stem}_REVISAR.zip")

    # 3. Comprimir a un temporal y renombrar al final: si algo truena a la mitad no queda un
    #    .zip a medias con el nombre de hoy (y el respaldo anterior sigue intacto)
    temporal = destino.with_suffix(".tmp")
    cantidad = _comprimir_bd_ciae(temporal)
    temporal.replace(destino)

    # 4. Quitar los que ya pasaron de DIAS_DE_RESPALDO y dejar constancia
    if motivo:
        print(f"¡REVISA BD_CIAE! {motivo}. No se reemplazó ni se borró ningún respaldo.")
        registrar("RESPALDO_BD_CIAE_SOSPECHOSO", detalle=f"{destino.name}: {motivo}")
        return str(destino)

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
