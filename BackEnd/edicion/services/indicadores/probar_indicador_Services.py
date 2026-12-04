"""
Probar con un mes: corre lo editado (sin guardarlo) con los mismos pasos de Generar de FTP -extraer de los
reportes de las unidades, calcular y semaforizar- y lo pone junto a lo que ya esta generado de ese mes,
para ver el efecto del cambio antes de guardar. No escribe nada en el mapeo ni en BD_CIAE.
Solo FTP: los de archivo (IAAS, Extractor) dependen del Excel que se sube en Generar.
Usado en: edicion/Controller/edicion_indicadores_Controller.py
"""
from fastapi import HTTPException
from pydantic import ValidationError

from datos.bd_ciae.historico_indicador_Datos import leer_historico_indicador
from edicion.datos.mapeo.archivos_mapeo_Datos import ubicar_indicador
from edicion.services.indicadores.validar_indicador_Services import errores_del_indicador
from schemas.model.mapeo_ftp_Model import IndicadorFTPMapeo
from services.ftp.calcular_indicador_ftp_Services import calcular_indicador
from services.ftp.extraer_indicador_ftp_Services import extraer_indicador
from services.semaforo.color_semaforo_Services import semaforizar_unidades
from shared.MESES import MESES_ESTANDAR


def probar_indicador(clave: str, carpeta: str | None, indicador: dict, ano: int, mes: int) -> tuple[str, dict]:

    # 1. Solo FTP, y que lo editado este completo (los mismos errores que al guardar)
    ubicado = ubicar_indicador(clave)
    carpeta = ubicado[0] if ubicado else carpeta

    if carpeta != "ftp":
        raise HTTPException(400, "Probar con un mes solo está para indicadores del FTP; los de archivo se prueban subiendo el Excel en Generar.")

    errores = errores_del_indicador(indicador, carpeta)
    if errores:
        raise HTTPException(422, "No se probó. Revisa:\n" + "\n".join(errores))

    try:
        # "modulo" no va escrito en el JSON (lo da la carpeta) y un indicador nuevo aun no tiene fecha
        mapeo = IndicadorFTPMapeo.model_validate({"fechaModificacion": "", **indicador, "modulo": "ftp"})
    except ValidationError as error:
        raise HTTPException(422, f"Lo editado no tiene la forma de un indicador del FTP: {error}")

    # 2. Extraer, calcular y semaforizar como en Generar (pasos 3-5 de generar_indicador_ftp), sin guardar
    mes_texto = f"{mes:02d}"
    extraidos, restricciones = extraer_indicador(clave, str(ano), mes_texto, None, mapeo)
    resultados, errores_calculo = calcular_indicador(extraidos, mapeo.reporte.operacion)
    unidades = semaforizar_unidades(resultados, mapeo.semaforo, mes_texto)

    # 3. Lo que ya esta generado de ese mes, para comparar
    nombre_mes = MESES_ESTANDAR[mes - 1]
    guardado = (leer_historico_indicador(clave, str(ano)).get("MESES", {}).get(nombre_mes) or {}).get("Reporte") or {}

    filas = [
        {
            "unidad": unidad,
            "numerador": datos.numerador, "denominador": datos.denominador,
            "resultado": datos.resultado, "color": datos.color,
            "guardado": _como_guardado(guardado.get(unidad)),
            "errorCalculo": errores_calculo.get(unidad),
        }
        for unidad, datos in unidades.items()
    ]
    cambian = sum(1 for fila in filas if fila["guardado"] and fila["guardado"]["resultado"] != fila["resultado"])

    mensaje = f"Prueba de {clave} con {nombre_mes} {ano}: {len(filas)} unidades" + (f", {cambian} cambian contra lo generado." if guardado else ", ese mes no estaba generado.")
    return mensaje, {
        "mes": nombre_mes, "ano": ano, "hayGuardado": bool(guardado), "cambian": cambian,
        "unidades": filas, "restricciones": {tipo: error.model_dump() for tipo, error in restricciones.items()},
    }


##--------------------------------------

def _como_guardado(unidad: dict | None) -> dict | None:
    """Lo guardado en BD_CIAE ({numerador, denominador, "%", desempeno}) con los mismos nombres que la prueba."""

    if not unidad:
        return None
    return {"numerador": unidad.get("numerador"), "denominador": unidad.get("denominador"), "resultado": unidad.get("%"), "color": unidad.get("desempeno")}
