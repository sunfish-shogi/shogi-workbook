<script setup lang="ts">
// 指し手の入力欄。データは USI 形式だが、入力しやすい CSA 形式で表示・入力する
import { computed, ref, watch } from 'vue'
import { parseMoveInput, usiToCsa } from './board'
import { isLegal, positionFor } from './position'

const props = defineProps<{
  moves: string[]
  /** 指し手を入力する局面の候補 (複数の正解で枝分かれする場合は 2 つ以上になる) */
  sfens: string[]
  /** 1 手だけを入力する欄か */
  single?: boolean
}>()
const emit = defineEmits<{ change: [moves: string[]] }>()

const formatted = computed(() =>
  props.moves.map((usi) => usiToCsa(positionFor(props.sfens, usi), usi) ?? usi).join(' '),
)
const text = ref('')
const error = ref('')
function reset() {
  text.value = formatted.value
  error.value = ''
}
watch(formatted, reset, { immediate: true })

function parse(token: string): string | null {
  const candidates = props.sfens.map((sfen) => ({ sfen, usi: parseMoveInput(sfen, token) }))
  return (candidates.find((c) => c.usi && isLegal(c.sfen, c.usi)) ?? candidates.find((c) => c.usi))?.usi ?? null
}

function commit() {
  const tokens = text.value.split(/[\s,、]+/).filter(Boolean)
  const moves = tokens.map(parse)
  const bad = tokens.filter((_, i) => !moves[i])
  if (bad.length || (props.single && tokens.length > 1)) {
    error.value = bad.length
      ? `反映していません。読み取れないか、局面の駒と合いません: ${bad.join(' ')}`
      : '反映していません。応手は 1 手だけです'
    return
  }
  emit('change', moves as string[])
  reset()
}
</script>

<template>
  <div>
    <input v-model="text" class="move-input" spellcheck="false" placeholder="例: 2423NG 0052KI" @change="commit" />
    <div v-if="error" class="ng">{{ error }}</div>
  </div>
</template>
