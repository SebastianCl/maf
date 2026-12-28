"""Interfaz compilada y respaldo HTML, solo para FastAPI local."""
from pathlib import Path

from fastapi.responses import FileResponse, HTMLResponse
from fastapi.staticfiles import StaticFiles

RAIZ = Path(__file__).resolve().parents[2]
CLASICA = RAIZ / "frontend" / "servido" / "index.html"


def registrar_interfaz(app, carpeta=RAIZ / "aplicacion" / "dist"):
    # La carpeta puede no existir en instalaciones que solo usan la API.
    recursos = carpeta / "assets"
    compilada = recursos.is_dir() and (carpeta / "index.html").is_file()

    @app.get("/clasica/", include_in_schema=False)
    def clasica():
        return FileResponse(CLASICA)

    @app.get("/", include_in_schema=False)
    def inicio():
        if compilada:
            return FileResponse(carpeta / "index.html", headers={"Cache-Control": "no-cache"})
        # Permite trabajar solo con Python en un clon sin compilar.
        return HTMLResponse(
            '<!doctype html><html lang="es"><meta charset="utf-8">'
            '<meta name="viewport" content="width=device-width,initial-scale=1">'
            '<title>Preparar MAF</title><main><h1>Preparar MAF</h1>'
            '<p>En la carpeta <code>aplicacion</code>, ejecuta <code>npm ci</code> y '
            '<code>npm run build</code>. Luego reinicia el servidor de MAF.</p>'
            '<a href="/clasica/">Abrir la interfaz clásica</a></main></html>'
        )

    if not compilada:
        return

    @app.get("/marca.svg", include_in_schema=False)
    def marca():
        return FileResponse(carpeta / "marca.svg")

    app.mount("/assets", StaticFiles(directory=recursos), name="assets")
