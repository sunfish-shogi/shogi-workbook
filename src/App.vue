<script setup lang="ts">
import { ref } from 'vue'
import { language, languages, t } from './i18n'
import MainView from './components/MainView.vue'
import QuizView from './components/QuizView.vue'

/** 出題中のセクション ID (null の場合はメイン画面) */
const currentSectionId = ref<string | null>(null)
</script>

<template>
  <header class="header">
    <h1 class="title">{{ t('appTitle') }}</h1>
    <label>
      {{ t('language') }}:
      <select v-model="language">
        <option v-for="l in languages" :key="l.code" :value="l.code">{{ l.name }}</option>
      </select>
    </label>
  </header>
  <main class="content">
    <QuizView
      v-if="currentSectionId"
      :key="currentSectionId"
      :section-id="currentSectionId"
      @back="currentSectionId = null"
    />
    <MainView v-else @select="(id) => (currentSectionId = id)" />
  </main>
</template>

<style scoped>
.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.title {
  margin: 0;
}
.content {
  max-width: 640px;
  margin: 0 auto;
}
</style>
