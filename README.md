# Pinyin — Front-end

Interface do Pinyin, um aplicativo desktop para organizar livros, HQs e mangás: acervo, coleções, empréstimos e lista de compras.

**Situação:** versão 10.6.0 (acervo: cadastro, estante, busca, filtros, detalhes, edição, saída e histórico; empréstimos e devoluções; coleções; Quero comprar; busca no catálogo e capas; cadastro de uma série inteira de uma vez; exclusão de vários livros de uma vez; cadastros de séries, autores e pessoas; dados da compra; número de páginas; autores como etiquetas; botões e caixas de cantos retos, com degradê de capa de livro; edição das obras, que separa séries de mesmo nome; animações; enquadramento e fotos HEIC de capa; estante em móvel de madeira com prateleiras, boxes para as séries, modos De frente, Lombada e Pilha, organização manual e automática; animações de livro novo, abertura, empréstimo e saída, que podem ser desligadas; tons de capa; marcação de vários livros de uma vez; listagens em páginas; instalador mais leve, com Tauri).

## Como rodar

Requer o Node 26 (veja `.node-version`) e o [back-end](https://github.com/FagnerRumenigg/PinyinBackend) rodando.

Copie o `.env.example` para `.env`, na raiz do projeto, e preencha:

| Variável | Para que serve | Exemplo |
|---|---|---|
| `PINYIN_API_URL` | Endereço do back-end | `http://127.0.0.1:8092` |
| `PINYIN_API_TOKEN` | O mesmo token configurado no back-end | — |

Não há valores padrão. O token é usado só pelo proxy do Vite e não chega à tela. O `.env` é só para desenvolver: o app instalado inicia o próprio back-end.

```bash
npm install
npm run dev       # no navegador
npm run desktop   # em janela própria (Tauri)
```

A janela é escrita em Rust, em [src-tauri/](src-tauri/). Para o `npm run desktop` e o instalador, instale o [Rust](https://rustup.rs) e, no Visual Studio Build Tools, o trabalho "Desenvolvimento para desktop com C++". A primeira compilação demora alguns minutos.

## Instalador para Windows

Com o repositório [PinyinBackend](https://github.com/FagnerRumenigg/PinyinBackend) na pasta ao lado e um JDK 25 instalado:

```bash
npm run dist
```

O comando testa e empacota o back-end, monta um Java reduzido e gera `release/Biblioteca-Setup.exe`. A janela usa o WebView2, que o Windows 11 já traz.

O aplicativo instalado:

- instala só para o usuário atual, sem administrador, e não precisa de Java nem de `.env`;
- inicia o back-end numa porta livre, com um token novo a cada abertura, e o encerra ao fechar;
- guarda o banco (`pinyin.db`) e o log (`logs/backend.log`) em `%APPDATA%\Biblioteca`, mantidos em atualizações e na desinstalação.

### Atualização automática

O app instalado procura versões novas no [GitHub Releases](https://github.com/FagnerRumenigg/PinyinFrontend/releases) ao abrir e em **Configurações**, pelo arquivo `latest.json` da release. Nada é baixado ou instalado sem confirmação, e só é aceito um instalador assinado com a chave do projeto.

A chave privada fica nos segredos do repositório (`TAURI_SIGNING_PRIVATE_KEY` e a senha). Guarde uma cópia fora do GitHub: sem ela, os apps já instalados não aceitam mais atualizações.

### Como publicar uma versão

1. Mude a versão (`npm version 1.2.0 --no-git-tag-version`) em um pull request e faça o merge.
2. O fluxo [Release](.github/workflows/release.yml) testa o front-end, a janela e a `main` do back-end, gera o instalador, assina e cria uma release **em rascunho**.
3. Baixe o `.exe` do rascunho, instale e teste.
4. Clique em **Publish release**. Só então os apps instalados enxergam a versão.

Para gerar de novo a mesma versão, apague o rascunho e rode o fluxo manualmente na aba Actions.

O instalador não tem assinatura digital, então o Windows avisa que o editor é desconhecido.

## Versões

A partir da 10.0.0, que fechou o MVP, a versão é `MAIOR.MENOR.CORREÇÃO`:

| Muda | Quando | Exemplo |
|---|---|---|
| Correção | Só conserto de erro; sai assim que estiver pronta. | 10.0.1 |
| Menor | Funcionalidade nova, com a atualização automática de sempre. | 10.1.0 |
| Maior | Exige algo de quem usa (reinstalar, migrar dados) ou abre uma fase grande, como a sincronização online. | 11.0.0 |

- Cada milestone tem o número da versão que vai sair (por exemplo, `10.1.0`), com poucas issues.
- A versão fica no `package.json`. Ao chegar à `main` uma versão sem release, o GitHub Actions gera o instalador e deixa um rascunho; publicar é manual, depois de instalar e testar.
- As notas saem das pull requests e registram o commit do back-end que foi no instalador. Depois de publicar, o mesmo commit recebe no `PinyinBackend` a tag da versão (`v10.0.0`).
- A contagem não volta para trás: o atualizador só oferece versões maiores que a instalada.

## Verificações

```bash
npm run test:unit
npm run build
npm run lint
cargo test --manifest-path src-tauri/Cargo.toml
```

No Windows, rode os testes a partir de um caminho com a letra do disco em maiúscula (`C:\`); com `c:\`, o Vitest falha ao carregar.

| Claro | Escuro |
|---|---|
| ![Biblioteca no tema claro](docs/telas/minha-biblioteca-claro.png) | ![Biblioteca no tema escuro](docs/telas/minha-biblioteca-escuro.png) |

- [Documento do front-end](docs/FRONTEND.md)
- [Avaliação do Tauri](docs/TAURI.md)
- [Telas](docs/telas/)
- [Back-end](https://github.com/FagnerRumenigg/PinyinBackend)

## Bibliotecas de terceiros

As fotos HEIC e HEIF são convertidas pelo [heic-to](https://github.com/hoppergee/heic-to), que usa a libheif, sob a licença [LGPL-3.0](https://www.gnu.org/licenses/lgpl-3.0.html).
