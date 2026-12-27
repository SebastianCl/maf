CREATE TABLE IF NOT EXISTS cache_verificaciones (
    clave TEXT PRIMARY KEY,
    token TEXT,
    respuesta TEXT,
    vence INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS cache_verificaciones_vence ON cache_verificaciones (vence);
