<script setup lang="ts">
import { ref } from 'vue'
import { lt, t } from '../i18n'
import { exportProgress, importProgress, progress } from '../progress'
import { loadSectionIndex } from '../quiz/loader'
import type { SectionSummary } from '../quiz/types'
import NotebookCard from './NotebookCard.vue'

/** ノートの表紙の色 (和の伝統色: 薄紅・浅葱・山吹・若竹・藤) をセクションごとに順番に使う */
const colors = ['#d9a0a0', '#7fa7b5', '#d4b26a', '#8fae8b', '#a99abd']

const emit = defineEmits<{
  select: [sectionId: string]
}>()

const sections = ref<SectionSummary[] | null>(null)
const loadError = ref(false)
const message = ref('')

loadSectionIndex()
  .then((index) => {
    sections.value = index.sections
  })
  .catch(() => {
    loadError.value = true
  })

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
  <div class="main-view">
    <p v-if="loadError">{{ t('loadError') }}</p>
    <p v-else-if="!sections">{{ t('loading') }}</p>
    <div v-else class="sections">
      <NotebookCard
        v-for="(s, i) in sections"
        :key="s.id"
        :color="colors[i % colors.length]"
        @click="emit('select', s.id)"
      >
        <span class="title">{{ lt(s.title) }}</span>
        <span v-if="progress.sections[s.id]" class="best">
          {{
            t('best', {
              correct: progress.sections[s.id].bestCorrect,
              total: progress.sections[s.id].total,
            })
          }}
        </span>
        <template v-if="progress.sections[s.id]?.cleared" #badge>{{ t('cleared') }}</template>
      </NotebookCard>
    </div>
    <section class="data paper">
      <h2>{{ t('progressData') }}</h2>
      <div class="data-buttons">
        <button type="button" @click="onExport">{{ t('exportProgress') }}</button>
        <!-- ファイル選択はボタン風のラベルで開く (ブラウザ標準の文言を表示しないため) -->
        <label class="file-button">
          {{ t('importProgress') }}
          <input type="file" accept="application/json,.json" @change="onImport" />
        </label>
      </div>
      <p v-if="message" class="message">{{ message }}</p>
    </section>
  </div>
</template>

<style scoped>
.main-view {
  max-width: 640px;
  margin: 0 auto;
}
.sections {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 24px;
  margin: 16px 0 24px;
}
@media (max-width: 480px) {
  .sections {
    grid-template-columns: minmax(0, 1fr);
  }
}
.title {
  font-family: var(--font-mincho);
  font-weight: bold;
}
.best {
  font-size: 0.8em;
  color: var(--sumi-light);
}
.data {
  margin: 8px 0 16px;
  text-align: center;
}
.data h2 {
  margin: 4px 0 8px;
  font-size: 1.1em;
}
.data-buttons {
  display: flex;
  justify-content: center;
  flex-wrap: wrap;
  gap: 12px;
}
.file-button {
  position: relative;
  padding: 6px 18px;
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
  margin: 8px 0 0;
  font-size: 0.9em;
}
</style>
