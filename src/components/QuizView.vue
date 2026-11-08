<script setup lang="ts">
import { computed, ref } from 'vue'
import { lt, t } from '../i18n'
import { recordResult } from '../progress'
import { loadSection } from '../quiz/loader'
import { applyUSIMove } from '../quiz/moves'
import type { Question, Section } from '../quiz/types'
import BoardView from './BoardView.vue'

const props = defineProps<{
  sectionId: string
}>()

const emit = defineEmits<{
  back: []
}>()

type Status = 'answering' | 'correct' | 'incorrect'

const section = ref<Section | null>(null)
const loadError = ref(false)
const index = ref(0)
const status = ref<Status>('answering')
const correctCount = ref(0)
const finished = ref(false)
/** 現在表示している局面 */
const sfen = ref<string | undefined>()
/** 複数手入力の問題で次に入力する手のインデックス */
const step = ref(0)
/** 選択した選択肢のインデックス */
const selectedChoice = ref<number | null>(null)

const question = computed<Question | undefined>(() => section.value?.questions[index.value])
const total = computed(() => section.value?.questions.length ?? 0)
const passed = computed(
  () => !!section.value && correctCount.value >= section.value.passing.minCorrect,
)
const isLast = computed(() => index.value + 1 >= total.value)

function startQuestion() {
  status.value = 'answering'
  step.value = 0
  selectedChoice.value = null
  sfen.value = question.value?.sfen
}

function start() {
  index.value = 0
  correctCount.value = 0
  finished.value = false
  startQuestion()
}

loadSection(props.sectionId)
  .then((s) => {
    section.value = s
    start()
  })
  .catch(() => {
    loadError.value = true
  })

function judge(correct: boolean) {
  status.value = correct ? 'correct' : 'incorrect'
  if (correct) {
    correctCount.value++
  }
}

function onMove(usi: string) {
  const q = question.value
  if (!q || status.value !== 'answering' || !sfen.value) {
    return
  }
  const next = applyUSIMove(sfen.value, usi)
  if (next) {
    sfen.value = next
  }
  if (q.type === 'move') {
    judge(q.answers.includes(usi))
  } else if (q.type === 'sequence') {
    const s = q.steps[step.value]
    if (!s.answers.includes(usi)) {
      judge(false)
      return
    }
    if (step.value + 1 >= q.steps.length) {
      judge(true)
      return
    }
    if (s.reply && sfen.value) {
      sfen.value = applyUSIMove(sfen.value, s.reply) ?? sfen.value
    }
    step.value++
  }
}

function onChoose(i: number) {
  const q = question.value
  if (!q || q.type !== 'choice' || status.value !== 'answering') {
    return
  }
  selectedChoice.value = i
  judge(q.answer === i)
}

function next() {
  if (isLast.value) {
    finished.value = true
    if (section.value) {
      recordResult(section.value.id, correctCount.value, total.value, passed.value)
    }
    return
  }
  index.value++
  startQuestion()
}
</script>

<template>
  <div>
    <p><button type="button" @click="emit('back')">{{ t('back') }}</button></p>
    <p v-if="loadError">{{ t('loadError') }}</p>
    <p v-else-if="!section">{{ t('loading') }}</p>
    <template v-else>
      <h2>{{ lt(section.title) }}</h2>
      <div v-if="finished">
        <h3>{{ t('result') }}</h3>
        <p>{{ t('score', { correct: correctCount, total }) }}</p>
        <p>{{ t('passingCriteria', { minCorrect: section.passing.minCorrect }) }}</p>
        <p>
          <strong>{{ passed ? t('passed') : t('failed') }}</strong>
        </p>
        <p>
          <button type="button" @click="start">{{ t('retry') }}</button>
          <button type="button" @click="emit('back')">{{ t('back') }}</button>
        </p>
      </div>
      <div v-else-if="question">
        <p>
          {{ t('questionNumber', { n: index + 1 }) }}
          ({{ t('progress', { n: index + 1, total }) }})
        </p>
        <p>{{ lt(question.text) }}</p>
        <BoardView
          v-if="sfen"
          :sfen="sfen"
          :interactive="question.type !== 'choice' && status === 'answering'"
          @move="onMove"
        />
        <ol v-if="question.type === 'choice'">
          <li v-for="(choice, i) in question.choices" :key="i">
            <button
              type="button"
              :disabled="status !== 'answering'"
              :class="{ chosen: selectedChoice === i }"
              @click="onChoose(i)"
            >
              {{ lt(choice) }}
            </button>
          </li>
        </ol>
        <div v-if="status !== 'answering'">
          <p>
            <strong>{{ status === 'correct' ? t('correct') : t('incorrect') }}</strong>
          </p>
          <p v-if="question.explanation">{{ t('explanation') }}: {{ lt(question.explanation) }}</p>
          <button type="button" @click="next">{{ isLast ? t('finish') : t('next') }}</button>
        </div>
      </div>
    </template>
  </div>
</template>

<style scoped>
.chosen {
  font-weight: bold;
}
</style>
