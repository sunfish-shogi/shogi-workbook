<script setup lang="ts">
import { ref } from 'vue'
import { t } from '../i18n'
import { exportProgress, importProgress } from '../progress'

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
    <span class="label">{{ t('progressData') }}</span>
    <button type="button" @click="onExport">{{ t('exportProgress') }}</button>
    <!-- ファイル選択はボタン風のラベルで開く (ブラウザ標準の文言を表示しないため) -->
    <label class="file-button">
      {{ t('importProgress') }}
      <input type="file" accept="application/json,.json" @change="onImport" />
    </label>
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
.label {
  font-family: var(--font-mincho);
  font-weight: bold;
}
.footer button,
.file-button {
  padding: 4px 14px;
  font-size: 0.9rem;
}
.file-button {
  position: relative;
  border: 2px solid var(--ink);
  border-radius: 999px;
  background-color: var(--washi);
  box-shadow: 2px 2px 0 var(--ink);
  font-weight: bold;
  line-height: 1.4;
  cursor: pointer;
}
.file-button:hover {
  background-color: #fffaf0;
}
.file-button:focus-within {
  outline: 3px solid var(--asagi);
  outline-offset: 2px;
}
.file-button input {
  position: absolute;
  width: 1px;
  height: 1px;
  opacity: 0;
}
.message {
  color: var(--sumi-light);
}
</style>
