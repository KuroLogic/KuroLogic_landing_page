import { buildBriefingMailto, fetchCases, submitBriefing } from '../services/api.js';

export const CASE_DETAILS = {
  devquarters: {
    tag: 'MULTI-IA // CLI',
    title: 'DevQuarters — Integração de IAs via CLI',
    summary:
      'Sistema que conecta várias IAs pela linha de comando e as faz trabalhar juntas: cada agente assume um papel (planejar, programar, revisar) e compartilha contexto em um fluxo único.',
    specs: [
      ['Interface', 'CLI (linha de comando)'],
      ['Conceito', 'Várias IAs colaborando'],
      ['Papéis', 'Planejamento, código e revisão'],
      ['Status', 'Em evolução contínua'],
    ],
  },
};

/**
 * Pure validator for the commercial contact form.
 * @param {{ nome: string, email: string, mensagem: string }} values
 * @returns {{ valid: boolean, errors: Record<string, string> }}
 */
export function validateContactForm(values) {
  const errors = {};
  const nome = (values.nome || '').trim();
  const email = (values.email || '').trim();
  const mensagem = (values.mensagem || '').trim();

  if (nome.length < 2) {
    errors.nome = 'Informe seu nome completo (mínimo 2 caracteres).';
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = 'Informe um e-mail corporativo válido.';
  }
  if (mensagem.length < 12) {
    errors.mensagem = 'Descreva o projeto com pelo menos 12 caracteres.';
  }

  return { valid: Object.keys(errors).length === 0, errors };
}

function getFocusableElements(container) {
  if (!container) return [];
  return Array.from(
    container.querySelectorAll(
      'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
    )
  ).filter((el) => !el.hidden && el.offsetParent !== null);
}

/**
 * Wires up responsive mobile menu, portfolio tabs, 3D tilt cards, modal, counters, and contact form.
 */
export function initInteractions({ reducedMotion, submitBriefingFn = submitBriefing }) {
  const activeCases = { ...CASE_DETAILS };

  // Hydrate cases from backend API if VITE_API_BASE_URL is configured
  fetchCases().then((remoteCases) => {
    if (remoteCases) {
      Object.assign(activeCases, remoteCases);
    }
  });

  // 1. Mobile Navigation Drawer
  const menuToggle = document.getElementById('menu-toggle');
  const mobileNav = document.getElementById('mobile-nav');
  if (menuToggle && mobileNav) {
    const closeMobileNav = () => {
      menuToggle.setAttribute('aria-expanded', 'false');
      menuToggle.setAttribute('aria-label', 'Abrir menu de navegação');
      mobileNav.hidden = true;
    };

    menuToggle.addEventListener('click', () => {
      const isOpen = menuToggle.getAttribute('aria-expanded') === 'true';
      if (isOpen) {
        closeMobileNav();
      } else {
        menuToggle.setAttribute('aria-expanded', 'true');
        menuToggle.setAttribute('aria-label', 'Fechar menu de navegação');
        mobileNav.hidden = false;
      }
    });

    mobileNav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', closeMobileNav);
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !mobileNav.hidden) {
        closeMobileNav();
        menuToggle.focus();
      }
    });
  }

  // 2. Portfolio Category Tabs (mouse + WAI-ARIA keyboard navigation)
  const filterButtons = Array.from(document.querySelectorAll('.filter-btn'));
  const caseCards = Array.from(document.querySelectorAll('.case-card'));

  function activateTab(btn, shouldFocus = false) {
    const category = btn.dataset.filter || 'all';
    filterButtons.forEach((item) => {
      const active = item === btn;
      item.classList.toggle('is-active', active);
      item.setAttribute('aria-selected', String(active));
      item.setAttribute('tabindex', active ? '0' : '-1');
    });
    caseCards.forEach((card) => {
      const match = category === 'all' || card.dataset.category === category;
      card.hidden = !match;
    });
    if (shouldFocus) btn.focus();
  }

  filterButtons.forEach((btn, index) => {
    const initiallyActive = btn.classList.contains('is-active');
    btn.setAttribute('tabindex', initiallyActive ? '0' : '-1');
    btn.addEventListener('click', () => activateTab(btn, false));
    btn.addEventListener('keydown', (e) => {
      if (!filterButtons.length) return;
      let targetIdx = null;
      if (e.key === 'ArrowRight') targetIdx = (index + 1) % filterButtons.length;
      if (e.key === 'ArrowLeft') targetIdx = (index - 1 + filterButtons.length) % filterButtons.length;
      if (e.key === 'Home') targetIdx = 0;
      if (e.key === 'End') targetIdx = filterButtons.length - 1;
      if (targetIdx !== null) {
        e.preventDefault();
        activateTab(filterButtons[targetIdx], true);
      }
    });
  });

  // 3. Subtle 3D perspective tilt on capability cards (disabled on reduced motion / touch)
  if (!reducedMotion && window.matchMedia('(pointer: fine)').matches) {
    document.querySelectorAll('[data-tilt]').forEach((card) => {
      card.addEventListener('pointermove', (e) => {
        const rect = card.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width - 0.5;
        const y = (e.clientY - rect.top) / rect.height - 0.5;
        card.style.transform = `perspective(800px) rotateX(${(-y * 6).toFixed(2)}deg) rotateY(${(x * 6).toFixed(2)}deg) translateY(-2px)`;
      });
      card.addEventListener('pointerleave', () => {
        card.style.transform = '';
      });
    });
  }

  // 4. Hero Metric Counters (respecting prefers-reduced-motion)
  const counters = Array.from(document.querySelectorAll('[data-counter]'));
  if (counters.length && !reducedMotion && typeof IntersectionObserver !== 'undefined') {
    const animateCounter = (el) => {
      const target = Number(el.dataset.counter);
      if (!Number.isFinite(target) || el.dataset.counted === 'true') return;
      el.dataset.counted = 'true';
      const duration = 700;
      const start = performance.now();
      const step = (now) => {
        const progress = Math.min(1, (now - start) / duration);
        const eased = 1 - (1 - progress) ** 3;
        el.textContent = String(Math.round(target * eased));
        if (progress < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };

    const counterObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            animateCounter(entry.target);
            counterObserver.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.4 }
    );
    counters.forEach((el) => counterObserver.observe(el));
  }

  // 5. Accessible Case Details Modal with Focus Trap
  const modal = document.getElementById('case-modal');
  const modalPanel = modal?.querySelector('.modal-panel');
  const modalTag = document.getElementById('modal-tag');
  const modalTitle = document.getElementById('modal-title');
  const modalSummary = document.getElementById('modal-summary');
  const modalSpecs = document.getElementById('modal-specs');
  const modalClose = document.getElementById('modal-close');
  const modalDismiss = document.getElementById('modal-dismiss');
  const modalCta = document.getElementById('modal-cta');
  let lastTrigger = null;

  function closeModal() {
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    document.body.style.overflow = '';
    lastTrigger?.focus();
  }

  function openModal(caseKey, triggerEl) {
    const data = activeCases[caseKey];
    if (!modal || !data) return;
    lastTrigger = triggerEl;
    modalTag.textContent = data.tag;
    modalTitle.textContent = data.title;
    modalSummary.textContent = data.summary;
    modalSpecs.replaceChildren();
    for (const [label, value] of data.specs) {
      const wrap = document.createElement('div');
      const dt = document.createElement('dt');
      const dd = document.createElement('dd');
      dt.textContent = label;
      dd.textContent = value;
      wrap.append(dt, dd);
      modalSpecs.append(wrap);
    }
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
    modalClose?.focus() || modalPanel?.focus();
  }

  document.querySelectorAll('[data-open-case]').forEach((btn) => {
    btn.addEventListener('click', () => openModal(btn.dataset.openCase, btn));
  });

  modalClose?.addEventListener('click', closeModal);
  modalDismiss?.addEventListener('click', closeModal);
  modalCta?.addEventListener('click', () => {
    const aiServiceRadio = document.querySelector('input[name="servico"][value="Integração de IA via CLI"]');
    if (aiServiceRadio) aiServiceRadio.checked = true;
    if (modal) {
      modal.hidden = true;
      document.body.style.overflow = '';
    }
  });
  modal?.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });
  document.addEventListener('keydown', (e) => {
    if (!modal || modal.hidden) return;
    if (e.key === 'Escape') {
      closeModal();
      return;
    }
    if (e.key === 'Tab') {
      const focusables = getFocusableElements(modalPanel);
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  });

  // 6. Copy Commercial Email Button
  const copyBtn = document.getElementById('copy-email-btn');
  if (copyBtn) {
    copyBtn.addEventListener('click', async () => {
      const email = copyBtn.dataset.email || 'contato@kurologic.studio';
      try {
        await navigator.clipboard.writeText(email);
        copyBtn.textContent = 'Copiado ✓';
      } catch {
        copyBtn.textContent = email;
      }
      setTimeout(() => {
        copyBtn.textContent = 'Copiar';
      }, 2200);
    });
  }

  // 7. Commercial Briefing Form Validation + Real HTTP Submission (no silent mock)
  const form = document.getElementById('contact-form');
  const statusEl = document.getElementById('form-status');
  if (form) {
    const submitBtn = form.querySelector('button[type="submit"]');
    const defaultBtnText = submitBtn?.textContent || 'Enviar Briefing Técnico';
    let isSubmitting = false;

    const nomeInput = form.elements.namedItem('nome');
    const emailInput = form.elements.namedItem('email');
    const msgInput = form.elements.namedItem('mensagem');

    const fields = [
      { input: nomeInput, errorEl: document.getElementById('erro-nome'), key: 'nome' },
      { input: emailInput, errorEl: document.getElementById('erro-email'), key: 'email' },
      { input: msgInput, errorEl: document.getElementById('erro-mensagem'), key: 'mensagem' },
    ];

    // Clear field error smoothly as the user fixes invalid input
    for (const field of fields) {
      field.input?.addEventListener('input', () => {
        if (field.input.getAttribute('aria-invalid') === 'true') {
          const check = validateContactForm({
            nome: nomeInput?.value,
            email: emailInput?.value,
            mensagem: msgInput?.value,
          });
          const errMsg = check.errors[field.key] || '';
          if (field.errorEl) field.errorEl.textContent = errMsg;
          field.input.setAttribute('aria-invalid', String(Boolean(errMsg)));
        }
      });
    }

    function setFormStatus(state, message, mailtoUrl = null) {
      if (!statusEl) return;
      statusEl.classList.remove('is-loading', 'is-success', 'is-error');
      if (state) statusEl.classList.add(`is-${state}`);
      statusEl.replaceChildren();
      if (!message) return;

      const textNode = document.createTextNode(message);
      statusEl.append(textNode);

      if (mailtoUrl) {
        statusEl.append(document.createTextNode(' '));
        const link = document.createElement('a');
        link.href = mailtoUrl;
        link.className = 'form-status-link';
        link.textContent = 'Enviar por e-mail direto →';
        statusEl.append(link);
      }
    }

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (isSubmitting) return;

      const servico = form.querySelector('input[name="servico"]:checked')?.value || 'Site Comercial 3D';
      const payload = {
        nome: (nomeInput?.value || '').trim(),
        email: (emailInput?.value || '').trim(),
        servico,
        mensagem: (msgInput?.value || '').trim(),
      };

      const result = validateContactForm(payload);

      let firstInvalid = null;
      for (const field of fields) {
        const errMsg = result.errors[field.key] || '';
        if (field.errorEl) field.errorEl.textContent = errMsg;
        field.input?.setAttribute('aria-invalid', String(Boolean(errMsg)));
        if (errMsg && !firstInvalid) firstInvalid = field.input;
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
        submitBtn.textContent = 'Enviando briefing...';
      }
      setFormStatus('loading', 'Enviando briefing para o servidor...');

      try {
        const response = await submitBriefingFn(payload);
        if (response.ok) {
          setFormStatus('success', response.message);
          form.reset();
        } else if (response.code === 'backend_unavailable' || response.code === 'network_error') {
          setFormStatus('error', response.message, buildBriefingMailto(payload));
        } else {
          setFormStatus('error', response.message);
        }
      } finally {
        isSubmitting = false;
        form.removeAttribute('aria-busy');
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = defaultBtnText;
        }
      }
    });
  }
}
