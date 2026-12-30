# Servidor de canciones compartidas

Un Worker de Cloudflare con una base D1. Guarda acordes, tiempos, capo, velocidad y rasgueo. No guarda letra, audio ni nombres de personas.

## Probar en este PC
Crea `.dev.vars` (no se sube) con `GRUPO="prueba-local"` y `ORIGENES="http://127.0.0.1:8766"`.

    npm ci
    npx wrangler d1 execute six-strings-songs --local --file esquema.sql
    npx wrangler dev --port 8787
    node prueba.mjs

## Publicar
1. `npx wrangler login`
2. `npx wrangler d1 create six-strings-songs` y copiar el `database_id` en `wrangler.toml`
3. `npx wrangler d1 execute six-strings-songs --remote --file esquema.sql`
4. `npx wrangler deploy`
5. `npx wrangler secret put GRUPO` (el código que se da a los amigos: largo y al azar)
6. Poner la dirección del Worker en `url`, en `../grupo.js`, y subir la app.

## Publicar la app
`node sitio.mjs` la sube a https://six-strings.altc3456.workers.dev/ (Worker `six-strings`, solo archivos). La copia de GitHub Pages sigue en marcha y avisa de la dirección nueva.

## Revisar canciones
Con `npx wrangler d1 execute six-strings-songs --remote --command "..."`:

- Ver lo nuevo: `SELECT id, t, a, tipo, fecha FROM versiones WHERE revisada = 0 AND oculta = 0 ORDER BY id DESC LIMIT 50`
- Dar por buena: `UPDATE versiones SET revisada = 1 WHERE id = N`
- Deshacer (vuelve la anterior): `UPDATE versiones SET oculta = 1 WHERE id = N`
