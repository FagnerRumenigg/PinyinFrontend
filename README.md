# Pinyin — Front-end

Interface do Pinyin, um aplicativo desktop para organizar livros, HQs e mangás: acervo, coleções, empréstimos e lista de compras.

**Situação:** início do MVP 1.

## Como rodar

Requer o Node 26 (veja `.node-version`) e o [back-end](https://github.com/FagnerRumenigg/PinyinBackend) rodando.

Copie o `.env.example` para `.env`, na raiz do projeto, e preencha:

| Variável | Para que serve | Exemplo |
|---|---|---|
| `PINYIN_API_URL` | Endereço do back-end | `http://127.0.0.1:8092` |
| `PINYIN_API_TOKEN` | O mesmo token configurado no back-end | — |

Não há valores padrão. O token é usado só pelo proxy do Vite (ou pelo processo principal do Electron) e não chega à tela.

```bash
npm install
npm run dev       # no navegador
npm run desktop   # em janela própria (Electron)
```

Na primeira vez, o `npm run desktop` baixa o Electron.

## Verificações

```bash
npm run test:unit
npm run build
npm run lint
```

No Windows, rode os testes a partir de um caminho com a letra do disco em maiúscula (`C:\`); com `c:\`, o Vitest falha ao carregar.

| Claro | Escuro |
|---|---|
| ![Biblioteca no tema claro](docs/telas/minha-biblioteca-claro.png) | ![Biblioteca no tema escuro](docs/telas/minha-biblioteca-escuro.png) |

- [Documento do front-end](docs/FRONTEND.md)
- [Telas](docs/telas/)
- [Back-end](https://github.com/FagnerRumenigg/PinyinBackend)
