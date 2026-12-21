# KuroLogic

![KuroLogic](docs/banner.svg)

Site institucional da KuroLogic, empresa de Ananindeua e Belém (PA) que atua com manutenção de computadores, suporte de TI e desenvolvimento de sites, sistemas e aplicativos. O atendimento para software também é remoto.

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

O GitHub Actions compila o site, executa os testes e publica exclusivamente o diretório `dist/` pelo GitHub Pages. O Pages não executa o servidor Node; nessa hospedagem, o formulário prepara uma mensagem para envio pelo aplicativo de e-mail do visitante. Para habilitar o envio direto, será preciso hospedar uma API separada e configurar `VITE_API_BASE_URL`.

O WhatsApp pode ser configurado futuramente em `VITE_WHATSAPP_NUMBER` (código do país, DDD e número).

## Equipe e contato

Leonam, João e Wagner — [KuroLogic](https://github.com/KuroLogic).

- E-mail: [kurologicpa@gmail.com](mailto:kurologicpa@gmail.com)
- Instagram: [@kurologic_](https://www.instagram.com/kurologic_/)
- Região: Ananindeua e Belém, Pará.
