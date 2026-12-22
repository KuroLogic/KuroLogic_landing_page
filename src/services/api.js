/**
 * HTTP client for kurologic_ front-end integration.
 * Supports an API server or direct Web3Forms delivery from static hosting.
 */

const DEFAULT_TIMEOUT_MS = 10000;
const WEB3FORMS_ENDPOINT = 'https://api.web3forms.com/submit';

export function getWhatsAppNumber(env = import.meta.env || {}) {
  return String(env?.VITE_WHATSAPP_NUMBER || '').trim();
}

export const PROJECT_TYPES = Object.freeze({
  software: 'Desenvolvimento de software',
  web: 'Sites e plataformas web',
  apps: 'Desenvolvimento de aplicativos',
  ai: 'Inteligência artificial',
  automation: 'Automação de processos',
  management: 'Sistemas de gestão',
  integration: 'Integração de sistemas',
  consulting: 'Consultoria tecnológica',
  other: 'Outros projetos',
});

const DEFAULT_WHATSAPP_MESSAGE = 'Olá, KuroLogic! Gostaria de conversar sobre o desenvolvimento de uma solução tecnológica para meu projeto ou empresa.';

/** Build a wa.me URL only with a valid Brazilian phone format and known service. */
export function buildWhatsAppUrl(number, service = 'project') {
  const raw = String(number || '').trim();
  if (!raw || !/^[+\d\s().-]+$/.test(raw) || (service !== 'project' && !Object.prototype.hasOwnProperty.call(PROJECT_TYPES, service))) return null;
  let digits = raw.replace(/\D/g, '');
  if (/^\d{10,11}$/.test(digits)) digits = '55' + digits;
  if (!/^55[1-9]\d{9,10}$/.test(digits)) return null;
  const message = service === 'project' ? DEFAULT_WHATSAPP_MESSAGE : `Olá, KuroLogic! Gostaria de conversar sobre um projeto de ${PROJECT_TYPES[service].toLowerCase()}.`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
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

/** Public form identifier, not a private server/API credential. */
export function getWeb3FormsAccessKey(env = import.meta.env || {}) {
  return String(env?.VITE_WEB3FORMS_ACCESS_KEY || '').trim();
}

/**
 * Sends a commercial briefing in the background, without navigation or mailto.
 * A configured API takes priority; static hosting uses Web3Forms.
 *
 * @param {{ nome: string, email: string, servico: string, mensagem: string }} payload
 * @param {{ baseUrl?: string, web3formsAccessKey?: string, staticSite?: boolean, fetchImpl?: typeof fetch, timeoutMs?: number }} [options]
 * @returns {Promise<{
 *   ok: boolean,
 *   status: number,
 *   code: 'ok' | 'not_configured' | 'invalid_request' | 'backend_unavailable' | 'http_error' | 'timeout' | 'network_error',
 *   message: string,
 *   data?: unknown
 * }>}
 */
export async function submitBriefing(
  payload,
  { baseUrl = getApiBaseUrl(), web3formsAccessKey = getWeb3FormsAccessKey(), fetchImpl = globalThis.fetch, timeoutMs = DEFAULT_TIMEOUT_MS, staticSite = import.meta.env?.VITE_STATIC_SITE === 'true' } = {}
) {
  const useWeb3Forms = !baseUrl && Boolean(web3formsAccessKey);
  if (staticSite && !baseUrl && !useWeb3Forms) {
    return { ok: false, status: 0, code: 'not_configured', message: 'O envio automático está temporariamente indisponível. Tente novamente mais tarde.' };
  }
  if (payload.botcheck) {
    return { ok: false, status: 0, code: 'invalid_request', message: 'Não foi possível validar a solicitação. Revise os campos e tente novamente.' };
  }
  if (typeof fetchImpl !== 'function') {
    return {
      ok: false,
      status: 0,
      code: 'network_error',
      message: 'Cliente HTTP indisponível neste navegador.',
    };
  }

  const endpoint = useWeb3Forms ? WEB3FORMS_ENDPOINT : `${baseUrl}/api/briefings`;
  const { nome, email, servico, mensagem } = payload;
  const requestBody = useWeb3Forms ? {
    access_key: web3formsAccessKey,
    subject: '[KuroLogic] Nova solicitação de contato',
    name: nome,
    email,
    servico,
    message: mensagem,
  } : { nome, email, servico, mensagem };
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;

  try {
    const response = await fetchImpl(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(requestBody),
      signal: controller?.signal,
    });

    const contentType = response.headers?.get?.('content-type') || '';
    const isJson = contentType.includes('application/json');
    const body = isJson ? await response.json().catch(() => null) : null;

    if (response.ok && (useWeb3Forms ? body?.success === true : body !== null)) {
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

    if (useWeb3Forms) {
      return {
        ok: false,
        status: response.status,
        code: 'http_error',
        message: response.status === 429
          ? 'O serviço está recebendo muitas solicitações. Tente novamente em alguns instantes.'
          : 'Não foi possível enviar a solicitação agora. Seus dados foram mantidos; tente novamente.',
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
