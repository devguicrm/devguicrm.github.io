# Portfólio de Guilherme Machado

Site pessoal com minha experiência em suporte de TI, infraestrutura, automação e desenvolvimento web, em português e inglês.

- Inglês: https://devguicrm.github.io/Portfolio/
- Português: https://devguicrm.github.io/Portfolio/pt-br.html
- Direto na apresentação: https://devguicrm.github.io/Portfolio/pt-br.html#apresentacao

## Funcionalidades

- Navbar fixa com seção ativa, barra de progresso e menu em tela cheia no celular
- Personagem da capa animado: digita, pisca, respira, segue o cursor e responde ao clique (WebGL, sem bibliotecas)
- Botão para pausar as animações, e nada se move para quem usa "reduzir movimento"
- Ações rápidas flutuantes: WhatsApp, currículo e voltar ao topo
- Modo apresentação em slides, com teclado (setas, Home, End, Esc) e toque
- Projetos com captura de tela e filtro por tipo
- Tema claro e escuro, com a escolha salva no navegador
- Troca de idioma que mantém a seção atual
- Formulário com validação e envio por e-mail ou WhatsApp
- Navegação por teclado, respeito a "reduzir movimento" e dados para buscadores e redes sociais

## Tecnologias

HTML, CSS e JavaScript, sem frameworks nem etapa de build. Fonte Red Hat (Google Fonts) e ícones [Lucide](https://lucide.dev) (licença ISC).

## Como editar

| Arquivo | Conteúdo |
| --- | --- |
| `index.html` | Página em inglês |
| `pt-br.html` | Página em português |
| `style.css` | Visual; as cores ficam no início do arquivo |
| `script.js` | Interações |
| `coder.js` | Animação do personagem da capa |
| `assets/hero-local.js` | Cópia da ilustração, usada só ao abrir a página direto do computador |
| `assets/projects/` | Capturas dos projetos (960 x 600) |

Para incluir um projeto, copie um bloco `<article class="project">` nas duas páginas, ajuste o número no botão do filtro e no topo da página. Com `data-star`, o projeto também entra na apresentação, que é montada a partir do conteúdo da página.
