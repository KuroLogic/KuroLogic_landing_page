/** Turn the existing service cards into a browsable cylindrical stage.
 * The original content remains available as a grid if JavaScript is disabled.
 */
function initServiceCylinder(reducedMotion) {
  const grid = document.querySelector('#solucoes .bento-grid');
  if (!grid || grid.closest('.kuro-cylinder')) return;
  const cards = [...grid.querySelectorAll(':scope > .card')];
  if (cards.length < 3) return;

  const shell = document.createElement('div');
  shell.className = 'kuro-cylinder';
  if (reducedMotion) shell.classList.add('kuro-cylinder-reduced');
  shell.setAttribute('role', 'region');
  shell.setAttribute('aria-roledescription', 'carrossel');
  shell.setAttribute('aria-label', 'Serviços da Kurologic');

  const stage = document.createElement('div');
  stage.className = 'kuro-cylinder-stage';
  stage.tabIndex = 0;
  stage.setAttribute('aria-label', 'Use as setas para explorar os serviços');

  grid.before(shell);
  stage.append(grid);
  shell.append(stage);
  grid.classList.add('kuro-cylinder-ring');

  const controls = document.createElement('div');
  controls.className = 'kuro-cylinder-controls';
  controls.innerHTML = `
    <button type="button" class="kuro-cylinder-arrow" data-direction="-1" aria-label="Serviço anterior">←</button>
    <div class="kuro-cylinder-center">
      <span class="kuro-cylinder-status" aria-live="polite" aria-atomic="true"></span>
      <div class="kuro-cylinder-dots" aria-label="Escolher serviço" role="group"></div>
    </div>
    <button type="button" class="kuro-cylinder-arrow" data-direction="1" aria-label="Próximo serviço">→</button>
  `;
  shell.append(controls);

  const status = controls.querySelector('.kuro-cylinder-status');
  const dots = controls.querySelector('.kuro-cylinder-dots');
  const step = 360 / cards.length;
  let position = 0;
  let current = 0;

  const titles = cards.map((card, index) => {
    const title = card.querySelector('h3')?.textContent.trim() || `Serviço ${index + 1}`;
    // Cylinder geometry replaces the standalone hover tilts.
    card.removeAttribute('data-tilt');
    card.classList.remove('tilt-card');
    card.style.setProperty('--kuro-cylinder-angle', `${index * step}deg`);
    card.setAttribute('aria-roledescription', 'slide');
    card.setAttribute('aria-label', `${index + 1} de ${cards.length}`);
    return title;
  });

  function show(next) {
    position = next;
    current = ((position % cards.length) + cards.length) % cards.length;
    grid.style.setProperty('--kuro-cylinder-rotation', `${-position * step}deg`);

    cards.forEach((card, index) => {
      const selected = index === current;
      card.classList.toggle('is-current', selected);
      card.setAttribute('aria-hidden', String(!selected));
      card.querySelectorAll('a, button').forEach((control) => {
        control.tabIndex = selected ? 0 : -1;
      });
    });
    [...dots.children].forEach((dot, index) => {
      if (index === current) dot.setAttribute('aria-current', 'true');
      else dot.removeAttribute('aria-current');
    });
    status.textContent = `${String(current + 1).padStart(2, '0')} / ${String(cards.length).padStart(2, '0')} — ${titles[current]}`;
  }

  function goTo(index) {
    // Take the shortest route around the circular sequence.
    let delta = index - current;
    if (delta > cards.length / 2) delta -= cards.length;
    else if (delta < -cards.length / 2) delta += cards.length;
    show(position + delta);
  }

  titles.forEach((title, index) => {
    const dot = document.createElement('button');
    dot.type = 'button';
    dot.className = 'kuro-cylinder-dot';
    dot.setAttribute('aria-label', title);
    dot.addEventListener('click', () => goTo(index));
    dots.append(dot);
  });

  controls.querySelectorAll('[data-direction]').forEach((button) => {
    button.addEventListener('click', () => show(position + Number(button.dataset.direction)));
  });

  shell.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      show(position - 1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      show(position + 1);
    } else if (event.key === 'Home') {
      event.preventDefault();
      goTo(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      goTo(cards.length - 1);
    }
  });

  let start = null;
  let lastSwipe = 0;
  stage.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    start = { x: event.clientX, y: event.clientY };
  });
  stage.addEventListener('pointercancel', () => { start = null; });
  stage.addEventListener('pointerleave', () => { start = null; });
  stage.addEventListener('pointerup', (event) => {
    if (!start) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    start = null;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.3) {
      lastSwipe = Date.now();
      show(position + (dx < 0 ? 1 : -1));
    }
  });
  stage.addEventListener('click', (event) => {
    if (Date.now() - lastSwipe < 300) return;
    const index = cards.indexOf(event.target.closest('.card'));
    if (index >= 0 && index !== current) goTo(index);
  });

  show(0);
}

const PRODUCT_FLIPS = {
  devquarters: {
    title: 'DevQuarters',
    subtitle: 'Agentes de IA colaborando via CLI',
    steps: ['Planejar', 'Programar', 'Revisar'],
  },
  kora: {
    title: 'Kora',
    subtitle: 'Gestão modular para padarias e restaurantes',
    steps: ['Estoque', 'Produção', 'PDV e Caixa'],
  },
  'arquibancada-3d': {
    title: 'Arquibancada 3D',
    subtitle: 'Exploração 3D de estádio e escolha de setores',
    steps: ['Explorar 3D', 'Ver do setor', 'Escolher setor'],
    gallery: [
      {
        src: './arquibancada-3d-cativas-dia.jpg',
        label: 'Cadeiras Cativas · Dia',
        alt: 'Vista do setor Cadeiras Cativas no modo dia no Arquibancada 3D.',
      },
      {
        src: './arquibancada-3d-central-noite.jpg',
        label: 'Arquibancada Central · Noite',
        alt: 'Vista do setor Arquibancada Central no modo noite no Arquibancada 3D.',
      },
      {
        src: './arquibancada-3d-aerea-noite.jpg',
        label: 'Vista Aérea · Noite',
        alt: 'Vista aérea noturna do Estádio Banpará Curuzu em 3D.',
      },
    ],
  },
  'theatro-da-paz-3d': {
    title: 'Theatro da Paz 3D',
    subtitle: '749 lugares, da plateia ao paraíso em 3D',
    steps: ['Fachada 3D', 'Escolher setor', 'Ver do palco'],
    gallery: [
      {
        src: './theatro-da-paz-sala.jpg',
        label: 'Sala 3D · Setores',
        alt: 'Vista superior da sala do Theatro da Paz em 3D com a lista de setores.',
      },
      {
        src: './theatro-da-paz-plateia.jpg',
        label: 'Plateia A11 · Palco',
        alt: 'Vista real do palco a partir da poltrona A11 na Plateia do Theatro da Paz em 3D.',
      },
      {
        src: './theatro-da-paz-3d.jpg',
        label: 'Fachada 3D · Dia',
        alt: 'Fachada tridimensional do Theatro da Paz em modo dia.',
      },
    ],
  },
};

/** Flip each portfolio project visual without changing the existing case body or modal. */
function initProductFlip(reducedMotion) {
  const cards = [...document.querySelectorAll('#portfolio .case-card')];
  cards.forEach((card, index) => {
    const visual = card.querySelector('.case-visual');
    if (!visual || visual.classList.contains('kuro-product-flip')) return;

    const frame = card.querySelector('.portfolio-frame');
    const slot = frame?.dataset.mediaSlot || `case-${index + 1}`;
    const heading = card.querySelector('.case-content h3')?.textContent.trim() || 'Projeto';
    const meta = PRODUCT_FLIPS[slot] || {
      title: heading,
      subtitle: frame?.querySelector('figcaption')?.textContent.trim() || '',
      steps: [],
    };

    const rotor = document.createElement('div');
    rotor.className = 'kuro-product-rotor';
    const front = document.createElement('div');
    front.className = 'kuro-product-face kuro-product-front';
    front.setAttribute('aria-hidden', 'false');
    front.append(...visual.children);

    const back = document.createElement('div');
    back.className = 'kuro-product-face kuro-product-back';
    back.id = `${slot}-product-back`;
    back.setAttribute('aria-hidden', 'true');
    const pipelineHtml = meta.steps.length
      ? `<ol class="kuro-product-pipeline">${meta.steps.map((step) => `<li>${step}</li>`).join('')}</ol>`
      : '';
    const hasGallery = Array.isArray(meta.gallery) && meta.gallery.length > 0;
    const galleryHtml = hasGallery
      ? `
        <div class="kuro-product-gallery" aria-label="Outras capturas de ${meta.title}">
          <div class="kuro-product-gallery-stage" tabindex="0">
            <img src="${meta.gallery[0].src}" alt="${meta.gallery[0].alt}" loading="lazy" decoding="async" />
            <span class="kuro-product-gallery-label">${meta.gallery[0].label}</span>
          </div>
          <div class="kuro-product-gallery-thumbs" role="group" aria-label="Selecionar captura de ${meta.title}">
            ${meta.gallery
              .map(
                (item, idx) => `
                  <button type="button" class="kuro-product-thumb${idx === 0 ? ' is-active' : ''}" data-gallery-index="${idx}" aria-label="Ver ${item.label}" aria-pressed="${idx === 0 ? 'true' : 'false'}">
                    <img src="${item.src}" alt="" loading="lazy" decoding="async" />
                  </button>`
              )
              .join('')}
          </div>
        </div>`
      : '';
    back.innerHTML = `
      <div class="kuro-product-back-inner${hasGallery ? ' has-gallery' : ''}">
        <p class="kuro-product-back-title">${meta.title}</p>
        <p class="kuro-product-back-subtitle">${meta.subtitle}</p>
        ${pipelineHtml}
        ${galleryHtml}
      </div>
    `;

    if (hasGallery) {
      back.inert = true;
      const stageImg = back.querySelector('.kuro-product-gallery-stage img');
      const stageLabel = back.querySelector('.kuro-product-gallery-label');
      const thumbs = [...back.querySelectorAll('.kuro-product-thumb')];
      thumbs.forEach((btn) => {
        btn.addEventListener('click', (event) => {
          event.stopPropagation();
          const item = meta.gallery[Number(btn.dataset.galleryIndex)];
          if (!item) return;
          stageImg.src = item.src;
          stageImg.alt = item.alt;
          stageLabel.textContent = item.label;
          thumbs.forEach((other) => {
            const active = other === btn;
            other.classList.toggle('is-active', active);
            other.setAttribute('aria-pressed', String(active));
          });
        });
      });
    }

    rotor.append(front, back);
    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'kuro-product-toggle';
    toggle.setAttribute('aria-label', `Girar visualização do ${meta.title}`);
    toggle.setAttribute('aria-pressed', 'false');
    toggle.setAttribute('aria-controls', back.id);
    toggle.innerHTML = '<span aria-hidden="true">↻</span><span class="kuro-product-toggle-caption">Girar</span>';

    visual.removeAttribute('aria-hidden');
    visual.classList.add('kuro-product-flip');
    if (hasGallery) visual.classList.add('has-gallery-flip');
    if (reducedMotion) visual.classList.add('kuro-product-reduced');
    visual.append(rotor, toggle);

    toggle.addEventListener('click', () => {
      const flipped = visual.classList.toggle('is-flipped');
      toggle.setAttribute('aria-pressed', String(flipped));
      front.setAttribute('aria-hidden', String(flipped));
      back.setAttribute('aria-hidden', String(!flipped));
      if (hasGallery) back.inert = !flipped;
      toggle.querySelector('.kuro-product-toggle-caption').textContent = flipped ? 'Voltar' : 'Girar';
    });
  });
}

export function initShowcase({ reducedMotion = false } = {}) {
  initServiceCylinder(reducedMotion);
  initProductFlip(reducedMotion);
}
