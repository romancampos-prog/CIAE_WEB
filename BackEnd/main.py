import mimetypes
mimetypes.add_type("application/javascript", ".js")
mimetypes.add_type("text/css", ".css")

import asyncio
import os
import sys
from contextlib import asynccontextmanager
from pathlib import Path

# Controller/ y services/ de indicadores importan con rutas planas (from services...,
# from shared..., from schemas...) resueltas contra indicadores/, no contra el paquete
# BackEnd -- de ahi este insert.
sys.path.insert(0, str(Path(__file__).parent / "indicadores"))

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from configs.cors import AMBIENTE, ORIGINS

from auth.Controller.auth_Controller import router as auth_router

from edicion.Routes import edicion_Route
from epidemiologia.Routes import epidemiologia_Route
from indicadores.Routes import indicadores_Route
from middleware.errores_endpoints_Middleware import ErroresEndpointsMiddleware
from compartido.respaldo_bd_ciae_Services import respaldo_diario

DIST = os.path.join(os.path.dirname(__file__), '..', 'FrontEnd', 'dist')


@asynccontextmanager
async def ciclo_de_vida(app: FastAPI):
    # Respaldo diario de BD_CIAE en Documentos (ver compartido/respaldo_bd_ciae_Services.py)
    tarea_respaldo = asyncio.create_task(respaldo_diario())
    yield
    tarea_respaldo.cancel()


app = FastAPI(title="CIAE Backend", version="2.0.0", lifespan=ciclo_de_vida)

app.add_middleware(ErroresEndpointsMiddleware) ##middleware para todos los endpoitns por si algo truena

# Las respuestas de indicadores/epidemiologia son JSON grandes y se comprimen muy bien (~8x).
app.add_middleware(GZipMiddleware, minimum_size=1000)

app.add_middleware(
    CORSMiddleware,
    allow_origins=ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.middleware("http") #middleware para eivtar estas tres cosas  X-Content-Type-Options: nosniff, X-Frame-Options: DENY, Strict-Transport-Security
async def agregar_cabeceras_seguridad(request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    if AMBIENTE == "produccion":
        response.headers["Strict-Transport-Security"] = "max-age=63072000; includeSubDomains"
    return response

#cmabios de delcaraciones de Rutas
app.include_router(indicadores_Route.routesIndicadores , prefix="/Indicadores")

app.include_router(auth_router, prefix="/auth")

app.include_router(epidemiologia_Route.routesEpidemiologia, prefix="/epidemiologia")

# Editor del mapeo de indicadores (solo admin, con contraseña otra vez)
app.include_router(edicion_Route.routesEdicion, prefix="/edicion")

app.mount("/assets", StaticFiles(directory=os.path.join(DIST, "assets")), name="assets")



@app.get("/{full_path:path}")
async def serve_spa(full_path: str):
    file_path = os.path.realpath(os.path.join(DIST, full_path))
    dist_real = os.path.realpath(DIST)
    if file_path.startswith(dist_real) and os.path.isfile(file_path):
        return FileResponse(file_path)
    return FileResponse(os.path.join(DIST, "index.html"))




if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8005,
                ssl_keyfile=os.path.join(os.path.dirname(__file__), '..', 'FrontEnd', 'certs', 'key.pem'),
                ssl_certfile=os.path.join(os.path.dirname(__file__), '..', 'FrontEnd', 'certs', 'cert.pem'))