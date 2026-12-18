<!-- What a screen shows while it has nothing: a shelf with room for one more book -->
<template>
  <div class="blank">
    <div class="art" aria-hidden="true">
      <span />
      <span />
      <span class="missing" />
    </div>
    <slot />
  </div>
</template>

<style scoped>
.blank {
  display: grid;
  justify-items: center;
  gap: 14px;
  max-width: 680px;
  margin: 48px auto 0;
  text-align: center;
  overflow-wrap: anywhere;
}

.art {
  display: flex;
  justify-content: center;
  align-items: flex-end;
  gap: 10px;
  height: 120px;
  padding: 0 30px;
  border-bottom: 10px solid var(--color-frame);
  border-radius: 3px;
}

span {
  width: 30px;
  height: 92px;
  border-radius: 4px;
  background: #1f4260;
}

span:nth-child(2) {
  height: 108px;
  background: #7a2e2e;
}

.missing {
  width: 74px;
  height: 108px;
  border: 2px dashed var(--color-text-muted);
  background: transparent;
}
</style>
