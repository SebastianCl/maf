# MAF — Mejor Asegurar Fuentes

Comparte el link o la imagen de una noticia y MAF busca fuentes (vía la Agent API de Perplexity) que la respalden o la desmientan. El veredicto lo decide MAF con su propio puntaje de confiabilidad por dominio, que parte de una semilla de verificadores y se ajusta con cada verificación.

```powershell
python -m venv .venv
.venv\Scripts\python -m pip install -r requirements.txt
copy .env.example .env   # luego pega tu token en PERPLEXITY_API_KEY
.venv\Scripts\python -m uvicorn app:app --reload
```

Abre http://127.0.0.1:8000. Tests: `.venv\Scripts\python -m pytest`.

- `fuentes.py`: semilla, consenso ponderado y aprendizaje de puntajes (SQLite `maf.db`).
- `verificador.py`: llamada a Perplexity; descarta fuentes que no vinieron de la búsqueda real.
- MVP local: sin login ni límite de uso. Cada verificación cuesta dinero; agrega un límite por IP antes de publicarlo.
