# Servidor de canciones compartidas

Un Worker de Cloudflare con una base D1. Guarda acordes, tiempos, capo, velocidad y rasgueo. De lo compartido no guarda letra ni audio; las grabaciones que alguien sube van en `grabaciones` y solo las lee su dueño. Lo leído del sonido es para todos; lo cambiado a mano, solo para el grupo de quien lo hizo.

## Probar en este PC
Crea `.dev.vars` (no se sube) con `ORIGENES="http://127.0.0.1:8766"`.

    npm ci
    npx wrangler d1 execute six-strings-songs --local --file esquema.sql
    npx wrangler dev --port 8787

## Publicar
1. `npx wrangler login`
2. `npx wrangler d1 create six-strings-songs` y copiar el `database_id` en `wrangler.toml`
3. `npx wrangler d1 execute six-strings-songs --remote --file esquema.sql`
4. `npx wrangler deploy`
5. Poner la dirección del Worker en `url`, en `../grupo.js`, y subir la app.

## Publicar la app
`node sitio.mjs` la sube a https://six-strings.altc3456.workers.dev/ (Worker `six-strings`, solo archivos). La copia de GitHub Pages sigue en marcha y avisa de la dirección nueva.

## Revisar canciones
Con `npx wrangler d1 execute six-strings-songs --remote --command "..."`:

- Ver lo nuevo: `SELECT id, t, a, tipo, fecha FROM versiones WHERE revisada = 0 AND oculta = 0 ORDER BY id DESC LIMIT 50`
- Dar por buena: `UPDATE versiones SET revisada = 1 WHERE id = N`
- Deshacer (vuelve la anterior): `UPDATE versiones SET oculta = 1 WHERE id = N`

## Cuentas

Se entra con Google (sin clave secreta: la app recibe un `id_token` y el servidor comprueba la firma). Cualquiera con una cuenta de Google puede entrar.

1. `cuentas.sql` se corre una sola vez, antes de publicar el servidor: `npx wrangler d1 execute six-strings-songs --remote --file cuentas.sql`.
2. El Client ID de Google (no es secreto) va en `GOOGLE_ID` de `wrangler.toml` y en `ID` de `cuenta.js`. Vacío: la app funciona sin cuentas.
3. Quitar el acceso a alguien: `UPDATE usuarios SET activo = 0 WHERE id = …`.

Pruebas: `node google-falso.mjs`, luego `npx wrangler dev --port 8787 --var GOOGLE_ID:prueba --var GOOGLE_CERTS:http://127.0.0.1:8799/c` y `node prueba-cuentas.mjs`; `node prueba.mjs` prueba las canciones y los grupos. En la app, en 127.0.0.1, `localStorage['seis-cuerdas-prueba'] = '{"id":"prueba","url":"http://127.0.0.1:8787","google":"http://127.0.0.1:8799/auth"}'`.

## Grupos de amigos

`grupos.sql` se corre una sola vez, después de `videos.sql` y antes de publicar el servidor. Cada quien crea su grupo o entra a uno en Settings, con un código de 6 letras y números. Se está en un grupo a la vez. Límites: 10 códigos malos por persona al día, 50 personas por grupo y 300 canciones compartidas por persona al día.

## Videos de YouTube

1. `videos.sql` se corre una sola vez, antes de publicar el servidor.
2. Buscar solo es opcional: sin clave, cada quien pega el link y queda para todos. Con clave de la YouTube Data API v3: `npx wrangler secret put YOUTUBE` (nunca va en el código).

Prueba: con `google-falso.mjs` y el servidor local con `--var YOUTUBE:x --var YOUTUBE_API:http://127.0.0.1:8799/yt`, `node prueba-videos.mjs`.
