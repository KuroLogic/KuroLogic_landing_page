<div align="center">

<img src="./docs/banner.svg" alt="kurologic_ — Engenharia Digital, Web 3D e Hardware" width="100%" />

<br />
<br />

[![Three.js](https://img.shields.io/badge/Three.js-0.174-7C5CFF?style=for-the-badge&logo=threedotjs&logoColor=white&labelColor=0b0a24)](https://threejs.org/)
[![Vite](https://img.shields.io/badge/Vite-6.2-3B6BFF?style=for-the-badge&logo=vite&logoColor=white&labelColor=0b0a24)](https://vite.dev/)
[![Node.js](https://img.shields.io/badge/Node.js-ESM_API-A78BFA?style=for-the-badge&logo=nodedotjs&logoColor=white&labelColor=0b0a24)](https://nodejs.org/)
[![WCAG AA+](https://img.shields.io/badge/Acessibilidade-WCAG_AA-34D399?style=for-the-badge&labelColor=0b0a24)](#identidade-visual--design-tokens)
[![Instagram](https://img.shields.io/badge/Instagram-@kurologic__-6D5BFF?style=for-the-badge&logo=instagram&logoColor=white&labelColor=0b0a24)](https://www.instagram.com/kurologic_/)

<p align="center">
  <strong>Landing page comercial oficial da <a href="https://github.com/KuroLogic">kurologic_</a></strong> — estúdio de engenharia digital, experiências 3D WebGL, software sob medida, reparo de hardware e orquestração Multi-IA via CLI.
</p>

<p align="center">
  <a href="#visão-geral">Visão Geral</a> •
  <a href="#destaques-de-engenharia">Destaques</a> •
  <a href="#frentes--portfólio">Serviços &amp; Portfólio</a> •
  <a href="#estrutura-do-repositório">Arquitetura</a> •
  <a href="#como-executar-localmente">Como Executar</a> •
  <a href="#api-de-briefings">API</a> •
  <a href="#testes-automatizados">Testes</a> •
  <a href="#equipe--contato">Equipe</a>
</p>

</div>

---

## Visão Geral

O **`kurologic-site`** foi projetado para unir estética futurista (*Deep Navy & Violet*) e engenharia rigorosa de performance e acessibilidade. A página combina um palco 3D interativo renderizado em tempo real com **Three.js** (a **60 FPS**), fallback vetorial 2D instantâneo para dispositivos restritos e um servidor **Node.js** unificado sem dependências externas para servir o build estático e registrar briefings comerciais.

---

## Destaques de Engenharia

| Pilar | Implementação Técnica |
| :--- | :--- |
| **Palco 3D WebGL + Fallback 2D** | Escultura interativa em `Three.js` carregada sob demanda (*lazy chunk* `scene3d.js` + `manualChunks.three`) com 3 modos geométricos (**Núcleo**, **Malha** e **Quântico**), HUD de coordenadas em tempo real e degradação graciosa para SVG 2D quando `prefers-reduced-motion` está ativo, WebGL falha ou o arquivo é aberto via `file://`. |
| **Acessibilidade & Design Tokens** | Sistema de tokens CSS semânticos (`tokens.css`) com contraste **WCAG AA/AAA** auditado em testes automatizados, navegação completa por teclado (`:focus-visible`, *skip link*) e modal `aria-modal` com controle de foco. |
| **Servidor Unificado Zero-Deps** | `server.mjs` escrito puramente com módulos nativos do Node.js (`node:http`, `node:fs/promises`) servindo o front-end compilado (`dist/`) e o endpoint `POST /api/briefings` com persistência em `data/briefings.jsonl`. |
| **Cliente Resiliente sem Mock Silencioso** | Submissão de briefings com tratamento explícito de `201`, erros de validação (`422`), falha de rede e fallback transparente via `mailto:contato@kurologic.studio` quando publicado em hospedagem puramente estática. |
| **Inicialização em 1 Clique (macOS)** | `AbrirSite.command` gera o build de produção caso necessário, inicia o servidor unificado em `http://127.0.0.1:4173/` e abre o navegador automaticamente. |

---

## Frentes & Portfólio

A landing page estrutura a atuação comercial da **KuroLogic** em seis frentes principais e destaca o produto autoral da equipe:

| # | Frente de Atuação | Escopo |
| :-: | :--- | :--- |
| `01` | **Desenvolvimento de Software** | Aplicações web, desktop e automações sob medida, testadas e documentadas. |
| `02` | **Reparo de Hardware** | Diagnóstico transparente em bancada, troca de componentes, limpeza técnica e upgrades. |
| `03` | **Sites & Web 3D** | Vitrines interativas com `Three.js`, fallback 2D garantido, SEO técnico e Core Web Vitals. |
| `04` | **Integração de IA via CLI** | Fluxos multiagentes colaborativos via linha de comando com revisão cruzada. |
| `05` | **Design Systems & Interfaces** | Design tokens escaláveis, componentes acessíveis (`WCAG AA`) e microinterações. |
| `06` | **Suporte & Manutenção** | Instalação, configuração, manutenção preventiva e acompanhamento técnico contínuo. |

> **Case em Destaque — [DevQuarters](https://github.com/KuroLogic/DevQuarters):** sistema autoral da KuroLogic para coordenação e integração de múltiplas inteligências artificiais operando em conjunto via linha de comando (CLI).

---

## Identidade Visual & Design Tokens

| Token CSS | Hex | Aplicação |
| :--- | :---: | :--- |
| `--kuro-bg` | `#06051A` | Plano de fundo principal (*Deep Void Navy*) |
| `--kuro-surface` | `#120F30` | Cards, painéis de telemetria e superfícies elevadas |
| `--kuro-cobalt` | `#3B6BFF` | Acento primário de gradiente (*Cobalt Pulse*) |
| `--kuro-violet` | `#6D5BFF` | Acento intermediário da assinatura `@kurologic_` |
| `--kuro-cyan` / `--kuro-lavender` | `#A78BFA` / `#C4B5FD` | Destaques interativos, bordas translúcidas e cursores |
| `--kuro-emerald` | `#34D399` | Indicadores de status ativo e disponibilidade |

- **Tipografia:** `Poppins` (títulos e *wordmark*), `Inter` (interface e leitura) e `JetBrains Mono` (HUD 3D, métricas e etiquetas técnicas).

---

## Estrutura do Repositório

```text
KuroLogic_landing_page/
├── docs/
│   └── banner.svg                # Banner vetorial oficial do repositório
├── src/
│   ├── components/
│   │   └── interactions.js       # Validação de formulário, tilt 3D, contadores, menu mobile e modal
│   ├── services/
│   │   └── api.js                # Cliente HTTP de briefings + fallback estruturado para mailto:
│   ├── styles/
│   │   ├── tokens.css            # Design tokens (paleta, tipografia, raios e curvas de transição)
│   │   └── main.css              # Layout responsivo, bento grid, HUD 3D e regras WCAG/reduced-motion
│   ├── utils/
│   │   └── webgl.js              # Detecção segura de suporte WebGL e decisão de modo 3D vs. 2D
│   ├── main.js                   # Bootstrap da interface e carregamento sob demanda da cena 3D
│   └── scene3d.js                # Escultura 3D interativa em Three.js (Núcleo, Malha e Quântico)
├── tests/
│   └── frontend.test.mjs         # Suíte automatizada com node:test (WebGL, API, HTML, CSS e WCAG)
├── .gitignore                    # Exclusão de node_modules/, dist/, data/ e arquivos temporários
├── AbrirSite.command             # Inicializador rápido em 1 clique para macOS
├── index.html                    # Estrutura semântica PT-BR + palco WebGL e fallback vetorial 2D
├── package.json                  # Metadados, scripts npm e dependências (Three.js + Vite)
├── server.mjs                    # Servidor HTTP nativo (arquivos estáticos + API POST /api/briefings)
└── vite.config.js                # Build ES2020, proxy /api e code-splitting dedicado ao Three.js
```

---

## Como Executar Localmente

### Pré-requisitos

- **Node.js** `>= 20` (suporte nativo a ES Modules e `node --test`)
- **npm** `>= 9`

### Passo a passo

```bash
# 1. Clone o repositório
git clone https://github.com/KuroLogic/KuroLogic_landing_page.git
cd KuroLogic_landing_page

# 2. Instale as dependências
npm install

# 3. Ambiente de desenvolvimento com HMR (Vite)
npm run dev
```

Para executar o **site de produção integrado à API local de briefings** (`http://127.0.0.1:4173/`):

```bash
npm start
```

> **Dica (macOS):** você também pode iniciar o build + servidor + abertura automática do navegador dando dois cliques em `AbrirSite.command` (ou executando `./AbrirSite.command` no terminal).

### Scripts Disponíveis

| Comando | Descrição |
| :--- | :--- |
| `npm run dev` | Inicia o servidor de desenvolvimento do Vite com proxy `/api` para `http://127.0.0.1:3001`. |
| `npm run build` | Gera o bundle otimizado de produção em `dist/` com chunk separado para `three`. |
| `npm run preview` | Visualiza localmente o build estático gerado pelo Vite. |
| `npm start` | Compila o projeto (`vite build`) e sobe o servidor completo (`node server.mjs`) na porta `4173`. |
| `npm test` | Executa a suíte de testes automatizados via `node --test`. |

---

## API de Briefings

O servidor `server.mjs` expõe uma rota REST enxuta para captura de leads comerciais:

### `POST /api/briefings`

```json
{
  "nome": "Marina Costa",
  "email": "marina@empresa.com",
  "servico": "Site Comercial 3D",
  "mensagem": "Precisamos de uma vitrine 3D interativa para lançamento de produto."
}
```

- **`201 Created`** — Registra o briefing com timestamp ISO em `data/briefings.jsonl` e retorna mensagem de confirmação.
- **`422 Unprocessable Entity`** — Retorna `{ "error": "..." }` caso nome, e-mail, serviço ou briefing estejam inválidos.

---

## Testes Automatizados

A suíte utiliza o *test runner* nativo do Node.js (`node:test` + `node:assert/strict`) para validar regras de negócio, acessibilidade e build sem dependências extras de teste:

```bash
npm run build && npm test
```

**Cobertura verificada:**
- Resolução do modo de renderização (`WebGL 3D` vs. `Fallback 2D` por ausência de WebGL, `prefers-reduced-motion` ou pausa manual);
- Validação client-side e server-side dos campos do formulário de contato;
- Resiliência do cliente HTTP (`201`, `404` back-end ausente, `422` validação e falha de rede);
- Integridade semântica, *skip-link*, atributos ARIA e presença do case **DevQuarters** no `index.html`;
- Cálculo matemático de luminância relativa garantindo contraste **WCAG AA (`>= 4.5:1`)** nos tokens de cor;
- Integridade do `dist/index.html` gerado para abertura limpa tanto via HTTP quanto via `file://`.

---

## Equipe & Contato

Desenvolvido em equipe pela organização **[KuroLogic](https://github.com/KuroLogic)**:

- **Membros:** [@YoshiakiTsu](https://github.com/YoshiakiTsu) · [@roninroxin](https://github.com/roninroxin) · [@JVTXR](https://github.com/JVTXR)
- **Instagram:** [@kurologic_](https://www.instagram.com/kurologic_/)
- **Contato Comercial:** [`contato@kurologic.studio`](mailto:contato@kurologic.studio)

<div align="center">
  <br />
  <sub>© 2026 <strong>kurologic_</strong> · Engenharia Digital, Software &amp; Hardware.</sub>
</div>
