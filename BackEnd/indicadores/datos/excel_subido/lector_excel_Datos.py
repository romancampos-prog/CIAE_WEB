"""
Lectura de los Excel que sube el usuario (Extractor e IAAS). Los convierte con distintas
versiones y cada una nombra la hoja diferente ("Hoja1", "Sheet1", "reporte_defunciones"...): por
eso la hoja no se busca por nombre sino por su contenido. Las columnas siguen por letra, con el
nombreColumna del mapeo para confirmar. FTP no pasa por aqui: sus reportes llegan tal cual.
Usado en: services/iaas/*, services/extractor/*
"""
import io
import re

import pandas as pd
from openpyxl.utils import get_column_letter
from openpyxl.utils.cell import coordinate_from_string

from compartido.extraccion_excel.columnas_excel import letra_a_numero



class HojaNoEncontrada(ValueError):
    """Ninguna hoja trae las columnas del mapeo; mensajes = lo que se le muestra al usuario, renglon por renglon."""

    def __init__(self, mensajes: list[str]):
        super().__init__("\n".join(mensajes))
        self.mensajes = mensajes


##--------------------------------------

def validar_columnas_esperadas(nombres_reales: list, esperadas: dict[str, str]) -> list[str]:
    """
    Compara los encabezados reales del Excel contra {letra: nombre esperado} (sin distinguir
    mayusculas); regresa un mensaje por columna que no cuadra.
    """
    encabezados = [str(nombre).strip().upper() for nombre in nombres_reales]

    def donde_quedo(esperado: str) -> str:
        # No se usa la columna encontrada: solo se le dice al usuario donde quedo para que revise el archivo.
        posiciones = [get_column_letter(i + 1) for i, nombre in enumerate(encabezados) if nombre == esperado.strip().upper()]
        return f" '{esperado}' está en la columna {', '.join(posiciones)}: parece que se recorrieron las columnas." if posiciones else ""

    errores = []

    for letra, esperado in esperadas.items():
        idx = letra_a_numero(letra)

        if idx >= len(nombres_reales):
            errores.append(f"Falta la columna '{letra}' (se esperaba '{esperado}').{donde_quedo(esperado)}")
            continue

        real = str(nombres_reales[idx]).strip()

        if real.upper() != esperado.strip().upper():
            errores.append(f"Columna '{letra}': dice '{real}' (se esperaba '{esperado}').{donde_quedo(esperado)}")

    return errores


##--------------------------------------

class LectorExcel:
    """
    Lee cada hoja del Excel subido UNA sola vez aunque varios indicadores la pidan
    (EH 03, DM 04 y MT 03 salen del mismo SUI-13 del mes).
    """

    def __init__(self, contenido_bytes: bytes):
        self._libro = pd.ExcelFile(io.BytesIO(contenido_bytes))
        self._hojas: dict[tuple[str, int], pd.DataFrame] = {}
        self._encabezados: dict[tuple[str, int], list] = {}


    ##--------------------------------------

    def _hoja(self, nombre: str, encabezado: int) -> pd.DataFrame:
        clave = (nombre, encabezado)
        if clave not in self._hojas:
            self._hojas[clave] = pd.read_excel(self._libro, sheet_name=nombre, header=encabezado - 1)
        return self._hojas[clave]


    ##--------------------------------------

    def _encabezado(self, nombre: str, encabezado: int) -> list:
        """Solo la fila del encabezado (no toda la hoja), para revisar rapido cada hoja."""
        clave = (nombre, encabezado)

        if clave not in self._encabezados:
            filas = pd.read_excel(self._libro, sheet_name=nombre, header=None, nrows=encabezado)
            self._encabezados[clave] = list(filas.iloc[encabezado - 1]) if len(filas) >= encabezado else []

        return self._encabezados[clave]


    ##--------------------------------------

    def _celda_de_portada(self, cumple, renglones: int = 30) -> str | None:
        """La primera celda de texto de los primeros renglones de cada hoja que cumple la condicion."""
        for nombre in self._libro.sheet_names:
            portada = pd.read_excel(self._libro, sheet_name=nombre, header=None, nrows=renglones)

            for valor in portada.to_numpy().ravel():
                if isinstance(valor, str) and cumple(valor.strip()):
                    return valor.strip()

        return None


    ##--------------------------------------

    def renglon_con_texto(self, texto: str) -> str | None:
        """La primera celda de la portada que empieza con 'texto'."""
        return self._celda_de_portada(lambda valor: valor.lower().startswith(texto.lower()))


    ##--------------------------------------

    def celda_con_patron(self, patron: str) -> str | None:
        """La primera celda de la portada que cumple completa la expresion regular 'patron'."""
        return self._celda_de_portada(lambda valor: re.fullmatch(patron, valor) is not None)


    ##--------------------------------------

    def celda_en_cada_hoja(self, celda: str) -> list[tuple[str, str]]:
        """[(hoja, texto)] de una celda fija ("A3") en cada hoja; texto vacio si la celda no trae nada."""
        letra, fila = coordinate_from_string(celda)
        columna = letra_a_numero(letra)
        valores = []

        for nombre in self._libro.sheet_names:
            filas = pd.read_excel(self._libro, sheet_name=nombre, header=None, nrows=fila)
            existe = len(filas) >= fila and filas.shape[1] > columna and pd.notna(filas.iloc[fila - 1, columna])
            valores.append((nombre, str(filas.iloc[fila - 1, columna]).strip() if existe else ""))

        return valores


    ##--------------------------------------

    def hoja_con_columnas(self, esperadas: dict[str, str], encabezado: int = 1, nombres: list[str] | None = None) -> pd.DataFrame:
        """
        La primera hoja que trae, en cada letra de 'esperadas' ({letra: encabezado}), ese
        encabezado, y ademas las columnas de 'nombres' en cualquier posicion (las que el codigo
        usa por nombre, ej. la de unidad). Si ninguna cuadra, el error explica la que mas se parecio.
        """

        if not esperadas and not nombres:
            raise HojaNoEncontrada(["El mapeo no dice qué columnas trae el archivo: no se puede saber qué hoja leer."])

        revisadas = []

        for nombre in self._libro.sheet_names:
            reales = self._encabezado(nombre, encabezado)
            reales_upper = {str(r).strip().upper() for r in reales}
            errores = validar_columnas_esperadas(reales, esperadas)
            errores += [f"No trae la columna '{n}'." for n in (nombres or []) if n.strip().upper() not in reales_upper]

            if not errores:
                return self._hoja(nombre, encabezado)

            revisadas.append((nombre, errores))

        hoja, errores = min(revisadas, key=lambda r: len(r[1]))
        raise HojaNoEncontrada([
            "Ninguna hoja del archivo trae las columnas que pide el indicador; revisa que sea el archivo correcto. "
            f"La que más se parece es '{hoja}':",
            *errores,
        ])


##--------------------------------------

def numeros_escritos_como_texto(df: pd.DataFrame, detalle: dict) -> pd.DataFrame:
    """
    Los filtros RANGO solo comparan celdas numericas: si al convertir el archivo un numero
    quedo como texto ("36"), la fila no contaba y el indicador daba 0 sin avisar. Se
    convierten a numero las columnas que usa un RANGO, sobre una copia porque la hoja se
    comparte con otros indicadores que pueden leer esa columna como texto.
    """

    letras = [l for l, c in detalle.get("filtroColumna", {}).items() if isinstance(c, dict) and c.get("tipo") == "RANGO"]
    letras += [l for alt in detalle.get("filtroAlternativas", []) for l, c in alt.items() if isinstance(c, dict) and c.get("tipo") == "RANGO"]
    letras += [l for g in detalle.get("filtroGrupoColumnas", []) if g.get("tipo") == "RANGO" for l in g["columnas"]]

    copia = None

    for letra in dict.fromkeys(letras):
        idx = letra_a_numero(letra)

        if idx >= df.shape[1]:
            continue   # la falta de columna ya la reporta el motor

        columna = df.iloc[:, idx]

        if not columna.map(lambda v: isinstance(v, str)).any():
            continue

        numeros = pd.to_numeric(columna, errors="coerce")

        if numeros.notna().sum() == 0:
            raise ValueError(f"La columna {letra} ('{df.columns[idx]}') no trae números: revisa cómo se convirtió el archivo a Excel.")

        copia = df.copy() if copia is None else copia
        copia[copia.columns[idx]] = numeros

    return df if copia is None else copia
