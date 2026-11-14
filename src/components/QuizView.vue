<script setup lang="ts">
import { computed, onUnmounted, ref } from 'vue'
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

/** 複数手入力の問題で相手の応手を指すまでの待ち時間 (ms) */
const REPLY_DELAY_MS = 500
/** 相手の応手を待っているか */
const waitingReply = ref(false)
let replyTimer: ReturnType<typeof setTimeout> | undefined

function cancelReply() {
  clearTimeout(replyTimer)
  replyTimer = undefined
  waitingReply.value = false
}

onUnmounted(cancelReply)

const question = computed<Question | undefined>(() => section.value?.questions[index.value])
const total = computed(() => section.value?.questions.length ?? 0)
const passed = computed(
  () => !!section.value && correctCount.value >= section.value.passing.minCorrect,
)
const isLast = computed(() => index.value + 1 >= total.value)

function startQuestion() {
  cancelReply()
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
  if (!q || status.value !== 'answering' || waitingReply.value || !sfen.value) {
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
    const reply = s.reply
    if (!reply) {
      step.value++
      return
    }
    // 相手の応手は少し遅らせて指す
    waitingReply.value = true
    replyTimer = setTimeout(() => {
      replyTimer = undefined
      waitingReply.value = false
      if (sfen.value) {
        sfen.value = applyUSIMove(sfen.value, reply) ?? sfen.value
      }
      step.value++
    }, REPLY_DELAY_MS)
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
  <div class="quiz-view">
    <p v-if="loadError">{{ t('loadError') }}</p>
    <p v-else-if="!section">{{ t('loading') }}</p>
    <template v-else>
      <div class="heading">
        <h2>{{ lt(section.title) }}</h2>
        <span v-if="!finished && question">
          {{ t('questionNumber', { n: index + 1 }) }}
          ({{ t('progress', { n: index + 1, total }) }})
        </span>
      </div>
      <div v-if="finished">
        <h3>{{ t('result') }}</h3>
        <p>{{ t('score', { correct: correctCount, total }) }}</p>
        <p>{{ t('passingCriteria', { minCorrect: section.passing.minCorrect }) }}</p>
        <p>
          <strong>{{ passed ? t('passed') : t('failed') }}</strong>
        </p>
        <p>
          <button type="button" class="primary" @click="start">{{ t('retry') }}</button>
          <button type="button" @click="emit('back')">{{ t('back') }}</button>
        </p>
      </div>
      <div v-else-if="question" class="question" :class="{ 'with-board': !!sfen }">
        <p class="text">{{ lt(question.text) }}</p>
        <div v-if="sfen" class="board-area">
          <BoardView
            class="board"
            :sfen="sfen"
            :interactive="question.type !== 'choice' && status === 'answering' && !waitingReply"
            @move="onMove"
          />
        </div>
        <div class="panel">
          <div v-if="question.type === 'choice'" class="choices">
            <button
              v-for="(choice, i) in question.choices"
              :key="i"
              type="button"
              :disabled="status !== 'answering'"
              :class="{ chosen: selectedChoice === i }"
              @click="onChoose(i)"
            >
              {{ lt(choice) }}
            </button>
          </div>
          <div v-if="status !== 'answering'">
            <p>
              <strong>{{ status === 'correct' ? t('correct') : t('incorrect') }}</strong>
            </p>
            <p v-if="question.explanation">
              {{ t('explanation') }}: {{ lt(question.explanation) }}
            </p>
            <button type="button" class="primary" @click="next">
              {{ isLast ? t('finish') : t('next') }}
            </button>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

<style scoped>
/* 出題画面はビューポート (App のコンテンツ領域) の高さに収める */
.quiz-view {
  text-align: center;
  display: flex;
  flex-direction: column;
  height: 100%;
  max-width: 960px;
  margin: 0 auto;
}
.heading {
  display: flex;
  justify-content: center;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 4px 16px;
}
.heading h2 {
  margin: 4px 0;
}
.question {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: auto minmax(0, 1fr) auto;
  grid-template-areas: 'text' 'board' 'panel';
}
.question:not(.with-board) {
  grid-template-rows: auto auto;
  grid-template-areas: 'text' 'panel';
  align-content: start;
}
/* 横長の画面では盤の右に出題文・選択肢・結果を並べる */
@media (min-aspect-ratio: 1/1) and (min-width: 640px) {
  .question.with-board {
    /* 盤の列幅は高さに収まる盤の幅の目安 (ヘッダーと見出しの高さを除く) とし、全体を中央に寄せる */
    grid-template-columns: min(60%, calc((100dvh - 110px) * 878 / 1168)) minmax(240px, 320px);
    justify-content: center;
    grid-template-rows: auto minmax(0, 1fr);
    grid-template-areas: 'board text' 'board panel';
    column-gap: 16px;
  }
}
.text {
  grid-area: text;
  margin: 4px 0;
}
.board-area {
  grid-area: board;
  min-height: 0;
  min-width: 0;
  container-type: size;
  display: flex;
  justify-content: center;
}
.panel {
  grid-area: panel;
}
.panel p {
  margin: 4px 0;
}
.choices {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  margin: 8px 0;
}
.choices button {
  min-width: 12em;
}
/* 選択した選択肢は解答後も分かるように強調する */
.choices button.chosen {
  background-color: var(--yamabuki);
  opacity: 1;
}
.panel button {
  margin: 4px;
}
</style>
