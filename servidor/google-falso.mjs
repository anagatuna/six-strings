/* Solo para pruebas: firma como lo haría Google. node google-falso.mjs (puerto 8799) */
import { createServer } from 'node:http'; import { createSign, generateKeyPairSync } from 'node:crypto';
const b = x => Buffer.from(typeof x === 'string' ? x : JSON.stringify(x)).toString('base64url'), a = generateKeyPairSync('rsa', { modulusLength: 2048 }), mala = generateKeyPairSync('rsa', { modulusLength: 2048 });
createServer((q, r) => {
  const u = new URL(q.url, 'http://x'), p = Object.fromEntries(u.searchParams); r.setHeader('Access-Control-Allow-Origin', '*');
  if (u.pathname === '/c') return r.end(JSON.stringify({ keys: [{ ...a.publicKey.export({ format: 'jwk' }), kid: 'k1', alg: 'RS256' }] }));
  const ya = Math.floor(Date.now() / 1000), t = b({ alg: p.alg || 'RS256', kid: 'k1' }) + '.' + b({ iss: p.iss || 'https://accounts.google.com', aud: p.aud || p.client_id || 'prueba', sub: p.sub || '1', email: (p.sub || '1') + '@example.com', email_verified: true, name: p.name || 'Ana Prueba', nonce: p.nonce, iat: ya, exp: ya + +(p.exp || 3600) });
  const tok = t + '.' + createSign('RSA-SHA256').update(t).sign((p.mala ? mala : a).privateKey).toString('base64url');
  if (u.pathname === '/auth') { r.writeHead(302, { Location: p.redirect_uri + '#' + new URLSearchParams({ state: p.state, id_token: tok }) }); return r.end(); }
  r.end(tok);
}).listen(8799, '127.0.0.1');
