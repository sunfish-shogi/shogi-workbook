<script setup lang="ts">
import { t } from '../i18n'
</script>

<template>
  <!-- 今後コースが追加される可能性を示す枠 (操作はできない) -->
  <div class="upcoming-course">
    <span class="title">{{ t('upcoming') }}</span>
    <span class="note">{{ t('upcomingNote') }}</span>
  </div>
</template>

<style scoped>
.upcoming-course {
  max-width: 408px; /* 本 2 冊分の幅 */
  margin: 40px auto 24px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 20px 12px;
  border: 2px dashed rgba(122, 106, 92, 0.55);
  color: var(--sumi-light);
  font-family: var(--font-mincho);
  text-align: center;
}
.title {
  font-size: 1.2em;
  letter-spacing: 0.05em;
  font-weight: bold;
}
.note {
  font-size: 0.85em;
  line-height: 1.5;
}
</style>
