import { buildBriefingMailto, buildWhatsAppUrl, getWhatsAppNumber, submitBriefing } from '../services/api.js';

/** Validate the contact request without making a network call. */
export function validateContactForm(values) {
  const errors = {};
  const nome = (values.nome || '').trim();
  const email = (values.email || '').trim();
  const mensagem = (values.mensagem || '').trim();

  if (nome.length < 2) errors.nome = 'Informe seu nome.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = 'Informe um e-mail válido.';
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

  // Keep previews outside the animated section so their center is always viewport-relative.
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  let activePortrait = null;
  const dismissPortraits = () => {
    activePortrait?.classList.remove('is-visible');
    activePortrait = null;
  };
  document.querySelectorAll('.portrait-frame').forEach((frame) => {
    const preview = frame.querySelector('.portrait-reveal');
    if (!preview) return;
    document.body.append(preview);
    const reveal = () => {
      if (activePortrait === preview) return;
      dismissPortraits();
      preview.classList.add('is-visible');
      activePortrait = preview;
    };
    const dismiss = () => {
      if (activePortrait === preview) dismissPortraits();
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
  // Scrolling closes the preview instead of chasing the viewport.
  window.addEventListener('resize', dismissPortraits);
  window.addEventListener('scroll', dismissPortraits, { passive: true });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') dismissPortraits();
  });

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
      link.setAttribute('aria-label', link.textContent.trim().replace(/[↗]/g, '').trim() + (link.dataset.whatsappLabel ? '' : ' pelo WhatsApp'));
    } else {
      // Until a real business number is configured, no link sends a customer
      // to the wrong person. The same controls lead to the contact form.
      link.dataset.contactChannel = 'form';
      link.addEventListener('click', () => {
        if (serviceSelect) serviceSelect.value = service === 'software' ? 'Sites e aplicativos' : 'Manutenção de computadores';
      });
    }
  });

  const form = document.getElementById('contact-form');
  const statusEl = document.getElementById('form-status');
  if (!form) return;

  const submitBtn = form.querySelector('button[type="submit"]');
  const defaultBtnHtml = submitBtn?.innerHTML || 'Enviar solicitação';
  let isSubmitting = false;
  const nomeInput = form.elements.namedItem('nome');
  const emailInput = form.elements.namedItem('email');
  const msgInput = form.elements.namedItem('mensagem');
  const fields = [
    { input: nomeInput, errorEl: document.getElementById('erro-nome'), key: 'nome' },
    { input: emailInput, errorEl: document.getElementById('erro-email'), key: 'email' },
    { input: msgInput, errorEl: document.getElementById('erro-mensagem'), key: 'mensagem' },
  ];

  const values = () => ({
    nome: (nomeInput?.value || '').trim(),
    email: (emailInput?.value || '').trim(),
    servico: form.elements.namedItem('servico')?.value || 'Outro serviço',
    mensagem: (msgInput?.value || '').trim(),
  });

  function updateField(field, message) {
    if (field.errorEl) field.errorEl.textContent = message;
    field.input?.setAttribute('aria-invalid', String(Boolean(message)));
  }

  for (const field of fields) {
    field.input?.addEventListener('input', () => {
      if (field.input.getAttribute('aria-invalid') === 'true') {
        updateField(field, validateContactForm(values()).errors[field.key] || '');
      }
    });
  }

  function setFormStatus(state, message, mailtoUrl = null) {
    if (!statusEl) return;
    statusEl.classList.remove('is-loading', 'is-success', 'is-error');
    if (state) statusEl.classList.add(`is-${state}`);
    statusEl.replaceChildren();
    if (!message) return;
    statusEl.append(document.createTextNode(message));
    if (mailtoUrl) {
      statusEl.append(document.createTextNode(' '));
      const link = document.createElement('a');
      link.href = mailtoUrl;
      link.className = 'form-status-link';
      link.textContent = 'Enviar por e-mail →';
      statusEl.append(link);
    }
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
      const response = await submitBriefingFn(payload);
      if (response.ok) {
        setFormStatus('success', 'Solicitação recebida. Entraremos em contato pelo e-mail informado.');
        form.reset();
      } else if (response.code === 'email_only') {
        setFormStatus(null, 'Sua solicitação está pronta. Abra seu aplicativo de e-mail para enviá-la.', buildBriefingMailto(payload));
      } else if (['backend_unavailable', 'network_error', 'timeout'].includes(response.code)) {
        setFormStatus('error', 'Não foi possível enviar pelo formulário. Você pode usar o e-mail.', buildBriefingMailto(payload));
      } else {
        setFormStatus('error', response.message);
      }
    } catch {
      setFormStatus('error', 'Não foi possível enviar pelo formulário. Você pode usar o e-mail.', buildBriefingMailto(payload));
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
