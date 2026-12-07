# Minha biblioteca — Entrada do front-end

Documento 2 de 2 · Proposta para revisão

Complementa o [BACKEND.md](https://chatgpt.com/library?file_id=libfile_cbb34bb8b54c81919dd10a8e9c73f01d&account_id=personal). O produto é um app desktop Windows de acervo pessoal para livros, HQs e mangás. Consultar o acervo, cadastrar manualmente e organizar exemplares funciona offline. A consulta opcional ao catálogo externo depende de internet.

## Stack proposta

| Área | Escolha | Motivo |
|---|---|---|
| Desktop | Electron | Usa Chromium para a interface e tem um processo principal que pode supervisionar os processos locais. Permite reaproveitar a stack web para a estante e as animações. O custo de distribuição e memória será medido no Windows. [1] |
| Interface | React + TypeScript | Componentes reutilizáveis e tipagem para formulários, estados de tela e respostas da API. |
| Build da interface | Vite + npm com lockfile | Desenvolvimento no navegador e build estático do renderer. Fixar a versão do Node usada no desenvolvimento e na CI de acordo com os requisitos das ferramentas. [2] |
| Estilo e animação | CSS Modules, variáveis CSS e transforms 3D | Temas e animação da estante com recursos da plataforma. Avaliar biblioteca de animação depois do protótipo, caso a trajetória e o retorno ao ponto de origem precisem de coordenação adicional. |
| Navegação e dados | React Router, fetch tipado e estado local | Rotas para as áreas principais, cliente HTTP centralizado e estado de formulário próximo dos componentes. Avaliar TanStack Query quando houver necessidade concreta de cache e invalidação entre telas. |
| Testes | Vitest, Testing Library e Playwright | Testar componentes e fluxos no navegador. A automação específica do Electron pelo Playwright é experimental. Usá-la para smoke tests se for estável e verificar o instalador no Windows. [3] |
| Empacotamento | Avaliar Electron Forge na prova de distribuição | Começar com Vite para compilar a interface separadamente. A integração via plugin Vite do Forge está documentada como experimental. [4] |

Electron é o ponto de partida. Tauri entra na comparação caso tamanho do instalador ou consumo de memória se torne um problema medido. No Windows, Tauri usa WebView2 e adiciona requisitos de ferramentas nativas ao desenvolvimento. [5]

## Integração local e ordem de trabalho

1. **IntelliJ primeiro.** Subir Spring Boot no IntelliJ com perfil dev e PostgreSQL local. Rodar o front com Vite no navegador. Um proxy exclusivo de desenvolvimento encaminha a API ao Spring Boot em loopback. Validar o fluxo real de cadastrar só com título, listar, buscar e abrir o exemplar.
2. **Janela desktop.** Carregar o mesmo renderer em Electron e testar seleção de arquivo, teclado, temas e animação. Enquanto o empacotamento estiver em prova, o back-end pode continuar iniciado pelo IntelliJ.
3. **Instalação Windows.** Com o primeiro fluxo integrado funcionando, validar cedo o pacote em Windows limpo. Em produção, o processo principal do Electron inicia PostgreSQL e Java, espera a confirmação de prontidão após as migrações e gerencia o encerramento. A instalação precisa funcionar offline e preservar o diretório de dados em atualizações.
4. **Demais fluxos.** Integrar estantes, coleções, empréstimos, desejos e o cadastro assistido por foto. A disponibilidade de sugestões por foto depende do teste de OCR indicado no documento de back-end. A revisão e o preenchimento manual continuam disponíveis.

No pacote, o renderer carrega recursos locais. O processo principal conhece a porta e o token de sessão da API e faz as chamadas autenticadas ao Spring Boot. O preload expõe operações de domínio restritas e valida as entradas no IPC. Manter isolamento de contexto, sandbox e integração Node desativada no renderer. Evitar expor IPC genérico, acesso arbitrário ao disco ou credenciais do banco. O PostgreSQL é acessado pelo Spring Boot. [1][6]

O cliente da interface deve lidar com inicialização, serviço local indisponível e falha do catálogo como estados distintos. Manter dados do formulário em falhas recuperáveis. Bloquear o botão durante o envio e aguardar a resposta da API antes de confirmar empréstimo, aquisição, remoção ou movimentação. O back-end garante as transações e a proteção contra reenvios.

## UX e telas de referência

| Área | Comportamento |
|---|---|
| Minha biblioteca v4 | Estante visual como tela inicial. Alternar Estantes e Lista, gerenciar estantes e descobrir os itens Sem estante. Histórico do acervo acessível pela lista. |
| Navegação | Minha biblioteca, Coleções, Emprestados, Quero comprar e Configurações. Busca global por título ou ISBN e ação Adicionar exemplar no topo. |
| Cadastro | Catálogo, manual e foto. Só título obrigatório. Detalhes opcionais recolhidos. Reaproveitar título ou ISBN pesquisado ao cair no cadastro manual. Distinguir catálogo indisponível de busca sem resultados. |
| Foto | Prévia local, revisão editável das sugestões e confirmação dos itens marcados. Se a identificação falhar, trocar foto ou preencher à mão. |
| Detalhes | Ficha em forma de livro aberto. Arte à esquerda, dados da edição, série, coleções e observações à direita. Editar exemplar abre o mesmo formulário acessível pela lombada. |
| Estantes e coleções | A estante é a localização do exemplar. Uma coleção agrupa exemplares sem alterar a localização. Série identifica o agrupamento editorial. Para reduzir uma estante ocupada, escolher destino para os itens afetados. Excluir estante ou retirar exemplar dela mantém os itens no acervo. |
| Emprestados | Separar ativos e histórico. Para quem tem autocomplete e aceita um nome novo. A saída do acervo de uma cópia emprestada exige encerrar o empréstimo com o desfecho real. |
| Quero comprar | Abas Ativos, Realizados e Desistidos. Confirmar aquisição cria o exemplar e atualiza o desejo. |
| Aparência | Selecionar White ou Black em Configurações aplica e salva a preferência localmente. Os temas compartilham componentes e estrutura. |

A estante mantém as lombadas orientadas de forma consistente, com divisores para os agrupamentos e sem títulos abaixo da prateleira. Usar arte quando disponível. A capa de fallback exibe título, autor e editora quando disponíveis, com cor estável entre sessões. Mostrar **Único** para obra avulsa e omitir o volume quando desconhecido. Distinguir edição e exemplar, inclusive na confirmação de cadastrar outra cópia.

## Animação e acessibilidade

Prototipar uma prateleira com poucos exemplares em HTML/CSS. A partir da posição da lombada, o livro avança, gira para mostrar a capa e abre a ficha. A ficha deve ser conteúdo HTML legível, com foco no diálogo, botão de fechar e suporte a Escape. Ao fechar, devolver o foco à lombada original. Se a preferência de movimento reduzido estiver ativa, abrir a mesma ficha diretamente. [7]

Validar janelas menores, redimensionamento e escalas de tela do Windows. O arraste na prateleira tem alternativa por botões. Os estados de seleção usam indicadores além da cor. Fontes, texturas e ícones devem estar disponíveis no pacote para uso offline. Medir fluidez com uma estante cheia e validar se a textura e a quantidade de elementos precisam de simplificação.

## Critérios do primeiro fluxo integrado

- Salvar um exemplar só com título e localizá-lo por busca e pela lista.
- Abrir e fechar a ficha com mouse e teclado, restaurando o foco.
- Alternar White e Black e reabrir o app com a escolha salva.
- Mostrar falhas da API local sem perder o formulário.
- Executar no navegador com o Spring Boot iniciado no IntelliJ. Depois, repetir o fluxo no pacote de teste do Windows sem dependências pré-instaladas.

A tecnologia do instalador, o desempenho da estante animada e a integração com os processos Java e PostgreSQL são decisões a validar na prática. A stack é uma proposta de entrada para implementação futura.

## Referências

1. [Electron — modelo de processos](https://www.electronjs.org/docs/latest/tutorial/process-model)
2. [Vite — guia](https://vite.dev/guide/)
3. [Playwright — suporte a Electron](https://playwright.dev/docs/api/class-electron)
4. [Electron Forge — plugin Vite](https://www.electronforge.io/config/plugins/vite)
5. [Tauri — pré-requisitos](https://tauri.app/start/prerequisites/)
6. [Electron — isolamento de contexto](https://www.electronjs.org/docs/latest/tutorial/context-isolation/)
7. [MDN — preferência de movimento reduzido](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/%40media/prefers-reduced-motion)

