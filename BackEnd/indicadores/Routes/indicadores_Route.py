from fastapi import APIRouter

from ..Controller import ftp_Controller
from ..Controller import poblacion_Controller
from ..Controller import iaas_Controller
from ..Controller import extractor_Controller
from ..Controller import indoqc_Controller
from ..Controller import censo_dm_Controller
from ..Controller import excel_Controller
from ..Controller import informacion_Controller
from ..Controller import reportes_Controller


routesIndicadores = APIRouter()

#EndPoints FTP (GENERACION MEDIANTE EXTRACCION DE FTP)
routesIndicadores.include_router(ftp_Controller.ftpApi, prefix="/ftp")

#EndPoints POBLACION (INFOSALUD: DENOMINADOR DE FTP Y DE LOS CORTES DEL EXTRACTOR; SIGUE BAJO /ftp PARA EL FRONT)
routesIndicadores.include_router(poblacion_Controller.poblacionApi, prefix="/ftp/poblacion")

#EndPoints IASS (GENERACION DE IAAS)
routesIndicadores.include_router(iaas_Controller.iaasApi, prefix="/iaas")

#EndPoints EXTRACTOR (GENERACION DE EH 03 / DM 04 MEDIANTE EXCEL CRUDO MENSUAL)
routesIndicadores.include_router(extractor_Controller.extractorApi, prefix="/extractor")

#EndPoints INDOQC (CAPTURA MANUAL DE LO QUE MUESTRA INDOQ CENTRAL: HOSP 08)
routesIndicadores.include_router(indoqc_Controller.indoqcApi, prefix="/indoqc")

#EndPoints CENSO DM (CENSO DE PACIENTES CON DIABETES: DENOMINADOR DE DM 05)
routesIndicadores.include_router(censo_dm_Controller.censoDmApi, prefix="/censo-dm")

#EndPoints REPORTES (BD_CIAE CONSULTAS DATOS DE LOS INDICADORES)
routesIndicadores.include_router(reportes_Controller.reportesApi, prefix="/reportes")

#EndPoints INFORMACION (JSON MAPEOS - INFORMACION DEL INDICADOR)
routesIndicadores.include_router(informacion_Controller.informacionApi, prefix="/informacion")

#EndPoints EXCEL (EXCEL GENERICO DE UNO O VARIOS INDICADORES, SALE DE LA BD_CIAE)
routesIndicadores.include_router(excel_Controller.excelApi, prefix="/excel")
