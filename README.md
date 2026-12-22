# KuroLogic

![KuroLogic](docs/banner.svg)

Site institucional da KuroLogic, empresa de tecnologia com origem em Belém e Ananindeua (PA). O foco é desenvolvimento de software personalizado, sites, plataformas web, aplicativos, sistemas de gestão, inteligência artificial, automação, integração de sistemas e consultoria tecnológica, com atendimento também remoto.

## Site

[kurologic.github.io/KuroLogic_landing_page/](https://kurologic.github.io/KuroLogic_landing_page/)

A interface utiliza Vite, Three.js, JavaScript e CSS, com visualização WebGL interativa, alternativa 2D, animações adaptadas à preferência por movimento reduzido, navegação retrátil e demonstração visual de colaboração entre agentes.

## Desenvolvimento local

Requisitos: Node.js 22 e npm.

```sh
npm ci
npm run dev
```

Para executar o site com a API local:

```sh
npm start
```

A API recebe solicitações em `POST /api/briefings` e grava os dados localmente em `data/briefings.jsonl`. Não publique esses dados no repositório.

## Testes

```sh
npm run build
npm test
```

## Publicação

O GitHub Actions compila o site, executa os testes e publica exclusivamente o diretório `dist/` pelo GitHub Pages. Como o Pages não executa o servidor Node, a versão estática apresenta os canais comerciais de e-mail e Instagram, sem solicitar dados que não podem ser enviados.

O formulário permanece disponível com a API local (`npm start`) ou com uma API própria configurada em `VITE_API_BASE_URL`. Sem API, não há envio automático nem abertura automática de aplicativos de e-mail.

O WhatsApp pode ser configurado futuramente em `VITE_WHATSAPP_NUMBER` (código do país, DDD e número).

## Equipe e contato

Leonam, João e Wagner — [KuroLogic](https://github.com/KuroLogic).

- E-mail: [kurologicpa@gmail.com](mailto:kurologicpa@gmail.com)
- Instagram: [@kurologic_](https://www.instagram.com/kurologic_/)
- Região: Ananindeua e Belém, Pará.
