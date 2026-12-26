<script setup lang="ts">
import { ref } from 'vue'
import { language, languages, t } from './i18n'
import LicenseView from './components/LicenseView.vue'
import MainView from './components/MainView.vue'
import ProgressFooter from './components/ProgressFooter.vue'
import QuizView from './components/QuizView.vue'

/** 出題中のセクション ID (null の場合はメイン画面) */
const currentSectionId = ref<string | null>(null)
/** ライセンス画面を表示中か */
const showLicenses = ref(false)

function backToMain() {
  currentSectionId.value = null
  showLicenses.value = false
}
</script>

<template>
  <div class="app">
    <header class="header">
      <h1 class="title">{{ t('appTitle') }}</h1>
      <div class="header-controls">
        <button v-if="currentSectionId || showLicenses" type="button" @click="backToMain">
          {{ t('back') }}
        </button>
        <label>
          {{ t('language') }}:
          <select v-model="language">
            <option v-for="l in languages" :key="l.code" :value="l.code">{{ l.name }}</option>
          </select>
        </label>
      </div>
    </header>
    <main class="content">
      <QuizView
        v-if="currentSectionId"
        :key="currentSectionId"
        :section-id="currentSectionId"
        @back="backToMain"
        @select="(id) => (currentSectionId = id)"
      />
      <LicenseView v-else-if="showLicenses" />
      <MainView
        v-else
        @select="(id) => (currentSectionId = id)"
        @licenses="showLicenses = true"
      />
    </main>
    <!-- 進捗データはメイン画面の下部に固定表示する -->
    <ProgressFooter v-if="!currentSectionId && !showLicenses" />
  </div>
</template>

<style>
html,
body {
  margin: 0;
}
</style>

<style scoped>
/* 画面全体をビューポートの高さに収め、スクロールはコンテンツ領域で行う */
.app {
  display: flex;
  flex-direction: column;
  height: 100dvh;
}
.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  padding: 6px 12px;
  margin-bottom: 8px;
  border-bottom: 4px double var(--ink);
}
.title {
  margin: 0;
  color: var(--ink);
  font-size: clamp(1.1em, 4vw, 1.5em);
  white-space: nowrap;
}
.header-controls {
  font-size: 0.9em;
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  justify-content: flex-end;
}
.content {
  flex: 1;
  min-height: 0;
  overflow: auto;
  padding: 0 8px 8px;
}
</style>
