# Trocar o Electron por Tauri?

Avaliação da [issue #77](https://github.com/FagnerRumenigg/PinyinFrontend/issues/77), feita em dezembro de 2026, depois do enxugamento da [issue #76](https://github.com/FagnerRumenigg/PinyinFrontend/issues/76). Nenhum protótipo foi montado.

## Recomendação

**Não migrar agora.** O ganho de tamanho é grande, mas a parte mais arriscada, atualizar quem já tem o app instalado, não foi testada. Se a troca voltar à mesa, o primeiro passo é um protótipo que prove essa atualização. Quanto mais gente usar o app, mais caro fica errar nela.

## Tamanho

O Tauri usa o WebView2, o navegador que o Windows 11 já traz, em vez de levar um Chromium junto.

| | Download | Instalado |
|---|---|---|
| Versão 8.0.0 | 198 MB | 425 MB |
| Electron, depois da #76 | 167 MB | 424 MB |
| Tauri (estimativa) | cerca de 70 MB | cerca de 150 MB |

De onde vem o peso hoje, medido no instalador:

| Parte | Download | Instalado | Com Tauri |
|---|---|---|---|
| Electron | 102 MB | 286 MB | sai |
| Jar do back-end | 45 MB | 50 MB | fica |
| Java | 19 MB | 84 MB | fica |
| Interface | 1 MB | 4 MB | fica |

As três últimas linhas somam 64 MB de download e 138 MB instalados. O restante da estimativa é o executável do Tauri, que não foi medido.

## O que precisa ser refeito

A interface Vue continua. A parte desktop, hoje em TypeScript, passaria para Rust: cerca de 1.350 linhas, sem contar os testes.

| Responsabilidade | Linhas hoje |
|---|---|
| Chamadas ao back-end (`handlers`, `httpBackend`, `httpClient`) | 420 |
| Validação do que a tela pede (`validation`) | 285 |
| Iniciar e encerrar o back-end (`launchBackend`, `localService`) | 230 |
| Janela, segurança e links (`main`, `links`) | 180 |
| Atualização (`updates`, `releasesSource`, `lastVersion`) | 135 |
| Ponte com a tela (`preload`, `channels`) | 100 |

Há um atalho: o Rust só entregaria o endereço e o token à tela, e ela chamaria o back-end direto, reaproveitando o `httpBackend`. Isso reescreve bem menos, mas o token passa a ficar ao alcance da página, o que o desenho atual evita de propósito.

## Atualização de quem já tem o app

O app instalado usa o `electron-updater`: lê o `latest.yml` da release, baixa o instalador, confere o hash e o executa. Ele não entende o formato do Tauri.

O caminho provável para a versão de passagem, **ainda não testado**:

1. Publicar o instalador do Tauri com um `latest.yml` apontando para ele, para o app antigo baixar e executar.
2. No instalador, antes de copiar os arquivos (`NSIS_HOOK_PREINSTALL`), desinstalar o app Electron. Os dados em `%APPDATA%\Biblioteca` ficam, porque a desinstalação não os apaga.
3. Da versão seguinte em diante, atualizar pelo `latest.json` do Tauri. O `latest.yml` continua nas releases por um tempo, para quem pulou versões.

O protótipo precisa provar os passos 1 e 2, inclusive que o instalador novo aceita os argumentos do `electron-updater` (`--updated`, `/S` e `--force-run`).

## O que mais muda

- **Chave de assinatura:** o Tauri exige que toda atualização seja assinada, e isso não pode ser desligado. A chave privada ficaria nos segredos do GitHub, com uma cópia guardada fora dele: **quem perde a chave não consegue mais atualizar os apps já instalados**.
- **Preferências:** tema, animações, Estante ou Lista e o modo das prateleiras ficam guardados no navegador do Electron e voltariam ao padrão. Livros e capas não são afetados, desde que o app novo aponte para a mesma pasta.
- **Ferramentas:** para desenvolver, Rust e as ferramentas de C++ da Microsoft. O fluxo de release também passaria a instalar o Rust.
- **Assinatura do Windows:** o aviso de editor desconhecido continua igual.

## Fontes

- [Atualização no Tauri](https://v2.tauri.app/plugin/updater/)
- [Instalador para Windows no Tauri](https://v2.tauri.app/distribute/windows-installer/)
- [Pré-requisitos do Tauri](https://v2.tauri.app/start/prerequisites/)
