CREATE TABLE IF NOT EXISTS fuentes (
    dominio TEXT PRIMARY KEY,
    prior REAL NOT NULL,
    puntaje REAL NOT NULL,
    apariciones INTEGER NOT NULL DEFAULT 0,
    aciertos INTEGER NOT NULL DEFAULT 0
);

INSERT OR IGNORE INTO fuentes (dominio, prior, puntaje) VALUES
    ('chequeado.com', 0.9, 0.9),
    ('colombiacheck.com', 0.9, 0.9),
    ('fastcheck.cl', 0.9, 0.9),
    ('factual.afp.com', 0.9, 0.9),
    ('maldita.es', 0.9, 0.9),
    ('ecuadorchequea.com', 0.85, 0.85),
    ('lasillavacia.com', 0.85, 0.85),
    ('animalpolitico.com', 0.85, 0.85),
    ('ojo-publico.com', 0.85, 0.85),
    ('aosfatos.org', 0.85, 0.85),
    ('newtral.es', 0.85, 0.85),
    ('reuters.com', 0.85, 0.85),
    ('apnews.com', 0.85, 0.85),
    ('bbc.com', 0.8, 0.8),
    ('gob.cl', 0.8, 0.8),
    ('senado.cl', 0.8, 0.8),
    ('camara.cl', 0.8, 0.8),
    ('bcn.cl', 0.8, 0.8),
    ('gob.mx', 0.8, 0.8),
    ('gob.ar', 0.8, 0.8),
    ('gov.co', 0.8, 0.8),
    ('gob.pe', 0.8, 0.8),
    ('who.int', 0.8, 0.8),
    ('paho.org', 0.8, 0.8);
