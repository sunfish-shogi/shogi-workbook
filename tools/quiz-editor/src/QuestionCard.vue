<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { newQuestionId } from '../../../scripts/quiz-validator.mjs'
import { applyUSIMove } from '../../../src/quiz/moves'
import type { LocalizedText, Question } from '../../../src/quiz/types'
import { moveText } from './board'
import EditorBoard from './EditorBoard.vue'
import type { MateResult } from './mate'
import MoveInput from './MoveInput.vue'
import { isLegal, normalizeSfen, positionFor } from './position'

const props = defineProps<{
  index: number
  total: number
  errors: string[]
  mate?: MateResult | 'running' | string
}>()
/** 親が持つデータを直接書き換える */
const question = defineModel<Question>({ required: true })
const emit = defineEmits<{ up: []; down: []; duplicate: []; remove: []; mate: [] }>()

const q = computed(() => question.value)
const mode = ref<'play' | 'edit'>('play')
const typeNames = { move: '1手', sequence: '複数手', choice: '選択' }

// ---- 局面の再生 ----
/** 出題局面から指した手 */
const played = ref<string[]>([])
const message = ref<{ ok: boolean; text: string; usi?: string; step?: number } | null>(null)
watch(
  () => [q.value.sfen, q.value.id],
  () => {
    played.value = []
    message.value = null
  },
)

/** データにある最初の正解をたどった手順 */
const mainLine = computed(() => {
  if (q.value.type === 'move') return q.value.answers.slice(0, 1)
  if (q.value.type === 'sequence') {
    return q.value.steps.flatMap((s) => [s.answers[0], s.reply].filter((u): u is string => !!u))
  }
  return []
})
/** 指した手順の各局面 (指せない手があれば、その手前まで) */
const positions = computed(() => {
  const list = [q.value.sfen ?? '']
  for (const usi of played.value) {
    const next = applyUSIMove(list[list.length - 1], usi)
    if (!next) break
    list.push(next)
  }
  return list
})
const current = computed(() => positions.value[positions.value.length - 1])
const canForward = computed(
  () =>
    played.value.length < mainLine.value.length &&
    played.value.every((usi, i) => usi === mainLine.value[i]),
)
function goTo(n: number) {
  played.value = n > played.value.length ? mainLine.value.slice(0, n) : played.value.slice(0, n)
  message.value = null
}

function answersAt(step: number): string[] | undefined {
  if (q.value.type === 'move') return step === 0 ? q.value.answers : undefined
  if (q.value.type === 'sequence') return q.value.steps[step]?.answers
  return undefined
}

function onMove(usi: string) {
  const text = moveText(current.value, usi)
  const ply = played.value.length
  const step = ply / 2
  const answers = Number.isInteger(step) ? answersAt(step) : undefined
  played.value.push(usi)
  if (!answers) {
    message.value = { ok: true, text }
    return
  }
  if (!answers.includes(usi)) {
    message.value = { ok: false, text: `不正解: ${text}`, usi, step }
    return
  }
  message.value = { ok: true, text: `正解: ${text}` }
  const reply = q.value.type === 'sequence' ? q.value.steps[step].reply : undefined
  if (reply && applyUSIMove(current.value, reply)) played.value.push(reply)
}

function acceptMove(replace: boolean) {
  const m = message.value
  const answers = m?.step !== undefined ? answersAt(m.step) : undefined
  if (!m?.usi || !answers) return
  if (replace) answers.splice(0, answers.length, m.usi)
  else answers.push(m.usi)
  message.value = { ok: true, text: '正解に登録しました' }
}

// ---- 項目の編集 ----
function setSfen(sfen: string) {
  if (sfen || q.value.type !== 'choice') q.value.sfen = sfen
  else delete q.value.sfen
}
/** 入力欄の SFEN。読み取れない場合も、直せるようにそのまま残す */
const inputSfen = (value: string) => setSfen(normalizeSfen(value) ?? value.trim())
const clipboardMessage = ref<{ ok: boolean; text: string } | null>(null)
async function copySfen() {
  try {
    await navigator.clipboard.writeText(q.value.sfen ?? '')
    clipboardMessage.value = { ok: true, text: 'コピーしました' }
  } catch {
    clipboardMessage.value = { ok: false, text: 'コピーできませんでした' }
  }
}
async function pasteSfen() {
  try {
    const sfen = normalizeSfen(await navigator.clipboard.readText())
    if (sfen) setSfen(sfen)
    clipboardMessage.value = sfen
      ? { ok: true, text: '貼り付けました' }
      : { ok: false, text: 'クリップボードの内容を SFEN として読み取れません' }
  } catch {
    clipboardMessage.value = { ok: false, text: 'クリップボードを読み取れません。ブラウザーの許可を確認してください' }
  }
}
function setText(text: LocalizedText, lang: 'ja' | 'en', value: string) {
  if (lang === 'en' && !value) delete text.en
  else text[lang] = value
}
function setExplanation(lang: 'ja' | 'en', value: string) {
  const text = q.value.explanation ?? { ja: '' }
  setText(text, lang, value)
  if (text.ja || text.en) q.value.explanation = text
  else delete q.value.explanation
}
function setReply(step: { reply?: string }, moves: string[]) {
  if (moves.length) step.reply = moves[0]
  else delete step.reply
}
/** 各手番の局面と、応手を指す局面。正解が複数ある場合は、枝分かれした全ての局面を持つ */
const stepPositions = computed(() => {
  const list: { before: string[]; after: string[] }[] = []
  let before = [q.value.sfen ?? '']
  if (q.value.type === 'sequence') {
    for (const { answers, reply } of q.value.steps) {
      const after = advance(before, answers)
      list.push({ before, after })
      before = reply ? advance(after, [reply]) : after
    }
  }
  return list
})
function advance(sfens: string[], moves: string[]): string[] {
  const nexts = sfens.flatMap((sfen) =>
    moves.filter((usi) => isLegal(sfen, usi)).map((usi) => applyUSIMove(sfen, usi)),
  )
  const valid = nexts.filter((sfen) => sfen !== null)
  return valid.length ? valid : sfens
}
const movesText = (sfens: string[], moves: string[]) =>
  moves.map((usi) => moveText(positionFor(sfens, usi), usi)).join('、')
function removeChoice(i: number) {
  if (q.value.type !== 'choice') return
  q.value.choices.splice(i, 1)
  if (q.value.answer > i || q.value.answer >= q.value.choices.length) {
    q.value.answer = Math.max(0, q.value.answer - 1)
  }
}

// ---- 詰みの検査 ----
const mateReport = computed(() => {
  const m = props.mate
  if (!m || typeof m === 'string') return null
  const answers = answersAt(0) ?? []
  const text = (usi: string) => moveText(q.value.sfen ?? '', usi)
  // 正解の手が1手詰の時だけ、別の詰みを問題として扱う
  const isMateQuestion = q.value.type === 'move' && m.one.some((o) => answers.includes(o.usi))
  return {
    one: m.one.map((o) => ({
      text: text(o.usi) + (o.robust ? '' : ' (合駒があれば詰まない)'),
      bad: isMateQuestion && (!answers.includes(o.usi) || !o.robust),
    })),
    three: m.three.map((usi) => ({ text: text(usi), bad: isMateQuestion })),
  }
})
</script>

<template>
  <section class="card" :class="{ 'has-error': errors.length }" :data-question="q.id">
    <header>
      <strong>第{{ index + 1 }}問</strong>
      <span class="type">{{ typeNames[q.type] }}</span>
      <code>{{ q.id }}</code>
      <button type="button" title="問う内容が変わる差し替えをした時に使います" @click="q.id = newQuestionId()">
        新しい ID にする
      </button>
      <span class="spacer"></span>
      <button type="button" :disabled="index === 0" @click="emit('up')">↑</button>
      <button type="button" :disabled="index + 1 === total" @click="emit('down')">↓</button>
      <button type="button" @click="emit('duplicate')">複製</button>
      <button type="button" class="danger" @click="emit('remove')">削除</button>
    </header>
    <ul v-if="errors.length" class="errors">
      <li v-for="e in errors" :key="e">{{ e }}</li>
    </ul>
    <div class="columns">
      <div v-if="q.sfen !== undefined" class="board-column">
        <div class="tools">
          <button type="button" class="mode" @click="((mode = mode === 'play' ? 'edit' : 'play'), goTo(0))">
            {{ mode === 'play' ? '配置を編集' : '編集を終える' }}
          </button>
          <template v-if="mode === 'play'">
            <button type="button" :disabled="!played.length" @click="goTo(0)">出題図</button>
            <button type="button" :disabled="!played.length" @click="goTo(played.length - 1)">◀</button>
            <button type="button" class="forward" :disabled="!canForward" @click="goTo(played.length + 1)">▶</button>
          </template>
        </div>
        <EditorBoard
          :sfen="mode === 'edit' ? q.sfen : current"
          :mode="mode"
          :last-move="played[positions.length - 2]"
          @move="onMove"
          @update:sfen="setSfen"
        />
        <div v-if="message" class="message" :class="{ ng: !message.ok }">
          {{ message.text }}
          <template v-if="message.usi">
            <button type="button" class="accept" @click="acceptMove(false)">正解に追加</button>
            <button type="button" class="replace" @click="acceptMove(true)">この手だけを正解にする</button>
          </template>
        </div>
      </div>
      <div class="fields">
        <div class="field">
          <span>問題文</span>
          <textarea class="text-ja" :value="q.text.ja" rows="2" @input="setText(q.text, 'ja', ($event.target as HTMLTextAreaElement).value)" />
          <textarea lang="en" :value="q.text.en" rows="2" @input="setText(q.text, 'en', ($event.target as HTMLTextAreaElement).value)" />
        </div>
        <div class="field">
          <span>解説</span>
          <textarea :value="q.explanation?.ja" rows="3" @input="setExplanation('ja', ($event.target as HTMLTextAreaElement).value)" />
          <textarea lang="en" :value="q.explanation?.en" rows="3" @input="setExplanation('en', ($event.target as HTMLTextAreaElement).value)" />
        </div>
        <div class="field one">
          <span>SFEN</span>
          <div class="sfen-field">
            <input class="sfen" :value="q.sfen" spellcheck="false" @change="inputSfen(($event.target as HTMLInputElement).value)" />
            <button type="button" class="copy" @click="copySfen">コピー</button>
            <button type="button" class="paste" @click="pasteSfen">貼り付け</button>
          </div>
          <em v-if="clipboardMessage" :class="{ ng: !clipboardMessage.ok }">{{ clipboardMessage.text }}</em>
        </div>

        <div v-if="q.type === 'move'" class="field one">
          <span>正解</span>
          <MoveInput class="answers" :moves="q.answers" :sfens="[q.sfen]" @change="q.answers = $event" />
          <em>{{ movesText([q.sfen], q.answers) }}</em>
        </div>

        <template v-if="q.type === 'sequence'">
          <div v-for="(step, i) in q.steps" :key="i" class="field one">
            <span>{{ i + 1 }}手目</span>
            <div class="step">
              <MoveInput :moves="step.answers" :sfens="stepPositions[i].before" title="正解 (空白区切りで複数)" @change="step.answers = $event" />
              <span>応手</span>
              <MoveInput single :moves="step.reply ? [step.reply] : []" :sfens="stepPositions[i].after" @change="setReply(step, $event)" />
              <button type="button" @click="q.steps.splice(i, 1)">×</button>
            </div>
            <em>
              {{ movesText(stepPositions[i].before, step.answers) }}
              {{ step.reply ? movesText(stepPositions[i].after, [step.reply]) : '' }}
            </em>
          </div>
          <button type="button" @click="q.steps.push({ answers: [] })">手を追加</button>
        </template>

        <template v-if="q.type === 'choice'">
          <div v-for="(choice, i) in q.choices" :key="i" class="choice">
            <input v-model="q.answer" type="radio" :value="i" title="正解" />
            <input :value="choice.ja" @input="setText(choice, 'ja', ($event.target as HTMLInputElement).value)" />
            <input lang="en" :value="choice.en" @input="setText(choice, 'en', ($event.target as HTMLInputElement).value)" />
            <button type="button" @click="removeChoice(i)">×</button>
          </div>
          <button type="button" @click="q.choices.push({ ja: '', en: '' })">選択肢を追加</button>
        </template>

        <div v-if="q.type !== 'choice'" class="mate">
          <button type="button" :disabled="mate === 'running'" @click="emit('mate')">詰みを調べる</button>
          <span v-if="mate === 'running'">調べています…</span>
          <span v-else-if="typeof mate === 'string'" class="ng">{{ mate }}</span>
          <template v-else-if="mateReport">
            <span>
              1手詰:
              <b v-for="m in mateReport.one" :key="m.text" :class="{ ng: m.bad }">{{ m.text }}</b>
              <template v-if="!mateReport.one.length">なし</template>
            </span>
            <span>
              ほかの3手詰:
              <b v-for="m in mateReport.three" :key="m.text" :class="{ ng: m.bad }">{{ m.text }}</b>
              <template v-if="!mateReport.three.length">なし</template>
            </span>
          </template>
        </div>
      </div>
    </div>
  </section>
</template>
