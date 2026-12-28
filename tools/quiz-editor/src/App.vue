<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, toRaw, watch } from 'vue'
import { newQuestionId, validateQuizzes } from '../../../scripts/quiz-validator.mjs'
import type { CourseIndex, Question, Section } from '../../../src/quiz/types'
import type { MateResult } from './mate'
import QuestionCard from './QuestionCard.vue'

/** saved は最後に読み込んだ (保存した) 内容 */
type Entry = { section: Section; saved: string; version: string }

const index = ref<CourseIndex | null>(null)
const entries = ref<Record<string, Entry>>({})
const selectedId = ref(location.hash.slice(1))
const status = ref('')
const errors = ref<string[]>([])

const entry = computed<Entry | undefined>(() => entries.value[selectedId.value])
const isDirty = (e: Entry | undefined) => !!e && JSON.stringify(e.section) !== e.saved
const dirtyIds = computed(() => Object.keys(entries.value).filter((id) => isDirty(entries.value[id])))

/** ファイルを読み込む。編集中のセクションは上書きしない (force に指定したものを除く) */
async function load(force?: string) {
  try {
    const res = await fetch('/api/quizzes')
    const data = await res.json()
    if (!res.ok) throw new Error(data.error)
    index.value = data.index
    for (const { section, version } of data.sections as { section: Section; version: string }[]) {
      const old = entries.value[section.id]
      if (old && (old.version === version || isDirty(old)) && section.id !== force) continue
      entries.value[section.id] = { section, saved: JSON.stringify(section), version }
    }
    if (!entries.value[selectedId.value]) selectedId.value = index.value!.courses[0].sections[0].id
  } catch (e) {
    status.value = `読み込めませんでした: ${e}`
  }
}

let saving = false
async function save() {
  if (saving) return
  saving = true
  const failed: string[] = []
  const ids = [...dirtyIds.value]
  for (const id of ids) {
    const e = entries.value[id]
    const content = JSON.stringify(e.section)
    try {
      const res = await fetch(`/api/quizzes/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ section: JSON.parse(content), version: e.version }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      e.version = data.version
      e.saved = content
    } catch (error) {
      failed.push(`${id}: ${error instanceof Error ? error.message : error}`)
    }
  }
  saving = false
  status.value = failed.length
    ? `保存できませんでした (${failed.join(' / ')})`
    : `${new Date().toLocaleTimeString()} に ${ids.length} 件のセクションを保存しました`
  await load()
}

function revert() {
  if (isDirty(entry.value) && !confirm('このセクションの変更を捨てて、ファイルの内容に戻しますか？')) return
  load(selectedId.value)
}

// ---- 検証 (npm run validate:quizzes と同じ処理) ----
let timer: ReturnType<typeof setTimeout> | undefined
watch(
  [index, entries],
  () => {
    clearTimeout(timer)
    timer = setTimeout(() => {
      if (!index.value) return
      const raw = JSON.parse(JSON.stringify(entries.value)) as Record<string, Entry>
      try {
        errors.value = validateQuizzes(toRaw(index.value), (id) => raw[id].section)
      } catch (e) {
        errors.value = [`検証できませんでした: ${e}`]
      }
    }, 200)
  },
  { deep: true },
)
const errorsOf = (prefix: string) => errors.value.filter((e) => e.startsWith(prefix))
const sectionErrors = (id: string) =>
  errors.value.filter((e) => e.startsWith(`${id}[`) || e.startsWith(`${id}:`) || e.startsWith(`${id}.`))
/** 個々の問題に結び付かないエラー */
const otherErrors = computed(() => errors.value.filter((e) => !/^[\w-]+\[\d+\]/.test(e)))

// ---- 問題の追加・並び替え ----
const questions = computed(() => entry.value?.section.questions ?? [])
const initialSfen = 'lnsgkgsnl/1r5b1/ppppppppp/9/9/9/PPPPPPPPP/1B5R1/LNSGKGSNL b - 1'
function add(type: Question['type']) {
  const base = { id: newQuestionId(), text: { ja: '', en: '' } }
  const explanation = { ja: '', en: '' }
  if (type === 'move') {
    questions.value.push({ ...base, type, sfen: initialSfen, answers: [], explanation })
  } else if (type === 'sequence') {
    questions.value.push({ ...base, type, sfen: initialSfen, steps: [{ answers: [] }], explanation })
  } else {
    const choices = [{ ja: '', en: '' }, { ja: '', en: '' }]
    questions.value.push({ ...base, type, choices, answer: 0, explanation })
  }
}
function moveQuestion(from: number, to: number) {
  questions.value.splice(to, 0, ...questions.value.splice(from, 1))
}
function duplicate(i: number) {
  const copy = JSON.parse(JSON.stringify(questions.value[i])) as Question
  questions.value.splice(i + 1, 0, { ...copy, id: newQuestionId() })
}
function remove(i: number) {
  if (confirm(`第${i + 1}問を削除しますか？`)) questions.value.splice(i, 1)
}

// ---- 詰みの検査 ----
type MateState = { sfen: string; result: MateResult | 'running' | string }
const mates = ref<Record<string, MateState>>({})
const worker = new Worker(new URL('./mate.worker.ts', import.meta.url), { type: 'module' })
const requests = new Map<number, string>()
let requestKey = 0
worker.onmessage = ({ data }) => {
  const id = requests.get(data.key)
  requests.delete(data.key)
  // 調べている間に局面が変わっていても、表示する時に sfen を比べるので問題ない
  if (id && mates.value[id]) mates.value[id].result = data.result ?? data.error
}
function checkMate(q: Question) {
  if (!q.sfen || mateOf(q) === 'running') return
  mates.value[q.id] = { sfen: q.sfen, result: 'running' }
  requests.set(++requestKey, q.id)
  worker.postMessage({ key: requestKey, sfen: q.sfen })
}
function mateOf(q: Question) {
  const m = mates.value[q.id]
  return m && m.sfen === q.sfen ? m.result : undefined
}
function checkAllMates() {
  for (const q of questions.value) if (q.type === 'move') checkMate(q)
}

// ---- 画面全体 ----
function select(id: string) {
  selectedId.value = id
  window.scrollTo(0, 0)
}
watch(selectedId, (id) => history.replaceState(null, '', `#${id}`))
const onKey = (e: KeyboardEvent) => {
  if ((e.ctrlKey || e.metaKey) && e.key === 's') {
    e.preventDefault()
    // 入力中の項目を確定させてから保存する
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
    save()
  }
}
const onUnload = (e: BeforeUnloadEvent) => {
  if (dirtyIds.value.length) e.preventDefault()
}
const onFocus = () => load()
onMounted(() => {
  load()
  window.addEventListener('keydown', onKey)
  window.addEventListener('beforeunload', onUnload)
  window.addEventListener('focus', onFocus)
})
onUnmounted(() => {
  worker.terminate()
  window.removeEventListener('keydown', onKey)
  window.removeEventListener('beforeunload', onUnload)
  window.removeEventListener('focus', onFocus)
})
</script>

<template>
  <nav>
    <template v-for="course in index?.courses" :key="course.id">
      <h2>{{ course.title.ja }}</h2>
      <button
        v-for="(s, i) in course.sections"
        :key="s.id"
        type="button"
        :class="{ selected: s.id === selectedId }"
        @click="select(s.id)"
      >
        {{ i + 1 }}. {{ entries[s.id]?.section.title.ja }}
        <span v-if="dirtyIds.includes(s.id)" class="dirty" title="未保存">●</span>
        <span v-if="sectionErrors(s.id).length" class="ng">{{ sectionErrors(s.id).length }}件</span>
      </button>
    </template>
  </nav>
  <main>
    <div class="toolbar">
      <button type="button" class="save" :disabled="!dirtyIds.length" @click="save">
        保存<template v-if="dirtyIds.length"> ({{ dirtyIds.length }})</template>
      </button>
      <button type="button" @click="revert">ファイルから読み直す</button>
      <button type="button" @click="checkAllMates">1手の問題の詰みをまとめて調べる</button>
      <span class="status">{{ status }}</span>
      <span :class="errors.length ? 'ng' : 'ok'">{{ errors.length ? `エラー ${errors.length} 件` : 'エラーなし' }}</span>
    </div>
    <ul v-if="otherErrors.length" class="errors">
      <li v-for="e in otherErrors" :key="e">{{ e }}</li>
    </ul>
    <template v-if="entry">
      <div class="section-fields">
        <label>セクション名 <input v-model="entry.section.title.ja" /></label>
        <label>英語 <input v-model="entry.section.title.en" lang="en" /></label>
        <label>
          合格 <input v-model.number="entry.section.passing.minCorrect" type="number" min="0" :max="questions.length" />
          / {{ questions.length }}問
        </label>
        <code>{{ entry.section.id }}.json</code>
      </div>
      <QuestionCard
        v-for="(q, i) in questions"
        :key="q.id"
        v-model="questions[i]"
        :index="i"
        :total="questions.length"
        :errors="errorsOf(`${selectedId}[${i}]`)"
        :mate="mateOf(q)"
        @up="moveQuestion(i, i - 1)"
        @down="moveQuestion(i, i + 1)"
        @duplicate="duplicate(i)"
        @remove="remove(i)"
        @mate="checkMate(q)"
      />
      <div class="tools">
        <button type="button" @click="add('move')">1手の問題を追加</button>
        <button type="button" @click="add('sequence')">複数手の問題を追加</button>
        <button type="button" @click="add('choice')">選択の問題を追加</button>
      </div>
    </template>
  </main>
</template>
