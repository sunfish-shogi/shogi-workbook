<script setup lang="ts">
import { computed, onUnmounted, ref } from 'vue'
import { lt, t } from '../i18n'
import { recordAnswer, recordResult, saveLastSection } from '../progress'
import { loadCourseIndex, loadSection } from '../quiz/loader'
import { applyUSIMove } from '../quiz/moves'
import type { Question, Section } from '../quiz/types'
import BoardView from './BoardView.vue'
import PieceMovesChart from './PieceMovesChart.vue'

const props = defineProps<{
  sectionId: string
}>()

const emit = defineEmits<{
  back: []
  select: [sectionId: string]
}>()

type Status = 'answering' | 'correct' | 'incorrect'

const section = ref<Section | null>(null)
const loadError = ref(false)
const index = ref(0)
const status = ref<Status>('answering')
const correctCount = ref(0)
const finished = ref(false)
/** 次のセクションの ID (最後のセクションの場合は undefined) */
const nextSectionId = ref<string | undefined>()
/** 現在表示している局面 */
const sfen = ref<string | undefined>()
/** 複数手入力の問題で次に入力する手のインデックス */
const step = ref(0)
/** 選択した選択肢のインデックス */
const selectedChoice = ref<number | null>(null)

/** 駒の動きの一覧を盤に重ねて表示しているか */
const showMoves = ref(false)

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
  showMoves.value = false
  sfen.value = question.value?.sfen
}

function start() {
  index.value = 0
  correctCount.value = 0
  finished.value = false
  startQuestion()
}

saveLastSection(props.sectionId)

loadSection(props.sectionId)
  .then((s) => {
    section.value = s
    start()
  })
  .catch(() => {
    loadError.value = true
  })

loadCourseIndex()
  .then(({ courses }) => {
    // コースの最後のセクションの次は、次のコースの最初のセクションとする
    const sections = courses.flatMap((c) => c.sections)
    const i = sections.findIndex((s) => s.id === props.sectionId)
    nextSectionId.value = i >= 0 ? sections[i + 1]?.id : undefined
  })
  .catch(() => {
    // 一覧を取得できない場合は、次のセクションへのボタンを表示しない
  })

function judge(correct: boolean) {
  status.value = correct ? 'correct' : 'incorrect'
  if (correct) {
    correctCount.value++
  }
  if (question.value) {
    recordAnswer(question.value.id, correct)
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
        <span v-if="!finished && question" class="number">
          {{ t('questionNumber', { n: index + 1 }) }}
          <small>{{ t('progress', { n: index + 1, total }) }}</small>
        </span>
        <button
          v-if="!finished && sfen"
          type="button"
          class="moves-button"
          :aria-expanded="showMoves"
          @click="showMoves = !showMoves"
        >
          {{ t('pieceMoves') }}
        </button>
      </div>
      <div v-if="finished" class="result paper">
        <h3>{{ t('result') }}</h3>
        <p class="score">{{ t('score', { correct: correctCount, total }) }}</p>
        <p class="criteria">{{ t('passingCriteria', { minCorrect: section.passing.minCorrect }) }}</p>
        <p>
          <span class="stamp result-stamp" :class="{ sumi: !passed }">
            {{ passed ? t('cleared') : t('notCleared') }}
          </span>
        </p>
        <p class="result-message">{{ passed ? t('passed') : t('failed') }}</p>
        <p class="result-buttons">
          <button
            v-if="passed && nextSectionId"
            type="button"
            class="primary"
            @click="emit('select', nextSectionId)"
          >
            {{ t('nextSection') }}
          </button>
          <button type="button" :class="{ primary: !passed }" @click="start">{{ t('retry') }}</button>
          <button type="button" :class="{ primary: passed && !nextSectionId }" @click="emit('back')">
            {{ t('back') }}
          </button>
        </p>
      </div>
      <div v-else-if="question" class="question" :class="{ 'with-board': !!sfen }">
        <p class="text warabanshi">{{ lt(question.text) }}</p>
        <div v-if="sfen" class="board-area">
          <BoardView
            class="board"
            :class="{ covered: showMoves }"
            :sfen="sfen"
            :interactive="question.type !== 'choice' && status === 'answering' && !waitingReply"
            @move="onMove"
          />
        </div>
        <PieceMovesChart v-if="sfen && showMoves" class="moves" @close="showMoves = false" />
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
          <div v-if="status !== 'answering'" class="feedback">
            <span class="stamp judge" :class="{ sumi: status !== 'correct' }">
              {{ status === 'correct' ? t('correct') : t('incorrect') }}
            </span>
            <div v-if="question.explanation" class="explanation">
              <span class="explanation-label">{{ t('explanation') }}</span>
              {{ lt(question.explanation) }}
            </div>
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
  font-size: 1.4em;
}
.number {
  font-family: var(--font-mincho);
  font-weight: bold;
}
.number small {
  margin-left: 4px;
  color: var(--sumi-light);
  font-family: var(--font-gothic);
  font-weight: normal;
}
.moves-button {
  padding: 2px 10px;
  font-size: 0.85em;
}
.moves-button[aria-expanded='true'] {
  background-color: var(--keyaki);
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
  margin: 4px auto 8px;
  max-width: 32em;
  font-weight: bold;
  text-align: left;
}
.board-area {
  grid-area: board;
  min-height: 0;
  min-width: 0;
  container-type: size;
  isolation: isolate; /* 盤の中の z-index が、重ねて表示する結果より手前に出ないようにする */
  display: flex;
  justify-content: center;
}
/* 盤の端の文字が一覧の外にはみ出して見えないように、開いている間は隠す (大きさは保つ) */
.board.covered {
  visibility: hidden;
}
.moves {
  grid-area: board;
  min-height: 0;
  min-width: 0;
  z-index: 11; /* 画面の下部に重ねる結果よりも手前に出す */
}
.panel {
  grid-area: panel;
}
.panel p {
  margin: 4px 0;
}
.choices {
  /* 板の幅をいちばん長い選択肢に揃える */
  display: grid;
  justify-content: center;
  gap: 8px;
  margin: 8px 0;
}
.choices button {
  min-width: 12em;
  background-image: none; /* 読みやすさを優先し、木目を付けない */
}
/* 選択した選択肢は解答後も分かるように強調する */
.choices button.chosen {
  background-color: var(--keyaki);
  opacity: 1;
}
.panel button {
  margin: 4px;
}
.feedback {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  margin: 8px 0;
}
.judge {
  font-size: 1.1em;
}
/* 正解・合格の時は、判を押すように朱印を表示する */
@media (prefers-reduced-motion: no-preference) {
  .stamp:not(.sumi) {
    animation: press 0.32s ease-in;
  }
}
@keyframes press {
  from {
    scale: 1.6;
    opacity: 0;
  }
  60% {
    scale: 0.92;
    opacity: 1;
  }
  to {
    scale: 1;
  }
}
.explanation {
  max-width: 32em;
  padding: 6px 12px;
  border-left: 4px solid var(--yamabuki);
  background-color: rgba(246, 241, 227, 0.8);
  text-align: left;
}
.explanation-label {
  display: block;
  color: var(--sumi-light);
  font-size: 0.85em;
  font-weight: bold;
}
.result {
  align-self: center;
  width: min(100%, 420px);
  margin: 16px 0;
  box-sizing: border-box;
}
.result h3 {
  margin: 4px 0;
}
.result p {
  margin: 8px 0;
}
.result-buttons {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}
.result-buttons button {
  min-width: 12em;
}
.score {
  font-family: var(--font-mincho);
  font-size: 1.6em;
  font-weight: bold;
}
.criteria {
  color: var(--sumi-light);
  font-size: 0.9em;
}
.result-stamp {
  font-size: 1.4em;
}
.result-message {
  font-weight: bold;
}
/* 縦長の画面では、盤ができるだけ大きく残るように選択肢と結果を詰めて並べる */
@media not ((min-aspect-ratio: 1/1) and (min-width: 640px)) {
  /* 「駒の動き」のボタンまで 1 行に収める */
  .heading {
    align-items: center;
    gap: 2px 8px;
  }
  .heading h2 {
    font-size: 1.15em;
    letter-spacing: 0;
  }
  .moves-button {
    padding: 1px 8px;
    font-size: 0.8em;
  }
  .question.with-board {
    /* 収まらない場合は盤を縮めすぎず、スクロールさせる */
    grid-template-rows: auto minmax(min(320px, 60dvh), 1fr) auto;
  }
  .with-board .text {
    margin-bottom: 12px;
    padding: 4px 12px;
    font-size: 0.95em;
    line-height: 1.45;
  }
  .with-board .choices {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 0 4px;
    margin: 4px 0 0;
  }
  .with-board .choices button {
    min-width: 0;
    padding: 4px 14px;
  }
  /* 解答の前後で盤の大きさが変わらないように、結果は画面の下部に重ねて表示する */
  .with-board .feedback {
    position: fixed;
    right: 0;
    bottom: 0;
    left: 0;
    z-index: 10;
    display: grid;
    /* 盤をなるべく隠さないように、解説の右に朱印とボタンを縦に並べて高さを抑える */
    grid-template-columns: minmax(0, 1fr) auto;
    grid-template-rows: 1fr auto;
    gap: 4px 10px;
    margin: 0;
    padding: 8px max(10px, calc(50% - 320px)) calc(8px + env(safe-area-inset-bottom));
    border-top: 4px double var(--ink);
    background-color: var(--washi);
    box-shadow: 0 -3px 8px rgba(59, 47, 42, 0.25);
  }
  .with-board .judge {
    grid-column: 2;
    grid-row: 1;
    place-self: center;
    font-size: 0.9em;
  }
  .with-board .explanation {
    grid-column: 1;
    grid-row: 1 / 3;
    align-self: center;
    max-width: none;
    padding: 4px 10px;
    font-size: 0.9em;
    line-height: 1.45;
  }
  .with-board .feedback button {
    grid-column: 2;
    grid-row: 2;
    justify-self: center;
    margin: 0 0 4px;
    padding: 4px 14px;
  }
}
</style>
