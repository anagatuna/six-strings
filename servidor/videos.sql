-- Qué video de YouTube va con cada canción. Se corre una sola vez, después de cuentas.sql.
CREATE TABLE videos (
  id INTEGER PRIMARY KEY AUTOINCREMENT, clave TEXT NOT NULL, dur REAL NOT NULL,
  lista TEXT NOT NULL,                 -- [{ id, t, canal, dur }], el mejor primero
  elegido INTEGER NOT NULL DEFAULT 0,  -- 1: lo escogió alguien; 0: búsqueda, se repite a los 30 días
  usuario INTEGER, fecha INTEGER NOT NULL DEFAULT (unixepoch())
);
CREATE INDEX videos_de ON videos (clave, elegido);
