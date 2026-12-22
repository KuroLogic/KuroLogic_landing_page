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

O GitHub Actions compila o site, executa os testes e publica exclusivamente o diretório `dist/` pelo GitHub Pages. O Pages não executa o servidor Node; o formulário envia as solicitações em segundo plano via Web3Forms, sem abrir o aplicativo de e-mail do visitante.

### Ativar o formulário de contato

1. Crie um formulário em [Web3Forms](https://web3forms.com/) para `kurologicpa@gmail.com` e confirme o e-mail comercial. Copie o identificador público (Access Key) do formulário, não senhas ou credenciais de conta.
2. No repositório, acesse **Settings → Secrets and variables → Actions → Variables** e adicione `WEB3FORMS_ACCESS_KEY` com esse identificador público.
3. Execute o workflow de publicação novamente. Faça um envio de teste e confirme a chegada à caixa de entrada comercial (verifique também Spam).

Para testar com Vite, configure `VITE_WEB3FORMS_ACCESS_KEY` em `.env.local`. O formulário mostra sucesso somente após uma resposta positiva do serviço; falhas preservam os campos e não redirecionam. Sem uma chave e sem API, a versão estática informa que o envio está indisponível. Se uma API própria for hospedada posteriormente, `VITE_API_BASE_URL` tem prioridade.

O Web3Forms processa as informações enviadas pelo visitante. Configure o menor prazo de retenção necessário no painel do serviço e monitore limites e spam. O site não usa senhas de e-mail no código.

O WhatsApp pode ser configurado futuramente em `VITE_WHATSAPP_NUMBER` (código do país, DDD e número).

## Equipe e contato

Leonam, João e Wagner — [KuroLogic](https://github.com/KuroLogic).

- E-mail: [kurologicpa@gmail.com](mailto:kurologicpa@gmail.com)
- Instagram: [@kurologic_](https://www.instagram.com/kurologic_/)
- Região: Ananindeua e Belém, Pará.
