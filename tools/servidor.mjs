// Servidor estático sem dependências: node tools/servidor.mjs [porta]
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORTA = Number(process.argv[2] || 18950);
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.glb': 'model/gltf-binary' };

http.createServer((req, res) => {
  let caminho = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (caminho.endsWith('/')) caminho += 'index.html';
  const arquivo = path.join(RAIZ, caminho);
  if (!arquivo.startsWith(RAIZ + path.sep)) { res.writeHead(403).end(); return; }
  fs.stat(arquivo, (erro, info) => {
    if (erro) { res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }).end('não encontrado'); return; }
    if (info.isDirectory()) { res.writeHead(302, { location: caminho + '/' }).end(); return; }
    res.writeHead(200, { 'content-type': TIPOS[path.extname(arquivo)] || 'application/octet-stream', 'content-length': info.size, 'cache-control': 'no-cache' });
    fs.createReadStream(arquivo).pipe(res);
  });
}).on('error', (e) => { console.log(e.code === 'EADDRINUSE' ? `Os simuladores já estão no ar em http://localhost:${PORTA}/` : e.message); process.exit(e.code === 'EADDRINUSE' ? 0 : 1); })
  .listen(PORTA, '127.0.0.1', () => console.log(`Simuladores em http://localhost:${PORTA}/`));
