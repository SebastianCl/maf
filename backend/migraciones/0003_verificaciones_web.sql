CREATE TABLE IF NOT EXISTS verificaciones_web (
    clave TEXT PRIMARY KEY,
    respuesta TEXT NOT NULL,
    aporto INTEGER NOT NULL CHECK (aporto IN (0, 1))
);
