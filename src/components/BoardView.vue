<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import {
  Color,
  Move,
  Position,
  PieceType,
  Square,
  handPieceTypes,
  pieceTypeToStringForBoard,
  rankToKanji,
} from 'tsshogi'
import { t } from '../i18n'

const props = defineProps<{
  sfen: string
  /** 指し手を入力できるか */
  interactive?: boolean
}>()

const emit = defineEmits<{
  move: [usi: string]
}>()

const position = computed(() => {
  const pos = Position.newBySFEN(props.sfen)
  if (!pos) {
    throw new Error(`invalid sfen: ${props.sfen}`)
  }
  return pos
})

/** 選択中の移動元 (盤上のマスまたは持ち駒の種類) */
const selected = ref<Square | PieceType | null>(null)
/** 成り・不成の選択待ちの指し手 */
const pendingPromotion = ref<Move | null>(null)

watch(
  () => [props.sfen, props.interactive],
  () => {
    selected.value = null
    pendingPromotion.value = null
  },
)

const rows = computed(() =>
  Array.from({ length: 9 }, (_, y) =>
    Array.from({ length: 9 }, (_, x) => {
      const square = Square.newByXY(x, y)
      const piece = position.value.board.at(square)
      return {
        square,
        label: piece ? pieceTypeToStringForBoard(piece.type) : '',
        white: piece?.color === Color.WHITE,
        selected: selected.value instanceof Square && selected.value.equals(square),
      }
    }),
  ),
)

function handList(color: Color) {
  const hand = position.value.hand(color)
  return handPieceTypes
    .map((type) => ({
      type,
      count: hand.count(type),
      label: pieceTypeToStringForBoard(type),
      selected: selected.value === type && position.value.color === color,
    }))
    .filter((p) => p.count > 0)
}

const blackHand = computed(() => handList(Color.BLACK))
const whiteHand = computed(() => handList(Color.WHITE))

function isOwnPiece(square: Square): boolean {
  return position.value.board.at(square)?.color === position.value.color
}

function onClickSquare(square: Square) {
  if (!props.interactive || pendingPromotion.value) {
    return
  }
  const from = selected.value
  if (from !== null) {
    const move = position.value.createMove(from, square)
    if (move) {
      const canPromote = position.value.isValidMove(move.withPromote())
      const canNotPromote = position.value.isValidMove(move)
      if (canPromote && canNotPromote) {
        pendingPromotion.value = move
        return
      }
      if (canPromote || canNotPromote) {
        selected.value = null
        emit('move', (canPromote ? move.withPromote() : move).usi)
        return
      }
    }
  }
  selected.value = isOwnPiece(square) && !(from instanceof Square && from.equals(square)) ? square : null
}

function onClickHand(color: Color, type: PieceType) {
  if (!props.interactive || pendingPromotion.value || color !== position.value.color) {
    return
  }
  selected.value = selected.value === type ? null : type
}

function choosePromotion(promote: boolean) {
  const move = pendingPromotion.value
  if (!move) {
    return
  }
  pendingPromotion.value = null
  selected.value = null
  emit('move', (promote ? move.withPromote() : move).usi)
}

function cancelPromotion() {
  pendingPromotion.value = null
  selected.value = null
}
</script>

<template>
  <div class="board-view">
    <div>
      {{ t('whiteHand') }}:
      <span v-if="whiteHand.length === 0">{{ t('none') }}</span>
      <button
        v-for="p in whiteHand"
        :key="p.type"
        type="button"
        :class="{ selected: p.selected }"
        @click="onClickHand(Color.WHITE, p.type)"
      >
        {{ p.label }}{{ p.count > 1 ? p.count : '' }}
      </button>
    </div>
    <table class="board">
      <thead>
        <tr>
          <th v-for="file in [9, 8, 7, 6, 5, 4, 3, 2, 1]" :key="file">{{ file }}</th>
          <th></th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="(row, y) in rows" :key="y">
          <td
            v-for="cell in row"
            :key="cell.square.index"
            :class="{ selected: cell.selected }"
            @click="onClickSquare(cell.square)"
          >
            <span :class="{ white: cell.white }">{{ cell.label }}</span>
          </td>
          <th>{{ rankToKanji(y + 1) }}</th>
        </tr>
      </tbody>
    </table>
    <div>
      {{ t('blackHand') }}:
      <span v-if="blackHand.length === 0">{{ t('none') }}</span>
      <button
        v-for="p in blackHand"
        :key="p.type"
        type="button"
        :class="{ selected: p.selected }"
        @click="onClickHand(Color.BLACK, p.type)"
      >
        {{ p.label }}{{ p.count > 1 ? p.count : '' }}
      </button>
    </div>
    <div>{{ t('toMove', { color: t(position.color === Color.BLACK ? 'black' : 'white') }) }}</div>
    <div v-if="pendingPromotion">
      <button type="button" @click="choosePromotion(true)">{{ t('promote') }}</button>
      <button type="button" @click="choosePromotion(false)">{{ t('notPromote') }}</button>
      <button type="button" @click="cancelPromotion">{{ t('cancel') }}</button>
    </div>
  </div>
</template>

<style scoped>
.board {
  border-collapse: collapse;
}
.board td {
  width: 2em;
  height: 2em;
  border: 1px solid;
  text-align: center;
  cursor: pointer;
}
.selected {
  background: yellow;
}
.white {
  display: inline-block;
  transform: rotate(180deg);
}
</style>
