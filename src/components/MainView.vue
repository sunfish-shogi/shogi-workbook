<script setup lang="ts">
import { ref } from 'vue'
import { lt, t, volume } from '../i18n'
import { progress } from '../progress'
import { loadCourseIndex } from '../quiz/loader'
import type { Course } from '../quiz/types'
import BookCard from './BookCard.vue'

/** 古書の表紙の色 (褪せた藍・柿渋・鶯・海老茶・鈍色) をセクションごとに順番に使う */
const colors = ['#41566a', '#87583a', '#66694a', '#6f4247', '#57534e']

const emit = defineEmits<{
  select: [sectionId: string]
}>()

const courses = ref<Course[] | null>(null)
const loadError = ref(false)

loadCourseIndex()
  .then((index) => {
    courses.value = index.courses
  })
  .catch(() => {
    loadError.value = true
  })
</script>

<template>
  <div class="main-view">
    <p v-if="loadError">{{ t('loadError') }}</p>
    <p v-else-if="!courses">{{ t('loading') }}</p>
    <template v-else>
      <section v-for="course in courses" :key="course.id" class="course">
        <h2 class="course-title">{{ lt(course.title) }}</h2>
        <div class="sections">
          <BookCard
            v-for="(s, i) in course.sections"
            :key="s.id"
            :color="colors[i % colors.length]"
            :seed="i"
            @click="emit('select', s.id)"
          >
            <template #title>{{ lt(s.title) }}</template>
            <template #volume>{{ volume(i + 1) }}</template>
            <template v-if="progress.sections[s.id]" #note>
              {{
                t('best', {
                  correct: progress.sections[s.id].bestCorrect,
                  total: progress.sections[s.id].total,
                })
              }}
            </template>
            <template v-if="progress.sections[s.id]?.cleared" #badge>{{ t('cleared') }}</template>
          </BookCard>
        </div>
      </section>
    </template>
  </div>
</template>

<style scoped>
.main-view {
  max-width: 640px;
  margin: 0 auto;
}
.course + .course {
  margin-top: 40px;
}
.course-title {
  margin: 12px 0 0;
  text-align: center;
  font-size: 1.4em;
}
.sections {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 180px));
  justify-content: center;
  gap: 28px 48px;
  margin: 16px 0 24px;
}
@media (max-width: 480px) {
  .sections {
    gap: 16px;
  }
}
</style>
