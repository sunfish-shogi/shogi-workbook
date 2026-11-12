<script setup lang="ts">
import { ref } from 'vue'
import { lt, t } from '../i18n'
import { exportProgress, importProgress, progress } from '../progress'
import { loadSectionIndex } from '../quiz/loader'
import type { SectionSummary } from '../quiz/types'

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
  <div>
    <p v-if="loadError">{{ t('loadError') }}</p>
    <p v-else-if="!sections">{{ t('loading') }}</p>
    <div v-else class="sections">
      <button
        v-for="s in sections"
        :key="s.id"
        type="button"
        class="notebook"
        @click="emit('select', s.id)"
      >
        <span class="notebook-title">{{ lt(s.title) }}</span>
        <template v-if="progress.sections[s.id]">
          <span v-if="progress.sections[s.id].cleared" class="notebook-cleared">
            ✅ {{ t('cleared') }}
          </span>
          <span>
            {{
              t('best', {
                correct: progress.sections[s.id].bestCorrect,
                total: progress.sections[s.id].total,
              })
            }}
          </span>
        </template>
      </button>
    </div>
    <hr />
    <p>
      <button type="button" @click="onExport">{{ t('exportProgress') }}</button>
    </p>
    <p>
      <label>
        {{ t('importProgress') }}:
        <input type="file" accept="application/json,.json" @change="onImport" />
      </label>
    </p>
    <p v-if="message">{{ message }}</p>
  </div>
</template>

<style scoped>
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
/* ノートブックのイラスト風フレーム: 左端にリング、罫線入りの紙面 */
.notebook {
  position: relative;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  /* 罫線 (24px 間隔) に文字とリングを揃える */
  min-height: 148px;
  padding: 24px 16px 24px 44px;
  border: 2px solid #333;
  border-radius: 4px 12px 12px 4px;
  background-color: #fffef6;
  background-image:
    radial-gradient(circle at 14px 12px, #333 0 4px, transparent 5px),
    repeating-linear-gradient(transparent 0 23px, #c8d8f0 23px 24px);
  background-size:
    28px 24px,
    100% 100%;
  background-repeat: repeat-y, no-repeat;
  box-shadow: 4px 4px 0 #333;
  font: inherit;
  line-height: 24px;
  color: #222;
  text-align: left;
  cursor: pointer;
}
.notebook::before {
  /* 余白線 */
  content: '';
  position: absolute;
  top: 0;
  bottom: 0;
  left: 30px;
  border-left: 2px solid #e8a0a0;
}
.notebook-title {
  font-weight: bold;
}
</style>
