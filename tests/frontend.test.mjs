import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { detectWebGLSupport, resolveRenderMode } from '../src/utils/webgl.js';
import { validateContactForm, CASE_DETAILS } from '../src/components/interactions.js';
import {
  getApiBaseUrl,
  buildBriefingMailto,
  submitBriefing,
  fetchCases,
} from '../src/services/api.js';
import { validar as validarBriefingServer } from '../server.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

function hexToRelativeLuminance(hex) {
  const clean = hex.replace('#', '');
  const [r, g, b] = [0, 2, 4]
    .map((i) => parseInt(clean.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(hexA, hexB) {
  const l1 = hexToRelativeLuminance(hexA);
  const l2 = hexToRelativeLuminance(hexB);
  const bright = Math.max(l1, l2);
  const dark = Math.min(l1, l2);
  return (bright + 0.05) / (dark + 0.05);
}

test('resolveRenderMode ativa fallback 2D quando WebGL falha ou reduced-motion está ativo', () => {
  const noWebgl = resolveRenderMode({ webglSupported: false, reducedMotion: false, userEnabled: true });
  assert.equal(noWebgl.active, false);
  assert.match(noWebgl.badge, /SEM WEBGL/);

  const reduced = resolveRenderMode({ webglSupported: true, reducedMotion: true, userEnabled: true });
  assert.equal(reduced.active, false);
  assert.match(reduced.badge, /REDUCED MOTION/);

  const paused = resolveRenderMode({ webglSupported: true, reducedMotion: false, userEnabled: false });
  assert.equal(paused.active, false);
  assert.match(paused.badge, /PAUSADO/);

  const active = resolveRenderMode({ webglSupported: true, reducedMotion: false, userEnabled: true });
  assert.equal(active.active, true);
  assert.match(active.badge, /WEBGL 3D/);
});

test('detectWebGLSupport não lança exceção fora do browser', () => {
  const result = detectWebGLSupport();
  assert.equal(result.supported, false);
  assert.equal(result.reason, 'no-dom');
});

test('validateContactForm valida campos obrigatórios corretamente', () => {
  const invalid = validateContactForm({ nome: 'A', email: 'invalido', mensagem: 'curta' });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.nome);
  assert.ok(invalid.errors.email);
  assert.ok(invalid.errors.mensagem);

  const valid = validateContactForm({
    nome: 'Marina Costa',
    email: 'marina@empresa.com',
    mensagem: 'Precisamos de um site comercial 3D futurista para o lançamento.',
  });
  assert.equal(valid.valid, true);
  assert.deepEqual(valid.errors, {});
});

test('CASE_DETAILS contém apenas o DevQuarters', () => {
  assert.deepEqual(Object.keys(CASE_DETAILS), ['devquarters']);
  for (const item of Object.values(CASE_DETAILS)) {
    assert.ok(item.title.length > 5);
    assert.ok(item.specs.length >= 4);
  }
});

test('api client trata sucesso, 404 (back-end ausente), erro HTTP e falha de rede sem mock silencioso', async () => {
  assert.equal(getApiBaseUrl({ VITE_API_BASE_URL: 'https://api.kurologic.dev///' }), 'https://api.kurologic.dev');
  assert.equal(getApiBaseUrl({}), '');

  const samplePayload = {
    nome: 'Marina Costa',
    email: 'marina@empresa.com',
    servico: 'Site Comercial 3D',
    mensagem: 'Projeto institucional 3D com WebGL.',
  };

  const mailto = buildBriefingMailto(samplePayload);
  assert.match(mailto, /^mailto:contato@kurologic\.studio\?subject=/);
  assert.match(mailto, /Site%20Comercial%203D/);

  const okRes = await submitBriefing(samplePayload, {
    baseUrl: 'http://127.0.0.1:3001',
    fetchImpl: async (url, init) => {
      assert.equal(url, 'http://127.0.0.1:3001/api/briefings');
      assert.equal(init.method, 'POST');
      return {
        ok: true,
        status: 201,
        headers: new Headers({ 'content-type': 'application/json' }),
        json: async () => ({ id: 'br_123', message: 'Briefing registrado no CRM.' }),
      };
    },
  });
  assert.equal(okRes.ok, true);
  assert.equal(okRes.code, 'ok');
  assert.equal(okRes.message, 'Briefing registrado no CRM.');

  const notFoundRes = await submitBriefing(samplePayload, {
    baseUrl: '',
    fetchImpl: async () => ({
      ok: false,
      status: 404,
      headers: new Headers({ 'content-type': 'text/plain' }),
    }),
  });
  assert.equal(notFoundRes.ok, false);
  assert.equal(notFoundRes.code, 'backend_unavailable');

  const httpErrRes = await submitBriefing(samplePayload, {
    baseUrl: 'http://127.0.0.1:3001',
    fetchImpl: async () => ({
      ok: false,
      status: 422,
      headers: new Headers({ 'content-type': 'application/json' }),
      json: async () => ({ error: 'E-mail corporativo obrigatório.' }),
    }),
  });
  assert.equal(httpErrRes.ok, false);
  assert.equal(httpErrRes.code, 'http_error');
  assert.equal(httpErrRes.message, 'E-mail corporativo obrigatório.');

  const netErrRes = await submitBriefing(samplePayload, {
    baseUrl: 'http://127.0.0.1:3001',
    fetchImpl: async () => {
      throw new TypeError('fetch failed');
    },
  });
  assert.equal(netErrRes.ok, false);
  assert.equal(netErrRes.code, 'network_error');

  const noCases = await fetchCases({ baseUrl: '' });
  assert.equal(noCases, null);
});

test('index.html cumpre estrutura comercial, stylesheet direto, acessibilidade e fallback 2D', () => {
  const html = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf8');
  assert.match(html, /lang="pt-BR"/);
  assert.match(html, /class="skip-link"/);
  assert.match(html, /<link rel="stylesheet" href="\.\/src\/styles\/main\.css" \/>/);
  assert.match(html, /<script type="module" src="\.\/src\/main\.js"><\/script>/);
  assert.match(html, /kurologic<span class="brand-cursor"/);
  assert.match(html, /class="kuro-wolf-logo"/);
  assert.match(html, /family=Poppins:wght@600;700;800/);
  assert.doesNotMatch(html, /foco nítidos em ciano/i);
  assert.doesNotMatch(html, /#0B0E14/i);
  assert.match(html, /id="kuro-canvas"/);
  assert.match(html, /id="stage-fallback"/);
  assert.match(html, /id="cases-grid"/);
  assert.match(html, /DevQuarters/);
  assert.equal((html.match(/class="case-card"/g) || []).length, 1, 'Portfólio deve exibir apenas 1 case (DevQuarters)');
  assert.match(html, /Desenvolvimento de Software/);
  assert.match(html, /Reparo de Hardware/);
  assert.match(html, /Integração de IA via CLI/);
  assert.match(html, /value="Integração de IA via CLI"/);
  assert.match(html, /href="#assistencia"/);
  assert.match(html, /id="assistencia"/);
  assert.doesNotMatch(html, /arquitetura/i);
  assert.doesNotMatch(html, /SynthCore|Vortex|Aether|SaaS|Telemetria|Dados|Analytics|Dashboard/i);
  assert.match(html, /role="dialog" aria-modal="true"/);
  assert.match(html, /aria-live="polite"/);
});

test('CSS garante foco por teclado, reduced-motion, estados de formulário e contraste WCAG AA', () => {
  const mainCss = fs.readFileSync(path.join(rootDir, 'src/styles/main.css'), 'utf8');
  const tokensCss = fs.readFileSync(path.join(rootDir, 'src/styles/tokens.css'), 'utf8');

  assert.match(mainCss, /:focus-visible/);
  assert.match(mainCss, /@media \(prefers-reduced-motion: reduce\)/);
  assert.match(mainCss, /\.form-status\.is-error/);
  assert.match(mainCss, /\.btn-primary:disabled/);
  assert.match(mainCss, /\.cases-grid\.cases-grid-single\s*\{[^}]*grid-template-columns:\s*1fr/s);
  assert.match(tokensCss, /--kuro-bg:\s*#06051a/);
  assert.match(tokensCss, /--kuro-cyan:\s*#a78bfa/);
  assert.match(tokensCss, /--kuro-cobalt:\s*#3b6bff/);
  assert.doesNotMatch(mainCss, /rgba\(11,\s*14,\s*20/);
  assert.doesNotMatch(mainCss, /rgba\(16,\s*21,\s*33/);

  // WCAG AA >= 4.5:1 for normal text (against page bg #06051a and card surface #120f30)
  assert.ok(contrastRatio('#f4f7fb', '#06051a') >= 18);
  assert.ok(contrastRatio('#b4b0d6', '#06051a') >= 9);
  assert.ok(contrastRatio('#8a86b0', '#120f30') >= 4.5);
  assert.ok(contrastRatio('#c4b5fd', '#120f30') >= 9);
  assert.ok(contrastRatio('#06051a', '#a78bfa') >= 7);
});

test('build de produção gera dist/index.html com CSS acessível sem crossorigin bloqueante', () => {
  const distHtmlPath = path.join(rootDir, 'dist/index.html');
  assert.ok(fs.existsSync(distHtmlPath), 'dist/index.html deve existir após build');
  const distHtml = fs.readFileSync(distHtmlPath, 'utf8');
  assert.match(distHtml, /<link rel="stylesheet" href="\.\/assets\/index-[^"]+\.css">/);
  assert.doesNotMatch(distHtml, /<link rel="stylesheet" crossorigin/);
  assert.doesNotMatch(distHtml, /arquitetura|SynthCore|Vortex|Aether|Telemetria|Dados/i);
});

test('server.mjs valida payload de briefing para novos serviços (software, hardware e IA via CLI)', () => {
  const ok = validarBriefingServer({
    nome: 'Carlos Silva',
    email: 'carlos@empresa.com.br',
    servico: 'Integração de IA via CLI',
    mensagem: 'Precisamos integrar agentes no nosso fluxo de desenvolvimento.',
  });
  assert.equal(ok.error, undefined);
  assert.equal(ok.data.servico, 'Integração de IA via CLI');

  const bad = validarBriefingServer({ nome: 'A', email: 'x', servico: '', mensagem: 'curta' });
  assert.ok(bad.error);
});
