# Pinyin — Entrada do front-end

Documento 2 de 2 · Proposta para revisão

Complementa o [BACKEND.md](https://github.com/FagnerRumenigg/PinyinBackend/blob/main/docs/BACKEND.md). O produto é um app desktop Windows de acervo pessoal para livros, HQs e mangás. Consultar o acervo, cadastrar manualmente e organizar exemplares funciona offline. A consulta opcional ao catálogo externo depende de internet. As telas aprovadas estão em [telas/](telas/). **Pinyin** é o nome do projeto; na interface o aplicativo se chama **Biblioteca**. **Quando este documento e as telas divergirem, valem as telas.**

## Stack proposta

| Área | Escolha | Motivo |
|---|---|---|
| Desktop | Electron | Usa Chromium para a interface e tem um processo principal que pode supervisionar os processos locais. Permite usar a stack web na interface. O custo de distribuição e memória será medido no Windows. [1] |
| Interface | Vue 3 + TypeScript | Componentes reutilizáveis (Composition API) e tipagem para formulários, estados de tela e respostas da API. |
| Build da interface | Vite + npm com lockfile | Desenvolvimento no navegador e build estático do renderer. Fixar a versão do Node usada no desenvolvimento e na CI de acordo com os requisitos das ferramentas. [2] |
| Estilo | CSS com escopo por componente e variáveis CSS | Os temas trocam apenas as variáveis. |
| Navegação e dados | Vue Router, fetch tipado e estado local | Rotas para as áreas principais, cliente HTTP centralizado e estado de formulário próximo dos componentes. Avaliar Pinia ou TanStack Query quando houver necessidade concreta. |
| Testes | Vitest, Vue Test Utils e Playwright | Testar componentes e fluxos no navegador. A automação específica do Electron pelo Playwright é experimental. Usá-la para smoke tests se for estável e verificar o instalador no Windows. [3] |
| Empacotamento | Avaliar Electron Forge na prova de distribuição | Começar com Vite para compilar a interface separadamente. A integração via plugin Vite do Forge está documentada como experimental. [4] |

Electron é o ponto de partida. Tauri entra na comparação caso tamanho do instalador ou consumo de memória se torne um problema medido. No Windows, Tauri usa WebView2 e adiciona requisitos de ferramentas nativas ao desenvolvimento. [5]

## Arquitetura

Em camadas, com a mesma lógica do back-end:

```text
view ──► composable ──► api ──► back-end
  └──► components
```

| Pasta em `src` | Responsabilidade | Equivalente no back-end |
|---|---|---|
| `views` | Uma por tela: monta a página e reage ao usuário. | `controller` |
| `components` | Peças reutilizáveis, como capa, botão e menu. | — |
| `composables` | Lógica das telas: carregar, salvar e tratar erros. | `service` |
| `api` | Única parte que fala com o back-end. | `repository` |
| `types` | Formato dos dados que vão e voltam. | `dto` |
| `router` | Qual URL abre qual tela. | `config` |
| `assets` | Temas, fontes e ícones. | — |

Regras:

- Componentes não chamam o back-end direto; passam por composable e `api`.
- Código em inglês e textos da interface em português.
- Componentes pequenos, com uma responsabilidade, em `<script setup>` com TypeScript e estilo `scoped`.
- CSS próprio, com as paletas em variáveis; sem biblioteca de componentes.
- Sem estado global (Pinia) até haver necessidade.
- Testes com Vitest e Vue Test Utils; ESLint e Prettier padronizam o código.

O navegador não conhece o token da API. No desenvolvimento, o proxy do Vite o acrescenta, lendo um `.env` sem valores padrão. No app instalado, o processo principal do Electron faz esse papel, e só a pasta `api` muda.

## Integração local e ordem de trabalho

1. **IntelliJ primeiro.** Subir Spring Boot no IntelliJ com perfil dev e um banco SQLite local. Rodar o front com Vite no navegador. Um proxy exclusivo de desenvolvimento encaminha a API ao Spring Boot em loopback. Validar o fluxo real de cadastrar só com título, listar, buscar e abrir o exemplar.
2. **Janela desktop.** Carregar o mesmo renderer em Electron e testar seleção de arquivo, teclado e temas. Enquanto o empacotamento estiver em prova, o back-end pode continuar iniciado pelo IntelliJ.
3. **Instalação Windows.** Com o primeiro fluxo integrado funcionando, validar cedo o pacote em Windows limpo. Em produção, o processo principal do Electron inicia o Java, espera a confirmação de prontidão após as migrações e gerencia o encerramento. A instalação precisa funcionar offline e preservar o diretório de dados em atualizações.
4. **Demais fluxos.** Integrar coleções, empréstimos, desejos e histórico do acervo.

No pacote, o renderer carrega recursos locais. O processo principal conhece a porta e o token de sessão da API e faz as chamadas autenticadas ao Spring Boot. O preload expõe operações de domínio restritas e valida as entradas no IPC. Manter isolamento de contexto, sandbox e integração Node desativada no renderer. Evitar expor IPC genérico, acesso arbitrário ao disco ou credenciais do banco. O banco SQLite é acessado somente pelo Spring Boot. [1][6]

O cliente da interface deve lidar com inicialização, serviço local indisponível e falha do catálogo como estados distintos. Manter dados do formulário em falhas recuperáveis. Bloquear o botão durante o envio e aguardar a resposta da API antes de confirmar empréstimo, aquisição, remoção ou movimentação. O back-end garante as transações e a proteção contra reenvios.

## UX e telas de referência

| Área | Comportamento |
|---|---|
| Minha biblioteca | Tela inicial. Alternar **Estante** (capas de frente sobre prateleiras, com divisores para séries) e **Lista** (filtros por coleção e situação e ordenação). Nenhuma listagem cresce sem fim: capas, listas e coleções vêm em páginas numeradas, e as listas suspensas de estantes e de coleções trazem a próxima página pela opção “Mais…”. Estado vazio convida ao primeiro cadastro. |
| Navegação | Minha biblioteca, Coleções, Quero comprar, Emprestados, Histórico do acervo e Configurações. Busca por título ou ISBN e ação Adicionar no topo. |
| Cadastro | Cadastro manual ou busca no catálogo, com revisão antes de adicionar. Só título obrigatório; detalhes opcionais recolhidos. “Adicionar e cadastrar outro” para cadastros em sequência. |
| Detalhes | Ficha em forma de livro aberto: capa à esquerda; dados da edição, série, coleções e observações à direita. Ações: Emprestar, Editar e Remover do acervo. |
| Estante | Modo Estante de Minha biblioteca: cada estante é um móvel com todas as prateleiras empilhadas e visíveis, e arrastar para os lados (ou setas e bolinhas) passa para a outra estante. O último slide, “Sem estante”, reúne os livros ainda não colocados, em páginas de 24. Os livros de uma estante vêm todos juntos, para desenhar e arrastar no móvel, mas só quando ela aparece na tela. Criar, renomear e excluir estantes; “Adicionar prateleira” abaixo do móvel; a faixa acima de cada prateleira mostra quantos livros ela tem e o menu “…”, que adiciona livros ou a remove (a última não pode ser removida). O botão direito num livro (ou Shift + F10) abre as opções: abrir detalhes, emprestar ou registrar devolução, editar, mover para outra prateleira ou estante, tirar da estante e remover do acervo; o botão vermelho sob o livro levantado também o tira da estante. Os livros ficam de frente, em pé mostrando a lombada (desenhada com a cor do livro, o título e o volume; a altura muda pelo tipo: mangá menor, HQ maior) ou deitados em pilhas, e o app lembra a escolha. Nas pilhas, o primeiro da ordem fica no topo, não há limite por pilha e a prateleira cresce para caber a mais alta; soltar um livro ao lado das pilhas cria outra, e o menu do botão direito começa uma pilha no livro ou a junta com a da esquerda. “Organizar automaticamente” dá uma pilha a cada série. A prateleira não tem limite de livros: ao passar da largura, rola para o lado. Um livro fica em uma única estante. Onde se marcam vários exemplares (colocar na estante, adicionar e retirar de coleção), a contagem e o botão de salvar ficam presos no topo da janela, os livros vêm em páginas de 24 (o que foi marcado continua marcado ao trocar de página) e dá para marcar todos os da busca, uma série inteira ou tudo de um autor, na ordem de série e volume, sem carregar os dados dos livros. Os livros são arrastados com o mouse para outro lugar da prateleira ou para outra prateleira do mesmo móvel (ou movidos com Alt + ← / →, e ↑ / ↓ nas pilhas); ao arrastar perto do topo ou do fim da janela, a tela rola junto; “Organizar automaticamente” ordena por série, volume e título, mantendo a quantidade de cada prateleira. Com uma busca, a estante mostra os livros encontrados. |
| Coleções | Criar, editar, pesquisar, adicionar e retirar exemplares, com as coleções e os exemplares de cada uma em páginas. Um exemplar pode estar em várias. O seletor segue a [especificação](Especificacao-seletor-de-colecoes.md). |
| Emprestados | Abas Em aberto e Histórico. “Para quem” tem autocomplete e aceita um nome novo. |
| Quero comprar | Abas **Pendentes**, Realizados e Desistidos. “Já adquiri” cria o exemplar e atualiza o desejo. |
| Histórico do acervo | Exemplares que saíram, com data e motivo, e opção de restaurar. |
| Configurações | Tema **Sistema** (padrão, segue o Windows), **Claro** ou **Escuro**, salvo localmente. **Tons de capa**: marcam-se os tons de uma paleta legível com texto claro, usados nas capas e lombadas sem imagem dos livros novos; os já cadastrados só mudam ao confirmar “Aplicar nos livros já cadastrados”. **Animações**: uma chave para cada uma (troca de tela; livro novo, que desce de frente, desliza entre as lombadas ou cai na pilha; abrir o livro, que é puxado do lugar, vira e abre as páginas; carimbo “Emprestado” na capa; tirar da estante, em que o livro sobe, é puxado ou desliza conforme o modo e os outros fecham o espaço; saída do acervo, em que o livro tomba e cai); com as animações do Windows desligadas, todas ficam desligadas. [Desenho](desenhos/telas-novas.html). |
| Erros e sem resultados | Distinguir catálogo indisponível, serviço local indisponível e busca sem resultados. [Desenhos](desenhos/telas-novas.html). |

As capas aparecem de frente, sem títulos abaixo das prateleiras. A capa de fallback exibe título, autor e editora quando disponíveis, com cor estável entre sessões. Mostrar **Único** para obra avulsa e omitir o volume quando não informado. Distinguir edição e exemplar, inclusive na confirmação de cadastrar outra cópia.

## Acessibilidade

Fechar diálogos com Escape e devolver o foco à origem. Validar janelas menores, redimensionamento e escalas de tela do Windows. Os estados de seleção usam indicadores além da cor. Fontes, texturas e ícones devem estar no pacote para uso offline.

## Depois do MVP

- Gestão de estantes, itens “Sem estante”, lombadas e arraste na prateleira.
- Animação do livro saindo da estante e abrindo a ficha, respeitando a preferência de movimento reduzido.
- Cadastro assistido por foto.
- Campos Estado, Localização e Preço, e ordenação manual de coleções.

## Critérios do primeiro fluxo integrado

- Salvar um exemplar só com título e localizá-lo por busca e pela lista.
- Abrir e fechar a ficha com mouse e teclado.
- Seguir o tema do Windows, permitir trocar em Configurações e reabrir o app com a escolha salva.
- Mostrar falhas da API local sem perder o formulário.
- Executar no navegador com o Spring Boot iniciado no IntelliJ. Depois, repetir o fluxo no pacote de teste do Windows sem dependências pré-instaladas.

A tecnologia do instalador e a integração com o processo Java são decisões a validar na prática. A stack é uma proposta de entrada para implementação futura.

## Referências

1. [Electron — modelo de processos](https://www.electronjs.org/docs/latest/tutorial/process-model)
2. [Vite — guia](https://vite.dev/guide/)
3. [Playwright — suporte a Electron](https://playwright.dev/docs/api/class-electron)
4. [Electron Forge — plugin Vite](https://www.electronforge.io/config/plugins/vite)
5. [Tauri — pré-requisitos](https://tauri.app/start/prerequisites/)
6. [Electron — isolamento de contexto](https://www.electronjs.org/docs/latest/tutorial/context-isolation/)
7. [MDN — preferência de movimento reduzido](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/%40media/prefers-reduced-motion)

