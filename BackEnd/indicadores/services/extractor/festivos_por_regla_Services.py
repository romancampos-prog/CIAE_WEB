"""
Festivos de un año calculados por regla (Ley Federal del Trabajo + Jueves y Viernes Santo + 15 de septiembre
como los usa el IMSS). Sirve para no depender de que alguien capture el año nuevo en festivos.json.
Usado en: services/extractor/dias_habiles_periodo_Services.py
"""
from datetime import date, timedelta


def _domingo_de_pascua(anio: int) -> date:
    """Algoritmo de Gauss/Meeus para el calendario gregoriano."""
    a, b, c = anio % 19, anio // 100, anio % 100
    d, e = b // 4, b % 4
    f = (b + 8) // 25
    g = (b - f + 1) // 3
    h = (19 * a + b - d - g + 15) % 30
    i, k = c // 4, c % 4
    l = (32 + 2 * e + 2 * i - h - k) % 7
    m = (a + 11 * h + 22 * l) // 451
    mes = (h + l - 7 * m + 114) // 31
    dia = (h + l - 7 * m + 114) % 31 + 1
    return date(anio, mes, dia)


##--------------------------------------

def _lunes_numero(anio: int, mes: int, numero: int) -> date:
    """El 'numero'-esimo lunes del mes (1 = primer lunes)."""
    primero = date(anio, mes, 1)
    primer_lunes = primero + timedelta(days=(7 - primero.weekday()) % 7)
    return primer_lunes + timedelta(weeks=numero - 1)


##--------------------------------------

def festivos_del_anio(anio: int) -> list[str]:
    """['AAAA-MM-DD', ...] ordenados: dias no habiles ademas de sabado y domingo."""
    pascua = _domingo_de_pascua(anio)
    dias = [
        date(anio, 1, 1),
        _lunes_numero(anio, 2, 1),   # Constitucion: primer lunes de febrero
        _lunes_numero(anio, 3, 3),   # Benito Juarez: tercer lunes de marzo
        pascua - timedelta(days=3),  # Jueves Santo
        pascua - timedelta(days=2),  # Viernes Santo
        date(anio, 5, 1),
        date(anio, 9, 15),
        date(anio, 9, 16),
        _lunes_numero(anio, 11, 3),  # Revolucion: tercer lunes de noviembre
        date(anio, 12, 25),
    ]

    if anio >= 2024 and (anio - 2024) % 6 == 0:  # cambio de Poder Ejecutivo
        dias.append(date(anio, 10, 1))

    return sorted(d.isoformat() for d in dias)
