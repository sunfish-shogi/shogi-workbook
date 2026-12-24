<script setup lang="ts">
import { ref } from 'vue'
import { lt, t } from '../i18n'
import { progress } from '../progress'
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

loadSectionIndex()
  .then((index) => {
    sections.value = index.sections
  })
  .catch(() => {
    loadError.value = true
  })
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
        :number="i + 1"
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
/* 狭い画面ではカードを小さくし、多くのセクションを見渡せるようにする */
@media (max-width: 480px) {
  .sections {
    gap: 12px;
    font-size: 0.78em;
    line-height: 1.3;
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
</style>
