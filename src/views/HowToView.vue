<script setup lang="ts">
import { useWelcome } from '@/composables/useWelcome'

const { open } = useWelcome()
</script>

<template>
  <section>
    <h1>Como fazer</h1>
    <p class="subtitle">O passo a passo de cada tarefa.</p>

    <div class="topics">
      <details name="topic" open>
        <summary><h2>Cadastrar um livro</h2></summary>
        <ol>
          <li>Clique em <strong>Adicionar</strong>, no topo.</li>
          <li>
            Escolha <strong>Cadastro manual</strong> (só o título já vale) ou
            <strong>Buscar no catálogo</strong> pelo título ou ISBN.
          </li>
          <li>Confira os dados e confirme.</li>
        </ol>
      </details>

      <details name="topic">
        <summary><h2>Cadastrar vários com o chat de IA</h2></summary>
        <ol>
          <li>Em <strong>Adicionar</strong>, escolha <strong>Cadastrar com chat de IA</strong>.</li>
          <li>
            Clique em <strong>Copiar prompt</strong> e cole no seu chat, junto com a foto dos
            livros.
          </li>
          <li>Copie a resposta, volte ao programa e revise cada livro antes de adicionar.</li>
        </ol>
      </details>

      <details name="topic">
        <summary><h2>Montar uma estante</h2></summary>
        <ol>
          <li>Em <strong>Minha biblioteca</strong>, clique em <strong>Nova estante</strong>.</li>
          <li>
            No menu <strong>…</strong> da prateleira, escolha <strong>Adicionar livros</strong>.
          </li>
          <li>Arraste os livros para mudar a ordem.</li>
        </ol>
      </details>

      <details name="topic">
        <summary><h2>Emprestar e receber de volta</h2></summary>
        <ol>
          <li>
            Na estante, clique no livro com o botão direito (ou abra os detalhes dele) e escolha
            <strong>Emprestar</strong>.
          </li>
          <li>Escreva para quem foi.</li>
          <li>
            Quando voltar, escolha <strong>Registrar devolução</strong>, no livro ou em
            <strong>Emprestados</strong>.
          </li>
        </ol>
      </details>

      <details name="topic">
        <summary><h2>Juntar livros numa coleção</h2></summary>
        <ol>
          <li>Em <strong>Coleções</strong>, crie a coleção.</li>
          <li>Abra e clique em <strong>Adicionar exemplares</strong>.</li>
          <li>Um livro pode estar em várias coleções.</li>
        </ol>
      </details>

      <details name="topic">
        <summary><h2>Anotar o que quero comprar</h2></summary>
        <ol>
          <li>Em <strong>Quero comprar</strong>, adicione o título.</li>
          <li>Quando comprar, clique em <strong>Já adquiri</strong>: o livro entra no acervo.</li>
        </ol>
      </details>

      <details name="topic">
        <summary><h2>Tirar um livro do acervo</h2></summary>
        <ol>
          <li>Na estante, clique no livro com o botão direito (ou abra os detalhes dele).</li>
          <li>Escolha <strong>Remover do acervo</strong> e informe o motivo e a data.</li>
          <li>
            Em <strong>Histórico do acervo</strong> dá para <strong>Restaurar exemplar</strong>.
          </li>
        </ol>
      </details>
    </div>

    <button type="button" class="button" @click="open">Ver as boas-vindas de novo</button>
  </section>
</template>

<style scoped>
.topics {
  display: grid;
  gap: 12px;
  max-width: 760px;
  margin: 22px 0;
}

details {
  border: 1px solid var(--color-accent);
  border-radius: 12px;
  background: var(--color-surface);
}

summary {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 16px 20px;
  cursor: pointer;
}

/* The arrow that the flex layout takes away */
summary::before {
  content: '▸';
}

details[open] summary::before {
  content: '▾';
}

ol {
  display: grid;
  gap: 8px;
  padding: 0 24px 18px 46px;
}
</style>
