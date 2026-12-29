import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { detectWebGLSupport, resolveRenderMode } from '../src/utils/webgl.js';
import { validateContactForm } from '../src/components/interactions.js';
import {
  PROJECT_TYPES,
  canSubmitBriefing,
  getApiBaseUrl,
  buildWhatsAppUrl,
  getWhatsAppNumber,
  submitBriefing,
  fetchCases,
} from '../src/services/api.js';
import { validar as validarBriefingServer } from '../server.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

test('abertura apresenta o GitHub da empresa e contato oferece os canais Instagram e Gmail', () => {
  const html = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf8');
  const hero = html.slice(html.indexOf('<section class="hero'), html.indexOf('<div class="hero-stage"'));
  assert.match(hero, /class="hero-github" href="https:\/\/github\.com\/KuroLogic" target="_blank" rel="noopener noreferrer"/);
  assert.match(hero, /<div class="hero-ctas">\s*<a[^>]*class="btn-primary"[\s\S]*?<a[^>]*class="btn-secondary"[\s\S]*?<a class="hero-github"[\s\S]*?<svg class="hero-github-logo"[^>]*aria-hidden="true"[\s\S]*?<\/a>\s*<\/div>/);
  const styles = fs.readFileSync(path.join(rootDir, 'src/styles/main.css'), 'utf8');
  assert.match(styles, /\.hero-ctas\s*\{[^}]*display:\s*grid;[^}]*max-width:\s*100%;/);
  assert.match(styles, /\.hero-github\s*\{[^}]*grid-column:\s*1\s*\/\s*-1;[^}]*width:\s*100%;/);
  const options = html.slice(html.indexOf('<div class="contact-options">'), html.indexOf('<div class="contact-email">'));
  const disclosures = options.split('<details class="contact-disclosure" name="contact-topic">').slice(1);
  assert.equal(disclosures.length, 2);
  for (const [i, subject] of ['Solicitação de projeto', 'Consultoria tecnológica'].entries()) {
    const disclosure = disclosures[i];
    assert.match(disclosure, /<summary class="contact-option">[^<]+/);
    assert.match(disclosure, /<div class="contact-option-body">\s*<p>[^<]{40,}<\/p>/);
    assert.match(disclosure, /<details class="contact-channel-picker">\s*<summary class="text-link contact-channel-trigger">/);
    assert.match(disclosure, /href="https:\/\/www\.instagram\.com\/kurologic_\/" target="_blank" rel="noopener noreferrer"/);
    const match = disclosure.match(/href="(https:\/\/mail\.google\.com\/mail\/\?[^\"]+)" target="_blank" rel="noopener noreferrer"/);
    assert.ok(match, 'Gmail deve abrir em nova aba');
    const gmail = new URL(match[1].replaceAll('&amp;', '&'));
    assert.equal(gmail.searchParams.get('view'), 'cm');
    assert.equal(gmail.searchParams.get('to'), 'kurologicpa@gmail.com');
    assert.equal(gmail.searchParams.get('su'), subject);
    assert.doesNotMatch(disclosure, /data-whatsapp-service|href="#contact-channels"/);
  }
  assert.match(html, /id="contact-channels" tabindex="-1"/);
});

test('prévia social mantém o posicionamento de software e usa uma imagem com URL renovada', () => {
  const html = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf8');
  const title = 'KuroLogic | Desenvolvimento de Software, IA e Soluções Digitais';
  const previewPath = './kurologic-social-software-ia.png';
  for (const field of ['og:title', 'twitter:title']) {
    assert.ok(html.includes(`${field}" content="${title}"`));
  }
  for (const field of ['og:image', 'twitter:image']) {
    assert.ok(html.includes(`${field}" content="${previewPath}"`));
  }
  const metadata = html.slice(0, html.indexOf('</head>'));
  assert.doesNotMatch(metadata, /manuten[çc][ãa]o de computadores|suporte de ti/i);
  const preview = fs.readFileSync(path.join(rootDir, 'public', previewPath));
  assert.equal(preview.readUInt32BE(16), 1200);
  assert.equal(preview.readUInt32BE(20), 630);
});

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
  assert.ok(invalid.errors.servico);

  const valid = validateContactForm({
    nome: 'Marina Costa',
    email: 'marina@empresa.com',
    servico: PROJECT_TYPES.web,
    mensagem: 'Precisamos de um site comercial 3D futurista para o lançamento.',
  });
  assert.equal(valid.valid, true);
  assert.deepEqual(valid.errors, {});
});

test('WhatsApp normaliza números brasileiros e gera mensagens por serviço sem inventar telefone', () => {
  const number = '91912345678'; // número de exemplo usado apenas neste teste
  const generic = new URL(buildWhatsAppUrl(number));
  const software = new URL(buildWhatsAppUrl('+55 (91) 91234-5678', 'software'));
  assert.equal(generic.origin, 'https://wa.me');
  assert.equal(generic.pathname, '/5591912345678');
  assert.equal(software.pathname, generic.pathname);
  assert.equal(generic.searchParams.get('text'), 'Olá, KuroLogic! Gostaria de conversar sobre o desenvolvimento de uma solução tecnológica para meu projeto ou empresa.');
  for (const [key, label] of Object.entries(PROJECT_TYPES)) {
    const url = new URL(buildWhatsAppUrl(number, key));
    assert.ok(url.searchParams.get('text').includes(label.toLowerCase()));
  }
  assert.equal(buildWhatsAppUrl('', 'web'), null);
  assert.equal(buildWhatsAppUrl('abc123', 'software'), null);
  assert.equal(buildWhatsAppUrl(number, 'desconhecido'), null);
  assert.equal(getWhatsAppNumber({}), '');
  assert.equal(getWhatsAppNumber({ VITE_WHATSAPP_NUMBER: ' 5591912345678 ' }), '5591912345678');
});

test('api client trata sucesso, 404 (back-end ausente), erro HTTP e falha de rede sem mock silencioso', async () => {
  assert.equal(getApiBaseUrl({ VITE_API_BASE_URL: 'https://api.kurologic.dev///' }), 'https://api.kurologic.dev');
  assert.equal(getApiBaseUrl({}), '');

  const samplePayload = {
    nome: 'Marina Costa',
    email: 'marina@empresa.com',
    servico: PROJECT_TYPES.web,
    mensagem: 'Projeto institucional 3D com WebGL.',
  };

  const staticRes = await submitBriefing(samplePayload, {
    baseUrl: '', staticSite: true,
    fetchImpl: async () => { throw new Error('Site estático não deve chamar a API'); },
  });
  assert.equal(staticRes.code, 'not_configured');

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

test('site estático sem API não envia dados nem habilita o formulário', async () => {
  assert.equal(canSubmitBriefing({ baseUrl: '', staticSite: true }), false);
  assert.equal(canSubmitBriefing({ baseUrl: '', staticSite: false }), true);
  assert.equal(canSubmitBriefing({ baseUrl: 'https://api.example.com', staticSite: true }), true);
  const payload = { nome: 'Cliente Teste', email: 'cliente@example.com', servico: PROJECT_TYPES.web, mensagem: 'Solicitação de teste do formulário.' };
  const response = await submitBriefing(payload, {
    baseUrl: '', staticSite: true,
    fetchImpl: async () => { assert.fail('Não deve enviar dados sem API'); },
  });
  assert.equal(response.code, 'not_configured');
  assert.equal(response.ok, false);
});

test('API própria não confirma falha explícita, HTML inesperado ou honeypot', async () => {
  const payload = { nome: 'Cliente Teste', email: 'cliente@example.com', servico: PROJECT_TYPES.other, mensagem: 'Solicitação de teste do formulário.' };
  const options = { baseUrl: 'https://api.example.com', staticSite: true };
  for (const response of [
    new Response(JSON.stringify({ success: false }), { status: 200, headers: { 'Content-Type': 'application/json' } }),
    new Response('<html>erro</html>', { status: 200, headers: { 'Content-Type': 'text/html' } }),
  ]) {
    const result = await submitBriefing(payload, { ...options, fetchImpl: async () => response });
    assert.equal(result.ok, false);
  }
  const trapped = await submitBriefing({ ...payload, botcheck: true }, { ...options, fetchImpl: async () => { assert.fail('Não deve enviar honeypot preenchido'); } });
  assert.equal(trapped.ok, false);
});

test('index.html apresenta soluções digitais, processos, equipe, portfólio e canais reais sem métricas fictícias', () => {
  const html = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf8');
  assert.match(html, /lang="pt-BR"/);
  assert.match(html, /class="skip-link"/);
  assert.match(html, /href="\.\/src\/styles\/main\.css"/);
  assert.match(html, /src="\.\/src\/main\.js"/);
  assert.match(html, /class="brand-mark kuro-wolf-logo"/);
  assert.match(html, /Tecnologia que transforma/);
  assert.match(html, /Belém e Ananindeua/);
  assert.match(html, /Atendimento remoto/);
  assert.equal((html.match(/<article class="card">/g) || []).length, 6);
  assert.match(html, /id="inovacao"/);
  assert.match(html, /<option value="" disabled selected>Selecione o tipo de projeto<\/option>/);
  const selected = [...html.matchAll(/<option value="([^"]+)">/g)].map(match => match[1]);
  assert.deepEqual(new Set(selected), new Set(Object.values(PROJECT_TYPES)));
  assert.equal(selected.length, 9);
  assert.equal((html.match(/<li><div><strong>/g) || []).length, 4);
  assert.match(html, /id="processo"/);
  assert.match(html, /id="equipe"/);
  assert.match(html, /Leonam/);
  assert.match(html, /João/);
  assert.match(html, /Wagner/);
  assert.match(html, /DevQuarters/);
  assert.match(html, /Kora/);
  assert.match(html, /Arquibancada 3D/);
  assert.match(html, /Theatro da Paz 3D/);
  assert.equal((html.match(/class="case-card"/g) || []).length, 4);
  for (const asset of [
    'devquarters.webp',
    'kora.jpg',
    'arquibancada-3d.jpg',
    'arquibancada-3d-cativas-dia.jpg',
    'arquibancada-3d-central-noite.jpg',
    'arquibancada-3d-aerea-noite.jpg',
    'theatro-da-paz-3d.jpg',
    'theatro-da-paz-sala.jpg',
    'theatro-da-paz-plateia.jpg',
  ]) {
    assert.ok(fs.existsSync(path.join(rootDir, 'public', asset)), `${asset} deve existir em public/`);
  }
  for (const label of ['Problema', 'O que foi feito', 'Resultado']) {
    assert.equal((html.match(new RegExp(`<dt>${label}</dt>`, 'g')) || []).length, 4);
  }
  assert.match(html, /class="contact-channel-picker"/);
  assert.match(html, /data-whatsapp-service="software"/);
  assert.match(html, /mailto:kurologicpa@gmail.com/);
  assert.match(html, /id="contact-channels"/);
  assert.match(html, /id="contact-form" method="post" novalidate hidden/);
  assert.match(html, /instagram.com\/kurologic_\//);
  assert.match(html, /aria-live="polite"/);
  assert.doesNotMatch(html, /Frame Budget|Entregas Comerciais|Conversão Média|Uptime|99.98%/i);
  const mainJs = fs.readFileSync(path.join(rootDir, 'src/main.js'), 'utf8');
  assert.match(mainJs, /initMotion/);
  assert.match(mainJs, /initShowcase/);
  assert.match(mainJs, /initAgenticBuild/);
  assert.match(mainJs, /createKuroScene/);
  assert.match(html, /id="kuro-canvas"/);
  assert.match(html, /id="toggle-3d-btn"/);
});

test('CSS garante foco e acessibilidade, movimento reduzido e contraste na nova identidade', () => {
  const mainCss = fs.readFileSync(path.join(rootDir, 'src/styles/main.css'), 'utf8');
  const tokensCss = fs.readFileSync(path.join(rootDir, 'src/styles/tokens.css'), 'utf8');
  const chromeCss = fs.readFileSync(path.join(rootDir, 'src/styles/chrome.css'), 'utf8');
  assert.match(mainCss, /:focus-visible/);
  assert.match(mainCss, /@media \(prefers-reduced-motion: reduce\)/);
  assert.match(mainCss, /\.form-status\.is-error/);
  assert.match(mainCss, /\.btn-primary:disabled/);
  assert.match(chromeCss, /is-retracted/);
  assert.match(mainCss, /linear-gradient/);
  assert.match(chromeCss, /color-scheme: dark/);
  assert.match(tokensCss, /--kuro-bg:\s*#06051a/);
  assert.match(tokensCss, /--kuro-cyan:\s*#a78bfa/);
  assert.ok(contrastRatio('#f4f7fb', '#06051a') >= 4.5);
  assert.ok(contrastRatio('#b4b0d6', '#06051a') >= 4.5);
  assert.ok(contrastRatio('#8a86b0', '#120f30') >= 4.5);
  assert.ok(contrastRatio('#06051a', '#a78bfa') >= 4.5);
  assert.ok(contrastRatio('#b4b0d6', '#09081e') >= 4.5);
});

test('a demonstração está configurada para iniciar ao entrar no viewport e não cria botão', () => {
  const source = fs.readFileSync(path.join(rootDir, 'src/components/agentic-build.js'), 'utf8');
  assert.match(source, /new IntersectionObserver/);
  assert.match(source, /observer.observe\(panel\)/);
  assert.match(source, /observer.disconnect\(\)/);
  assert.match(source, /entry.isIntersecting/);
  assert.doesNotMatch(source, /<button|agentic-run|Repetir demonstração|Iniciar demonstração/);
});

test('build de produção gera dist/index.html com CSS acessível sem crossorigin bloqueante', () => {
  const distHtmlPath = path.join(rootDir, 'dist/index.html');
  assert.ok(fs.existsSync(distHtmlPath), 'dist/index.html deve existir após build');
  const distHtml = fs.readFileSync(distHtmlPath, 'utf8');
  assert.match(distHtml, /<link rel="stylesheet" href="\.\/assets\/index-[^"]+\.css">/);
  assert.doesNotMatch(distHtml, /<link rel="stylesheet" crossorigin/);
  assert.doesNotMatch(distHtml, /Frame Budget|Uptime/i);
});

test('server.mjs valida as nove categorias de projeto', () => {
  const ok = validarBriefingServer({
    nome: 'Carlos Silva',
    email: 'carlos@empresa.com.br',
    servico: PROJECT_TYPES.ai,
    mensagem: 'Precisamos integrar agentes no nosso fluxo de desenvolvimento.',
  });
  assert.equal(ok.error, undefined);
  assert.equal(ok.data.servico, PROJECT_TYPES.ai);
  for (const servico of Object.values(PROJECT_TYPES)) {
    assert.equal(validarBriefingServer({ ...ok.data, servico }).error, undefined);
    assert.equal(validateContactForm({ ...ok.data, servico }).valid, true);
  }
  assert.ok(validarBriefingServer({ ...ok.data, servico: 'inválido' }).error);
  assert.equal(validateContactForm({ ...ok.data, servico: '' }).valid, false);

  const bad = validarBriefingServer({ nome: 'A', email: 'x', servico: '', mensagem: 'curta' });
  assert.ok(bad.error);
});
