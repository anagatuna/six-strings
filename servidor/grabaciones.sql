-- Las grabaciones que cada quien sube, partidas en trozos de texto base64. Solo las lee su dueño. Se corre una sola vez, después de cuentas.sql.
CREATE TABLE grabaciones (
  usuario INTEGER NOT NULL, id TEXT NOT NULL, k INTEGER NOT NULL, -- canción y número de trozo
  n INTEGER NOT NULL, b INTEGER NOT NULL, tipo TEXT NOT NULL,     -- cuántos trozos son, bytes en total y tipo de archivo
  d TEXT NOT NULL,                                                -- va al final para no leerlo al hacer la lista
  PRIMARY KEY (usuario, id, k)
);
