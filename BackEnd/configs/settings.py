#----------------- SETTINGS.PY -----------------#
"""
Módulo  : settings.py
Carpeta : configs/
Qué hace: Configuración global — rutas, variables de entorno y constantes del proyecto.
Usado en: todos los módulos
"""

from datetime import time
from pathlib import Path 
from dotenv import load_dotenv
import os

load_dotenv()

# ─── Rutas base ───────────────────────────────────────────
BASE_DIR = Path(__file__).resolve().parent.parent
# Por seguridad, los datos viven fuera del repo (sibling de WEB_CIAE_SERVER), en BD_CIAE.
DATA_DIR  = BASE_DIR.parent.parent / "BD_CIAE"
DATA_INDICADORES = BASE_DIR.parent.parent / "BD_CIAE/INDICADORES"
DATA_POBLACION_INFOSALUD = BASE_DIR.parent.parent / "BD_CIAE/POBLACION_INFOSALUD"
DATA_CENSO_DM = BASE_DIR.parent.parent / "BD_CIAE/CENSO_DM"
# Usuarios de cada hospital/UMF (hash, rol y nombres de su unidad): son datos, no van en git.
DATA_USUARIOS_UNIDADES = BASE_DIR.parent.parent / "BD_CIAE/USUARIOS/usuarios_unidades.json"
# Usuarios internos de CIAE (hash y rol).
DATA_USUARIOS_INTERNOS = BASE_DIR.parent.parent / "BD_CIAE/USUARIOS/usuarios_internos.json"
# Historial de cambios del editor de indicadores (copia de cada version guardada).
DATA_EDICION_INDICADORES = BASE_DIR.parent.parent / "BD_CIAE/EDICION_INDICADORES"
# Respaldo diario de BD_CIAE: en Documentos de quien corre el backend (lejos del repo y de BD_CIAE,
# para que un borrado de esas carpetas no se lleve tambien los respaldos).
RESPALDOS_BD_CIAE = Path.home() / "Documents" / "RESPALDOS_BD_CIAE"
DIAS_DE_RESPALDO = 30
HORA_RESPALDO = time(19, 0)   # todos los días a las 7 pm


# ─── Auth ─────────────────────────────────────────────────
SECRET_KEY = os.getenv("SECRET_KEY")


# ─── FTP ──────────────────────────────────────────────────
FTP_SERVER = os.getenv("FTP_SERVER")
FTP_USER   = os.getenv("FTP_USER")
FTP_PASS   = os.getenv("FTP_PASS")

# Conexiones a la vez al bajar los reportes de las 46 unidades. El FTP (FileZilla Server 0.9.41)
# no anuncia su limite y es institucional: 3 ya da casi toda la ganancia (4 midio 3.3x, 6 solo 3.9x).
FTP_CONEXIONES_SIMULTANEAS = 3