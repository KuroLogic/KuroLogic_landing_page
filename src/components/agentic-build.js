/**
 * A self-contained, local demonstration of the agentic build workflow.
 * It does not make requests to an AI provider or claim to execute real builds.
 */
export function initAgenticBuild({ reducedMotion = false } = {}) {
  const process = document.querySelector('#processo .container');
  if (!process || process.querySelector('.agentic-build')) return;

  const phases = [
    { label: 'Planejamento', action: 'Escopo e estratégia definidos.' },
    { label: 'Implementação', action: 'Interface e componentes montados.' },
    { label: 'Revisão', action: 'Validação e acabamento concluídos.' },
  ];
  const panel = document.createElement('div');
  panel.className = 'agentic-build';
  panel.innerHTML = `
    <div class="agentic-description">
      <span class="agentic-kicker mono">AGENTIC BUILD</span>
      <h3>Três agentes. Um fluxo de trabalho.</h3>
      <p>Veja uma demonstração visual da colaboração entre agentes especializados, do planejamento à revisão.</p>
    </div>
    <div class="agentic-console" aria-label="Demonstração de construção colaborativa">
      <div class="agentic-console-top">
        <span class="agentic-indicator" aria-hidden="true"></span>
        <span>kurologic_ / build</span>
        <span class="agentic-mode">SIMULAÇÃO</span>
      </div>
      <ol class="agentic-agents">
        ${phases.map((phase, i) => `
          <li class="agentic-agent" data-state="idle">
            <span class="agentic-node" aria-hidden="true"><span>0${i + 1}</span></span>
            <span class="agentic-role">${phase.label}</span>
            <span class="agentic-state">Aguardando</span>
          </li>
        `).join('')}
      </ol>
      <div class="agentic-progress" role="progressbar" aria-label="Progresso da demonstração" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">
        <span></span>
      </div>
      <p class="agentic-log mono" role="status" aria-live="polite">Aguardando início da demonstração.</p>
    </div>
  `;
  process.append(panel);

  const nodes = [...panel.querySelectorAll('.agentic-agent')];
  const status = panel.querySelector('.agentic-log');
  const progress = panel.querySelector('.agentic-progress');
  let started = false;
  function showPhase(completed, running) {
    nodes.forEach((node, i) => {
      const state = i < completed ? 'done' : running && i === completed ? 'active' : 'idle';
      node.dataset.state = state;
      node.querySelector('.agentic-state').textContent =
        state === 'done' ? 'Concluído' : state === 'active' ? 'Em execução' : 'Aguardando';
    });
    const percent = Math.round((completed / phases.length) * 100);
    progress.setAttribute('aria-valuenow', String(percent));
    progress.style.setProperty('--agentic-progress', percent + '%');
  }

  function start() {
    if (started) return;
    started = true;
    let completed = 0;
    showPhase(completed, true);
    status.textContent = 'Planejamento em execução…';

    function advance() {
      completed += 1;
      showPhase(completed, completed < phases.length);
      status.textContent = phases[completed - 1].action;
      if (completed < phases.length) setTimeout(advance, 950);
    }
    if (reducedMotion) {
      completed = phases.length - 1;
      advance();
    } else {
      setTimeout(advance, 950);
    }
  }

  // Play once as soon as the demonstration itself enters the viewport.
  // Observing the panel, rather than the whole process section, keeps the
  // animation from completing before readers have scrolled to it.
  if (typeof IntersectionObserver !== 'undefined') {
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        observer.disconnect();
        start();
      }
    }, { threshold: 0.15 });
    observer.observe(panel);
  } else {
    start();
  }
}
