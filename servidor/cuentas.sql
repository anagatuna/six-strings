-- Cuentas (Google), sesiones y la copia de los datos de cada persona. Se corre una sola vez, después de esquema.sql.
CREATE TABLE usuarios (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  google TEXT NOT NULL UNIQUE,      -- identificador que da Google
  correo TEXT NOT NULL, nombre TEXT NOT NULL,
  activo INTEGER NOT NULL DEFAULT 1, -- 0: sin acceso
  rev INTEGER NOT NULL DEFAULT 0,    -- sube con cada canción guardada
  drev INTEGER NOT NULL DEFAULT 0, datos TEXT, -- progreso y ajustes
  creado INTEGER NOT NULL DEFAULT (unixepoch())
);
CREATE TABLE sesiones (huella TEXT PRIMARY KEY, usuario INTEGER NOT NULL, vista INTEGER NOT NULL DEFAULT (unixepoch()));
CREATE INDEX sesiones_de ON sesiones (usuario);
CREATE TABLE guardadas (
  usuario INTEGER NOT NULL, id TEXT NOT NULL,
  m INTEGER NOT NULL,                -- cuándo se cambió en el aparato (ms)
  j TEXT,                            -- la canción; null: borrada
  rev INTEGER NOT NULL, PRIMARY KEY (usuario, id)
) WITHOUT ROWID;
CREATE INDEX guardadas_rev ON guardadas (usuario, rev);
ALTER TABLE versiones ADD COLUMN usuario INTEGER; -- quién la compartió
