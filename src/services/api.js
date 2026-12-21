/**
 * HTTP client for kurologic_ front-end integration.
 * Respects VITE_API_BASE_URL when configured and supports same-origin /api routes.
 */

const DEFAULT_TIMEOUT_MS = 10000;
export const COMMERCIAL_EMAIL = 'kurologicpa@gmail.com';

export function getWhatsAppNumber(env = import.meta.env || {}) {
  return String(env?.VITE_WHATSAPP_NUMBER || '').trim();
}

const WHATSAPP_MESSAGES = {
  hardware: 'Olá, KuroLogic! Gostaria de solicitar um orçamento de manutenção de computador ou suporte de TI.',
  software: 'Olá, KuroLogic! Gostaria de solicitar um orçamento para desenvolver um site ou aplicativo.',
};

/** Build a wa.me URL only with a valid Brazilian phone format and known service. */
export function buildWhatsAppUrl(number, service) {
  const raw = String(number || '').trim();
  if (!raw || !/^[+\d\s().-]+$/.test(raw) || !Object.prototype.hasOwnProperty.call(WHATSAPP_MESSAGES, service)) return null;
  let digits = raw.replace(/\D/g, '');
  if (/^\d{10,11}$/.test(digits)) digits = '55' + digits;
  if (!/^55[1-9]\d{9,10}$/.test(digits)) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(WHATSAPP_MESSAGES[service])}`;
}


/**
 * Resolves the configured API base URL without trailing slash.
 * @param {Record<string, string | undefined>} [env]
 * @returns {string}
 */
export function getApiBaseUrl(env = import.meta.env || {}) {
  const raw = (env?.VITE_API_BASE_URL || '').trim();
  return raw.replace(/\/+$/, '');
}

/**
 * Builds a pre-filled mailto fallback URL when no backend endpoint is attached yet.
 * @param {{ nome: string, email: string, servico: string, mensagem: string }} payload
 * @param {string} [recipient]
 * @returns {string}
 */
export function buildBriefingMailto(payload, recipient = COMMERCIAL_EMAIL) {
  const subject = `[KuroLogic] Solicitação: ${payload.servico || 'Novo serviço'}`;
  const body = [
    `Nome: ${payload.nome}`,
    `E-mail: ${payload.email}`,
    `Serviço: ${payload.servico}`,
    '',
    'Solicitação:',
    payload.mensagem,
  ].join('\n');
  return `mailto:${recipient}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

/**
 * Sends a commercial briefing to POST {baseUrl}/api/briefings.
 * Distinguishes backend validation/server errors from absent backend (404 / network error).
 *
 * @param {{ nome: string, email: string, servico: string, mensagem: string }} payload
 * @param {{ baseUrl?: string, fetchImpl?: typeof fetch, timeoutMs?: number }} [options]
 * @returns {Promise<{
 *   ok: boolean,
 *   status: number,
 *   code: 'ok' | 'backend_unavailable' | 'http_error' | 'timeout' | 'network_error',
 *   message: string,
 *   data?: unknown
 * }>}
 */
export async function submitBriefing(
  payload,
  { baseUrl = getApiBaseUrl(), fetchImpl = globalThis.fetch, timeoutMs = DEFAULT_TIMEOUT_MS, staticSite = import.meta.env?.VITE_STATIC_SITE === 'true' } = {}
) {
  if (staticSite && !baseUrl) {
    return { ok: false, status: 0, code: 'email_only', message: 'Envie sua solicitação por e-mail.' };
  }
  if (typeof fetchImpl !== 'function') {
    return {
      ok: false,
      status: 0,
      code: 'network_error',
      message: 'Cliente HTTP indisponível neste navegador.',
    };
  }

  const endpoint = `${baseUrl}/api/briefings`;
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;

  try {
    const response = await fetchImpl(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(payload),
      signal: controller?.signal,
    });

    const contentType = response.headers?.get?.('content-type') || '';
    const isJson = contentType.includes('application/json');
    const body = isJson ? await response.json().catch(() => null) : null;

    if (response.ok) {
      return {
        ok: true,
        status: response.status,
        code: 'ok',
        message:
          body?.message ||
          `Briefing enviado para "${payload.servico}". Entraremos em contato pelo e-mail informado.`,
        data: body,
      };
    }

    if (response.status === 404 || response.status === 405) {
      return {
        ok: false,
        status: response.status,
        code: 'backend_unavailable',
        message: 'Endpoint de back-end (/api/briefings) ainda não conectado neste ambiente.',
        data: body,
      };
    }

    return {
      ok: false,
      status: response.status,
      code: 'http_error',
      message:
        body?.error ||
        body?.message ||
        `Não foi possível enviar o briefing (HTTP ${response.status}).`,
      data: body,
    };
  } catch (err) {
    if (err?.name === 'AbortError') {
      return {
        ok: false,
        status: 0,
        code: 'timeout',
        message: 'Tempo limite excedido ao contatar o servidor. Tente novamente.',
      };
    }
    return {
      ok: false,
      status: 0,
      code: 'network_error',
      message: 'Não foi possível alcançar o servidor de API. Verifique a conexão ou o back-end.',
    };
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/**
 * Fetches dynamic portfolio cases from GET {baseUrl}/api/cases when backend is configured.
 * Returns null gracefully if backend is unavailable so static content remains intact.
 *
 * @param {{ baseUrl?: string, fetchImpl?: typeof fetch, timeoutMs?: number }} [options]
 * @returns {Promise<Record<string, { tag: string, title: string, summary: string, specs: [string, string][] }> | null>}
 */
export async function fetchCases({
  baseUrl = getApiBaseUrl(),
  fetchImpl = globalThis.fetch,
  timeoutMs = 4000,
} = {}) {
  if (!baseUrl || typeof fetchImpl !== 'function') {
    return null;
  }

  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;

  try {
    const response = await fetchImpl(`${baseUrl}/api/cases`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller?.signal,
    });
    if (!response.ok) return null;
    const data = await response.json();
    if (!data || typeof data !== 'object') return null;
    return data;
  } catch {
    return null;
  } finally {
    if (timer) clearTimeout(timer);
  }
}
