"""
Entrar al editor de indicadores: ademas de tener sesion de admin, se confirma otra vez la contraseña.
Usado en: edicion/Controller/edicion_indicadores_Controller.py
"""
from compartido.auditoria_Services import registrar
from compartido.validar_archivo_Services import exigir_contrasena


def confirmar_acceso(usuario: str, password: str) -> tuple[str, dict]:

    # 1. La contraseña del admin otra vez (403 si no coincide)
    exigir_contrasena(usuario, password)

    # 2. Queda registrado quien entro
    registrar("EDICION_ACCESO", usuario=usuario)

    return "Acceso al editor confirmado", {"usuario": usuario}
