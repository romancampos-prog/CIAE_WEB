"""
Conexion al servidor FTP del IMSS (usuario y contraseña del .env).
Usado en: indicadores/services/ftp/extraer_indicador_ftp_Services.py (y epidemiologia)
"""
from ftplib import FTP

from configs.settings import FTP_PASS, FTP_SERVER, FTP_USER


def conectar_ftp() -> FTP | None:
    # NOTA: se intento migrar a FTP_TLS (conexion cifrada) pero el servidor
    # del IMSS rechazo la conexion -- no soporta FTPS por ahora. Pendiente
    # de confirmar con el equipo que administra ese servidor si algun dia
    # lo habilitan, para volver a intentar este cambio.
    try:
        ftp = FTP()
        ftp.connect(FTP_SERVER, 21, timeout=120)
        ftp.login(FTP_USER, FTP_PASS)
        ftp.set_pasv(True)
        print(f"Conexión establecida con {FTP_SERVER}")
        return ftp
    except Exception as error:
        print(f"Error al conectar al FTP: {error}")
        return None


##--------------------------------------

def conectar_varias_ftp(cantidad: int) -> list[FTP]:
    """
    Hasta `cantidad` conexiones. Si la primera falla regresa []; si una extra falla (ej. el servidor
    limita conexiones) se sigue con las que ya abrieron, sin reintentar.
    """
    conexiones = []

    for _ in range(cantidad):
        ftp = conectar_ftp()
        if not ftp:
            break
        conexiones.append(ftp)

    return conexiones


##--------------------------------------

def desconectar_ftp(ftp: FTP | None) -> None:
    if not ftp:
        return

    try:
        ftp.quit()
        print("Sesión FTP cerrada correctamente.")
    except Exception:
        ftp.close()
        print("Conexión forzada a cerrar.")
