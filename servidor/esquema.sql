-- Cada fila es una versión de una canción: lo que oyó un aparato o lo que alguien corrigió a mano. Sin letra, audio ni nombres de personas.
CREATE TABLE IF NOT EXISTS versiones (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  clave TEXT NOT NULL,            -- título|artista normalizados
  t TEXT NOT NULL, a TEXT NOT NULL, dur REAL NOT NULL,
  tipo TEXT NOT NULL,             -- 'directo' (leída del sonido en la PC), 'mano' (corregida) u 'oido' (micrófono, ya no se acepta)
  segs TEXT,                      -- [[segundo, acorde], ...] con los acordes como suenan; null si solo es rasgueo
  capo INTEGER NOT NULL DEFAULT 0,
  bpm INTEGER, patron TEXT,
  aparato TEXT NOT NULL,          -- número al azar, para no contar dos veces la misma lectura
  fecha TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  revisada INTEGER NOT NULL DEFAULT 0,
  oculta INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS por_cancion ON versiones (clave, id);
