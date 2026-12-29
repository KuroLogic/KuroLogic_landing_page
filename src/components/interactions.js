import { buildWhatsAppUrl, canSubmitBriefing, getWhatsAppNumber, PROJECT_TYPES, submitBriefing } from '../services/api.js';

/** Validate the contact request without making a network call. */
export function validateContactForm(values) {
  const errors = {};
  const nome = (values.nome || '').trim();
  const email = (values.email || '').trim();
  const mensagem = (values.mensagem || '').trim();
  const servico = (values.servico || '').trim();

  if (nome.length < 2) errors.nome = 'Informe seu nome.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = 'Informe um e-mail válido.';
  if (!Object.values(PROJECT_TYPES).includes(servico)) errors.servico = 'Selecione o tipo de projeto.';
  if (mensagem.length < 12) errors.mensagem = 'Descreva o que você precisa com pelo menos 12 caracteres.';
  return { valid: Object.keys(errors).length === 0, errors };
}

/** Responsive menu; service-specific WhatsApp links and working contact form. */
export function initInteractions({ submitBriefingFn = submitBriefing, whatsappNumber = getWhatsAppNumber() } = {}) {
  const menuToggle = document.getElementById('menu-toggle');
  const mobileNav = document.getElementById('mobile-nav');
  if (menuToggle && mobileNav) {
    const setMenu = (open) => {
      menuToggle.setAttribute('aria-expanded', String(open));
      menuToggle.setAttribute('aria-label', open ? 'Fechar menu de navegação' : 'Abrir menu de navegação');
      mobileNav.hidden = !open;
    };
    menuToggle.addEventListener('click', () => setMenu(menuToggle.getAttribute('aria-expanded') !== 'true'));
    mobileNav.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => setMenu(false)));
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && !mobileNav.hidden) {
        setMenu(false);
        menuToggle.focus();
      }
    });
    window.matchMedia('(min-width: 851px)').addEventListener?.('change', (event) => {
      if (event.matches) setMenu(false);
    });
  }

  // Expand image frames in their original column, never following the pointer.
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  let activeFrame = null;
  const dismissImageFrames = () => {
    activeFrame?.classList.remove('is-expanded');
    activeFrame = null;
  };
  document.querySelectorAll('.portrait-frame, .kuro-product-gallery-stage').forEach((frame) => {
    const reveal = () => {
      if (activeFrame === frame) return;
      dismissImageFrames();
      frame.classList.add('is-expanded');
      activeFrame = frame;
    };
    const dismiss = () => {
      if (activeFrame === frame) dismissImageFrames();
    };
    frame.addEventListener('pointerenter', (event) => {
      if (finePointer.matches && event.pointerType !== 'touch') reveal();
    });
    frame.addEventListener('pointerleave', dismiss);
    frame.addEventListener('focus', () => {
      if (frame.matches(':focus-visible')) reveal();
    });
    frame.addEventListener('blur', dismiss);
  });
  window.addEventListener('resize', dismissImageFrames);
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') dismissImageFrames();
  });

  const form = document.getElementById('contact-form');
  const channels = document.getElementById('contact-channels');
  const formAvailable = Boolean(form) && canSubmitBriefing();
  if (form) form.hidden = !formAvailable;
  if (channels) channels.hidden = formAvailable;
  const serviceSelect = document.getElementById('servico');
  document.querySelectorAll('[data-whatsapp-service]').forEach((link) => {
    const service = link.dataset.whatsappService;
    const url = buildWhatsAppUrl(whatsappNumber, service);
    if (url) {
      link.href = url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.title = 'Abrir conversa no WhatsApp';
      const label = link.querySelector('.contact-label');
      if (label && link.dataset.whatsappLabel) label.textContent = link.dataset.whatsappLabel;
      link.dataset.contactChannel = 'whatsapp';
      link.setAttribute('aria-label', link.getAttribute('aria-label') ? link.getAttribute('aria-label') + ' pelo WhatsApp' : link.textContent.trim().replace(/[↗]/g, '').trim() + (link.dataset.whatsappLabel ? '' : ' pelo WhatsApp'));
    } else {
      // Route to the API-backed form only when it is enabled.
      link.href = formAvailable ? '#contact-form' : '#contact-channels';
      link.dataset.contactChannel = formAvailable ? 'form' : 'direct';
      if (!formAvailable) return;
      link.addEventListener('click', () => {
        if (serviceSelect && Object.hasOwn(PROJECT_TYPES, service)) {
          serviceSelect.value = PROJECT_TYPES[service];
          serviceSelect.dispatchEvent(new Event('change'));
        }
      });
    }
  });

  const statusEl = document.getElementById('form-status');
  if (!formAvailable) return;

  const submitBtn = form.querySelector('button[type="submit"]');
  const defaultBtnHtml = submitBtn?.innerHTML || 'Enviar solicitação';
  let isSubmitting = false;
  const nomeInput = form.elements.namedItem('nome');
  const emailInput = form.elements.namedItem('email');
  const msgInput = form.elements.namedItem('mensagem');
  const fields = [
    { input: nomeInput, errorEl: document.getElementById('erro-nome'), key: 'nome' },
    { input: emailInput, errorEl: document.getElementById('erro-email'), key: 'email' },
    { input: serviceSelect, errorEl: document.getElementById('erro-servico'), key: 'servico' },
    { input: msgInput, errorEl: document.getElementById('erro-mensagem'), key: 'mensagem' },
  ];

  const values = () => ({
    nome: (nomeInput?.value || '').trim(),
    email: (emailInput?.value || '').trim(),
    servico: serviceSelect?.value || '',
    mensagem: (msgInput?.value || '').trim(),
  });

  function updateField(field, message) {
    if (field.errorEl) field.errorEl.textContent = message;
    field.input?.setAttribute('aria-invalid', String(Boolean(message)));
  }

  for (const field of fields) {
    field.input?.addEventListener(field.key === 'servico' ? 'change' : 'input', () => {
      if (field.input.getAttribute('aria-invalid') === 'true') {
        updateField(field, validateContactForm(values()).errors[field.key] || '');
      }
    });
  }

  function setFormStatus(state, message) {
    if (!statusEl) return;
    statusEl.classList.remove('is-loading', 'is-success', 'is-error');
    if (state) statusEl.classList.add(`is-${state}`);
    statusEl.textContent = message;
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (isSubmitting) return;
    const payload = values();
    const result = validateContactForm(payload);
    let firstInvalid = null;
    for (const field of fields) {
      const message = result.errors[field.key] || '';
      updateField(field, message);
      if (message && !firstInvalid) firstInvalid = field.input;
    }
    if (!result.valid) {
      setFormStatus(null, '');
      firstInvalid?.focus();
      return;
    }

    isSubmitting = true;
    form.setAttribute('aria-busy', 'true');
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Enviando…';
    }
    setFormStatus('loading', 'Enviando sua solicitação…');
    try {
      const response = await submitBriefingFn({ ...payload, botcheck: Boolean(form.elements.namedItem('botcheck')?.checked) });
      if (response.ok) {
        setFormStatus('success', 'Solicitação recebida. Entraremos em contato pelo e-mail informado.');
        form.reset();
      } else if (['backend_unavailable', 'network_error', 'timeout'].includes(response.code)) {
        setFormStatus('error', 'Não foi possível confirmar o envio. Seus dados foram mantidos; tente novamente.');
      } else {
        setFormStatus('error', response.message);
      }
    } catch {
      setFormStatus('error', 'Não foi possível confirmar o envio. Seus dados foram mantidos; tente novamente.');
    } finally {
      isSubmitting = false;
      form.removeAttribute('aria-busy');
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.innerHTML = defaultBtnHtml;
      }
    }
  });
}
