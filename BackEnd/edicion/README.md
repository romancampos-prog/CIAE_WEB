# Módulo edicion (editor del mapeo de indicadores)

Cambia `indicadores/mapeo/<carpeta>/<FAMILIA>.json` desde la web. **Solo admin** (`EDITAN_MAPEO` en
`auth/services/roles_Services.py`) y todo lo que cambia el mapeo, además de la entrada al editor, pide
otra vez la contraseña. En el front solo el admin ve la tarjeta "Editar indicadores" en el hub de
Indicadores Médicos, que lleva a `/CIAE/Admin/EditorIndicadores`.

Mismo esqueleto que los otros módulos: `Controller → services → datos`, un archivo por responsabilidad.

| Ruta | Para qué | Servicio |
|---|---|---|
| `POST /edicion/indicadores/acceso` | Confirmar la contraseña para entrar | `services/acceso/acceso_edicion_Services.confirmar_acceso` |
| `GET /edicion/indicadores` | Lista para el inicio paso a paso (fuente y resumen en palabras de num/den, fecha del último cambio, familias con ícono) | `services/indicadores/lista_indicadores_edicion_Services.lista_para_editar` |
| `GET /edicion/indicadores/uno?clave=` | El bloque tal cual está en el mapeo | `services/indicadores/indicador_para_editar_Services` |
| `PUT /edicion/indicadores/uno?clave=` | Guardar cambios | `services/indicadores/guardar_indicador_Services.guardar_indicador` |
| `POST /edicion/indicadores` | Crear un indicador nuevo | `services/indicadores/guardar_indicador_Services.crear_indicador` |
| `GET /edicion/indicadores/historial?clave=` | Versiones guardadas | `services/indicadores/historial_indicador_Services` |
| `POST /edicion/indicadores/restaurar?clave=` | Deshacer un cambio (vuelve a como estaba antes) | `services/indicadores/historial_indicador_Services.restaurar_version` |
| `POST /edicion/indicadores/probar?clave=` | Probar con un mes: corre lo editado (sin guardar) con los pasos de Generar de FTP y lo pone junto a lo generado. Solo FTP; no pide contraseña porque no cambia nada | `services/indicadores/probar_indicador_Services.probar_indicador` |
| `GET /edicion/catalogos/opciones` | Fuentes, modos (FTP y de archivo), reglas, periodicidades, grupos de edad, archivos del Extractor, catálogos de unidades | `services/catalogos/opciones_edicion_Services` |
| `GET /edicion/catalogos/reportes-ftp` | Reportes del FTP por carpeta y quién los usa | `services/catalogos/catalogo_ftp_edicion_Services` |
| `GET /edicion/catalogos/encabezados?reporte=` | Encabezados guardados (`WEB_CIAE/encabezados_reportes/`) | `services/catalogos/encabezados_reporte_Services` |
| `POST /edicion/catalogos/encabezados-ejemplo` | Encabezados de un Excel de ejemplo (no se guarda) | `services/catalogos/encabezados_ejemplo_Services` |

Al guardar (`guardar_indicador_Services`):
1. Contraseña del admin (`exigir_contrasena`).
2. Validación (`validar_indicador_Services`): forma general con `schemas/model/indicador_editable_Model.py`
   y cada lado con los modelos del motor (`MODELOS_DETALLE`); reportes del FTP contra el catálogo
   (`codigo_base`, acepta sufijos como `IN33_MF`). Los de `sin_generar` solo exigen ficha y periodicidad.
   Además: `validar_semaforo_Services` (Esperado y Bajo obligatorios, reglas legibles),
   `validar_formulas_Services` (bien escritas, solo datos de ese lado, sin pedir más columnas de las
   elegidas, sin código) y `validar_condiciones_Services` (rangos, listas y textos no vacíos; un conteo
   sin condiciones no pasa); columna, texto buscado, renglón y columnas del FTP no pueden ir vacíos.
   Las opciones avanzadas de los lados de archivo se revisan en `validar_opciones_avanzadas_Services`
   (grupos de columnas, alternativas «o», `catalogoUnidades`, `columnasPeriodo`, `mesDelReporte`,
   `ceroEsSinDato`, `columnaUnidad`/`tomarValor`).
   Un indicador nuevo pasa antes por `completar_indicador_nuevo_Services` (nombre de archivo,
   `mostrarGenerar`/`mostrarGrafica` y, en IAAS, `excel`); al guardar se conserva lo que el editor no muestra.
3. Si no cambió nada, no se escribe.
4. Copia en el historial: `BD_CIAE/EDICION_INDICADORES/historial/<CLAVE>/<fecha>.json` (antes, después, quién, resumen).
5. Se escribe el JSON de la familia con el mismo formato (sangría 4, `\r\n`), en el mismo lugar y orden.
6. `recargar_mapeo_Services` limpia lo que indicadores guarda en memoria (IAAS, listas del Extractor): no hay que reiniciar.
7. Auditoría (`EDICION_INDICADOR`, `EDICION_INDICADOR_NUEVO`, `EDICION_RESTAURAR`, `EDICION_ACCESO`).

Lo ya generado en `BD_CIAE` no se recalcula. El mapeo vive en el repo: un cambio hecho desde la web
aparece como archivo modificado en git (conviene hacer commit).

Columnas del FTP: el editor guarda junto a cada letra su nombre de encabezado en `nombresColumna`
(`{"CQ": "TOTAL / MUJERES 25 A 64 AÑOS"}`). Al generar (y al probar), `compartido/extraccion_excel/
encabezado_columnas_Services.py` revisa que la última parte del nombre (después del último " / ") siga en las
primeras filas de esa letra; si no, esa unidad no se extrae y sale la restricción `ENCABEZADO_DISTINTO`
(«K: se esperaba …»). Las secciones de arriba no se comparan: son celdas combinadas y en el .xls solo quedan
en la primera columna. Sin `nombresColumna` no se revisa nada (como antes).

Opciones avanzadas en el editor (lados de archivo): «Varias columnas a la vez» (`filtroGrupoColumnas`),
«Condiciones con o» (`filtroAlternativas`), «Unidades, periodo y meses» (Extractor: `catalogoUnidades`,
`columnasPeriodo`, `mesDelReporte` —completo en el numerador, solo `desfaseMeses` en el denominador—,
`ceroEsSinDato` en el denominador) y en IAAS el modo «Tomar un valor por unidad» (`columnaUnidad` con el
marcador `UNIDADES_IAAS` + `tomarValor`).

## Acciones (epidemiología)

Apartado aparte del editor (paso 1 → «Acciones»). A propósito **solo** deja traer una clave nueva o
guardar una columna nueva de `epidemiologia/mapeo/ftp/<extraccion>.json`, y deshacerlo.

| Ruta | Para qué | Servicio |
|---|---|---|
| `GET /edicion/acciones` | Extracciones (ej. `AccionesOC30`) | `services/acciones/acciones_para_editar_Services.lista_de_extracciones` |
| `GET /edicion/acciones/una?extraccion=` | Claves que se traen (descripción y color), columnas que se guardan, catálogo de claves UP, íconos | `services/acciones/acciones_para_editar_Services.acciones_para_editar` |
| `POST /edicion/acciones/clave` | Traer una clave nueva (al final de la lista del filtro) y su color en `colores_claves.json` | `services/acciones/agregar_a_acciones_Services.agregar_clave` |
| `POST /edicion/acciones/columna` | Guardar una columna nueva en `seleccionar` (en orden de letra), con ícono y etiqueta opcionales | `services/acciones/agregar_a_acciones_Services.agregar_columna` |
| `GET /edicion/acciones/historial?extraccion=` | Cambios hechos | `services/acciones/historial_acciones_Services` |
| `POST /edicion/acciones/deshacer` | Regresar el mapeo y los colores a como estaban antes de un cambio | `services/acciones/historial_acciones_Services.deshacer_cambio_acciones` |

- Los JSON se escriben con el mismo formato a mano que ya tenían (`datos/acciones/mapeo_acciones_Datos.py`, verificado byte a byte).
- Historial en `BD_CIAE/EDICION_INDICADORES/historial/ACCIONES_<extraccion>/` (guarda mapeo y colores completos).
- Se limpia el `lru_cache` de `colores_claves`; el mapeo de Acciones se lee en cada extracción, no hay que reiniciar.
- Aplica desde la próxima extracción. **El nombre de una columna nueva debe ser idéntico al encabezado del reporte en esa letra** (`filtro_seleccion._validar_encabezados`); si no, la extracción de esa unidad falla. Por eso el front deja leer los encabezados de un archivo de ejemplo.
- Una columna nueva **no** entra a `columnasId` del mapeo: el id de cada registro (y con él su estatus y su estudio) sigue igual.
