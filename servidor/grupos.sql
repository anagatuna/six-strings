-- Grupos de amigos: comparten entre ellos sus acordes y rasgueos personalizados. Se corre una sola vez, después de videos.sql y antes de publicar el servidor.
CREATE TABLE grupos (id INTEGER PRIMARY KEY AUTOINCREMENT, codigo TEXT NOT NULL UNIQUE, creado INTEGER NOT NULL DEFAULT (unixepoch()));
ALTER TABLE usuarios ADD COLUMN grupo INTEGER;                      -- el grupo en el que está, o null
ALTER TABLE usuarios ADD COLUMN fallos INTEGER NOT NULL DEFAULT 0;  -- códigos mal escritos en el día fallos_dia
ALTER TABLE usuarios ADD COLUMN fallos_dia INTEGER NOT NULL DEFAULT 0;
ALTER TABLE versiones ADD COLUMN grupo INTEGER;                     -- null: para todos; si no, solo la ve ese grupo
CREATE INDEX usuarios_grupo ON usuarios (grupo);
CREATE INDEX versiones_usuario ON versiones (usuario, fecha);
