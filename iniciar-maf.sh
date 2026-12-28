#!/usr/bin/env bash
set -euo pipefail
cd -- "$(dirname -- "${BASH_SOURCE[0]}")"

puerto=${MAF_PUERTO:-8000}
direccion="http://127.0.0.1:$puerto/"
python=.venv/Scripts/python.exe

disponible() {
    curl --noproxy '*' -fs --max-time 2 "$direccion" | grep -q '<title>Verificar · MAF</title>'
}

abrir() {
    echo "MAF está disponible en $direccion"
    if [[ ${MAF_SIN_NAVEGADOR:-0} != 1 ]]; then
        start "$direccion" || echo "Abre la dirección anterior en tu navegador."
    fi
}

if disponible; then
    echo "MAF ya estaba en ejecución."
    abrir
    exit 0
fi

if [[ ! -f $python ]]; then
    echo "Preparando Python 3.12…"
    py -3.12 -m venv .venv || { echo "Instala Python 3.12 con el lanzador py."; exit 1; }
fi
if [[ ! -f .venv/maf-requisitos || backend/requirements.txt -nt .venv/maf-requisitos ]]; then
    "$python" -m pip install --disable-pip-version-check -r backend/requirements.txt
    touch .venv/maf-requisitos
fi

if [[ ! -f backend/.env && ! -f .env && -z ${PERPLEXITY_API_KEY:-} ]]; then
    cp -n backend/.env.example backend/.env
    echo "Guarda tu clave en PERPLEXITY_API_KEY dentro de backend/.env antes de verificar noticias."
    notepad.exe backend/.env
fi

indice=aplicacion/dist/index.html
if [[ ! -f $indice || ! -d aplicacion/dist/assets || -n $(find aplicacion/src aplicacion/public aplicacion/{index.html,package*.json,vite.config.ts,tsconfig.json} -newer "$indice" -print -quit) ]]; then
    echo "Preparando la interfaz…"
    if ! command -v npm >/dev/null || ! node -v >/dev/null 2>&1; then
        # NVM para Windows puede tener Node instalado sin una versión activa.
        export PATH="$(cygpath -u "$LOCALAPPDATA")/Author Software/nvm/installs/v22.13.0:$PATH"
    fi
    npm -v >/dev/null || { echo "Instala o activa Node.js 22.13 con npm."; exit 1; }
    if [[ ! -f aplicacion/node_modules/.package-lock.json || aplicacion/package-lock.json -nt aplicacion/node_modules/.package-lock.json ]]; then
        npm --prefix aplicacion ci
    fi
    npm --prefix aplicacion run build
fi

echo "Iniciando MAF en $direccion. Deja esta ventana abierta. Para detener MAF pulsa Ctrl+C."
(
    for intento in {1..30}; do
        if disponible; then abrir; exit 0; fi
        sleep 1
    done
) &
espera=$!
trap 'kill "$espera" 2>/dev/null || true' EXIT
"$python" -m uvicorn --app-dir backend maf.app:app --host 127.0.0.1 --port "$puerto"
