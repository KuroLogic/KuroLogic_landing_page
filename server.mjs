// Servidor unificado: front (dist/) + API POST /api/briefings. Sem dependências.
import http from 'node:http';
import { readFile, appendFile, mkdir } from 'node:fs/promises';
import { extname, join, normalize, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PROJECT_TYPES } from './src/services/api.js';

const ROOT = dirname(fileURLToPath(import.meta.url));
const DIST = join(ROOT, 'dist');
const DATA = join(ROOT, 'data', 'briefings.jsonl');
const PORT = Number(process.env.PORT || 4173);
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css',
  '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
  '.ico': 'image/x-icon', '.woff2': 'font/woff2',
};

const json = (res, status, body) => {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(body));
};

export function validar(p) {
  const s = (v) => (typeof v === 'string' ? v.trim() : '');
  const d = { nome: s(p?.nome), email: s(p?.email), servico: s(p?.servico), mensagem: s(p?.mensagem) };
  if (d.nome.length < 2) return { error: 'Informe seu nome.' };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)) return { error: 'E-mail inválido.' };
  if (!Object.values(PROJECT_TYPES).includes(d.servico)) return { error: 'Selecione o tipo de projeto.' };
  if (d.mensagem.length < 12) return { error: 'Descreva o projeto (mín. 12 caracteres).' };
  return { data: d };
}

export const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  if (url.pathname === '/api/briefings') {
    if (req.method !== 'POST') return json(res, 405, { error: 'Método não permitido.' });
    let raw = '';
    for await (const c of req) {
      raw += c;
      if (raw.length > 20000) return json(res, 413, { error: 'Payload muito grande.' });
    }
    let body;
    try { body = JSON.parse(raw); } catch { return json(res, 400, { error: 'JSON inválido.' }); }
    const v = validar(body);
    if (v.error) return json(res, 422, { error: v.error });
    await mkdir(dirname(DATA), { recursive: true });
    await appendFile(DATA, JSON.stringify({ ...v.data, criadoEm: new Date().toISOString() }) + '\n');
    return json(res, 201, { message: `Solicitação recebida para "${v.data.servico}". Entraremos em contato pelo e-mail informado.` });
  }
  if (url.pathname.startsWith('/api/')) return json(res, 404, { error: 'Rota não encontrada.' });

  let p = normalize(decodeURIComponent(url.pathname)).replace(/^(\.\.[/\\])+/, '');
  if (p.endsWith('/')) p += 'index.html';
  try {
    const buf = await readFile(join(DIST, p));
    res.writeHead(200, { 'Content-Type': MIME[extname(p)] || 'application/octet-stream' });
    res.end(buf);
  } catch {
    try {
      const buf = await readFile(join(DIST, 'index.html'));
      res.writeHead(200, { 'Content-Type': MIME['.html'] });
      res.end(buf);
    } catch { json(res, 500, { error: 'Execute "npm run build" primeiro.' }); }
  }
});

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  server.listen(PORT, '127.0.0.1', () => console.log(`kurologic_ em http://127.0.0.1:${PORT}/`));
}
