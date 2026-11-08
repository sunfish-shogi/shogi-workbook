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
    <h2>{{ t('sections') }}</h2>
    <p v-if="loadError">{{ t('loadError') }}</p>
    <p v-else-if="!sections">{{ t('loading') }}</p>
    <ol v-else>
      <li v-for="s in sections" :key="s.id">
        <a href="#" @click.prevent="emit('select', s.id)">{{ lt(s.title) }}</a>
        <template v-if="progress.sections[s.id]">
          <span v-if="progress.sections[s.id].cleared"> ✅ {{ t('cleared') }}</span>
          ({{
            t('best', {
              correct: progress.sections[s.id].bestCorrect,
              total: progress.sections[s.id].total,
            })
          }})
        </template>
      </li>
    </ol>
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
