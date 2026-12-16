# Do Electron para o Tauri

Começou como avaliação ([issue #77](https://github.com/FagnerRumenigg/PinyinFrontend/issues/77)). A troca foi decidida em dezembro de 2026, quando só uma pessoa tinha o app instalado, e feita nas issues #101, #102 e #103.

## Tamanho

O Tauri usa o WebView2, o navegador que o Windows 11 já traz, em vez de levar um Chromium junto.

| | Download | Instalado |
|---|---|---|
| 8.0.0, com Electron | 198 MB | cerca de 425 MB |
| Electron, depois da #76 | 167 MB | 424 MB |
| Tauri | 66 MB | cerca de 140 MB |

O que sobra é quase todo o back-end: o jar e o Java que vai junto.

## Como ficou

- A interface é a mesma. No app instalado, ela usa o mesmo cliente HTTP do navegador, apontando para `http://api.localhost`.
- O Rust (`src-tauri`) liga e desliga o back-end, repassa as chamadas com o token, cuida da janela e só deixa a página do app falar com ele.
- A validação que o processo principal do Electron fazia saiu. O back-end já valida tudo o que recebe.

## O que mudou para quem usa

- **Sem atualização automática do Electron para o Tauri:** é preciso desinstalar a versão antiga e instalar a nova. Livros e capas ficam, porque a pasta de dados é a mesma (`%APPDATA%\Biblioteca`).
- **Preferências voltam ao padrão:** tema, animações, Estante ou Lista e o modo das prateleiras.

## Cuidados

- **Chave de assinatura:** toda atualização é assinada, e isso não pode ser desligado. Quem perde a chave privada não consegue mais atualizar os apps já instalados.
- **Tamanho do texto do Windows:** o WebView2 amplia a página, mas o Tauri não aumenta a janela junto. O app faz essa conta ao abrir.
- **Janela do chat de IA:** o cadastro por foto abre o Claude ou o ChatGPT numa segunda janela (`src-tauri/src/chat.rs`). Ela só abre `claude.ai` e `chatgpt.com` e só navega por endereços `https`. Como mostra um site de terceiros, não tem permissão nenhuma sobre o app: as capacidades listam só a janela `main` e a ponte `api` só responde à página do app. Fechar a janela principal fecha o chat. O app lê a área de transferência (plugin `clipboard-manager`, só leitura de texto) quando a janela ganha o foco, para oferecer a resposta copiada.
- **Arrastar e soltar:** o tratamento de arquivos arrastados do Tauri fica desligado, porque no Windows ele impede arrastar os livros na página.
