<script setup lang="ts">
import { ref } from 'vue'
import { t } from '../i18n'
import { exportProgress, importProgress } from '../progress'

const emit = defineEmits<{
  licenses: []
}>()

const message = ref('')

function onExport() {
  const blob = new Blob([exportProgress()], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'shogi-workbook-progress.json'
  a.click()
  URL.revokeObjectURL(url)
}

async function onImport(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) {
    return
  }
  message.value = importProgress(await file.text()) ? t('importSucceeded') : t('importFailed')
}
</script>

<template>
  <footer class="footer">
    <button type="button" @click="onExport">{{ t('exportProgress') }}</button>
    <!-- ファイル選択はボタン風のラベルで開く (ブラウザ標準の文言を表示しないため) -->
    <label class="file-button">
      {{ t('importProgress') }}
      <input type="file" accept="application/json,.json" @change="onImport" />
    </label>
    <!-- 幅が足りない時は、リンクをまとめて次の段に送る -->
    <span class="links">
      <button type="button" class="link" @click="emit('licenses')">{{ t('licenses') }}</button>
      <a
        class="link"
        href="https://github.com/sunfish-shogi/shogi-workbook"
        target="_blank"
        rel="noopener noreferrer"
        >GitHub</a
      >
    </span>
    <span v-if="message" class="message" role="status">{{ message }}</span>
  </footer>
</template>

<style scoped>
.footer {
  display: flex;
  justify-content: center;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px 12px;
  padding: 8px 12px;
  border-top: 4px double var(--ink);
  font-size: 0.9em;
}
.footer button,
.file-button {
  padding: 4px 14px;
  font-size: 0.9rem;
}
.file-button {
  position: relative;
}
.file-button input {
  position: absolute;
  width: 1px;
  height: 1px;
  opacity: 0;
}
/* 目立たせないよう、木の板ではなく文字だけのリンクにする */
.links {
  display: flex;
  align-items: center;
  gap: 12px;
}
.footer .link {
  padding: 4px;
  border: none;
  background: none;
  box-shadow: none;
  color: var(--ink);
  font-size: 0.9rem;
  font-weight: normal;
  line-height: inherit;
  text-decoration: underline;
}
.message {
  flex-basis: 100%;
  color: var(--sumi-light);
  text-align: center;
}
@media (max-width: 480px) {
  .footer {
    gap: 2px 12px;
    padding: 8px 8px 4px;
  }
}
</style>
