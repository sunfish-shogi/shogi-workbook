<script setup lang="ts">
import { t } from '../i18n'
</script>

<template>
  <!-- まだ書かれていない続巻を表す、下書きのような本 (操作はできない) -->
  <div class="upcoming-book">
    <span class="title">{{ t('upcoming') }}</span>
    <span class="note">{{ t('upcomingNote') }}</span>
  </div>
</template>

<style scoped>
.upcoming-book {
  aspect-ratio: 150 / 205;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  gap: 8px;
  padding: 12px;
  border: 2px dashed rgba(122, 106, 92, 0.55);
  color: var(--sumi-light);
  font-family: var(--font-mincho);
  text-align: center;
}
.title {
  font-size: 1.1em;
  font-weight: bold;
}
.note {
  font-size: 0.85em;
  line-height: 1.5;
}
</style>
