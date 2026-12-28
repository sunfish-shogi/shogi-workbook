<script setup lang="ts">
// 確認と編集のための簡素な盤。play では合法手だけを指せる。edit では駒を自由に動かせる。
import { Position } from 'tsshogi'
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import {
  canPromote,
  formatBoard,
  handKinds,
  parseBoard,
  pieceName,
  squareName,
  type Board,
  type Piece,
  type Side,
} from './board'

const props = defineProps<{ sfen: string; mode: 'play' | 'edit'; lastMove?: string }>()
const emit = defineEmits<{ move: [usi: string]; 'update:sfen': [sfen: string] }>()

type Picked =
  | { type: 'square'; x: number; y: number }
  | { type: 'hand'; side: Side; kind: string }
  | { type: 'new'; side: Side; kind: string }

const board = computed(() => parseBoard(props.sfen))
const picked = ref<Picked | null>(null)
/** 成り・不成の選択待ちの指し手 (成らない手) */
const pending = ref('')

function clear() {
  picked.value = null
  pending.value = ''
}
watch(() => [props.sfen, props.mode], () => {
  // 駒箱から続けて配置できるように、駒箱の選択だけは残す
  if (props.mode === 'play' || picked.value?.type !== 'new') clear()
})

const onKey = (e: KeyboardEvent) => e.key === 'Escape' && clear()
onMounted(() => window.addEventListener('keydown', onKey))
onUnmounted(() => window.removeEventListener('keydown', onKey))

const palette = ['k', ...handKinds]
const pickedPiece = computed(() => {
  const p = picked.value
  return p?.type === 'square' ? board.value?.squares[p.y][p.x] : undefined
})
const isPicked = (p: Picked) => JSON.stringify(p) === JSON.stringify(picked.value)
const lastTo = computed(() => props.lastMove?.slice(2, 4))

/** 局面の写しを変更して通知する */
function edit(change: (b: Board) => void) {
  const b = parseBoard(props.sfen)
  if (!b) return
  change(b)
  emit('update:sfen', formatBoard(b))
}
const addHand = (b: Board, side: Side, kind: string, n: number) => {
  b.hands[side][kind] = Math.max(0, (b.hands[side][kind] ?? 0) + n)
}

function clickSquare(x: number, y: number) {
  if (props.mode === 'edit') editSquare(x, y)
  else playSquare(x, y)
}

function editSquare(x: number, y: number) {
  const p = picked.value
  if (!p) {
    if (board.value?.squares[y][x]) picked.value = { type: 'square', x, y }
    return
  }
  if (p.type === 'square' && p.x === x && p.y === y) {
    clear()
    return
  }
  edit((b) => {
    let piece: Piece | null
    if (p.type === 'square') {
      piece = b.squares[p.y][p.x]
      b.squares[p.y][p.x] = null
    } else {
      piece = { side: p.side, kind: p.kind, promoted: false }
      if (p.type === 'hand') addHand(b, p.side, p.kind, -1)
    }
    b.squares[y][x] = piece
  })
}

function playSquare(x: number, y: number) {
  const to = squareName(x, y)
  const p = picked.value
  pending.value = ''
  if (p && p.type !== 'new') {
    const usi = p.type === 'square' ? squareName(p.x, p.y) + to : `${p.kind.toUpperCase()}*${to}`
    const position = Position.newBySFEN(props.sfen)
    const valid = (u: string) => {
      const move = position?.createMoveByUSI(u)
      return !!move && position!.isValidMove(move)
    }
    const plain = valid(usi)
    const promoted = p.type === 'square' && valid(usi + '+')
    if (plain && promoted) {
      pending.value = usi
      return
    }
    if (plain || promoted) {
      clear()
      emit('move', promoted ? usi + '+' : usi)
      return
    }
  }
  const own = board.value?.squares[y][x]?.side === board.value?.turn
  picked.value = own && !(p?.type === 'square' && p.x === x && p.y === y) ? { type: 'square', x, y } : null
}

function choosePromotion(suffix: string) {
  const usi = pending.value + suffix
  clear()
  emit('move', usi)
}

function clickHandPiece(side: Side, kind: string) {
  if (props.mode === 'edit' && picked.value && !isPicked({ type: 'hand', side, kind })) {
    clickHandArea(side)
    return
  }
  if (props.mode === 'play' && side !== board.value?.turn) return
  pending.value = ''
  const next: Picked = { type: 'hand', side, kind }
  picked.value = isPicked(next) ? null : next
}

/** 選んでいる駒を駒台へ移す */
function clickHandArea(side: Side) {
  const p = picked.value
  if (props.mode !== 'edit' || !p) return
  const kind = p.type === 'square' ? pickedPiece.value?.kind : p.kind
  if (!kind || kind === 'k') return
  edit((b) => {
    if (p.type === 'square') b.squares[p.y][p.x] = null
    if (p.type === 'hand') addHand(b, p.side, kind, -1)
    addHand(b, side, kind, 1)
  })
}

function changePicked(change: (piece: Piece) => Piece | null) {
  const p = picked.value
  if (p?.type !== 'square') return
  edit((b) => {
    const piece = b.squares[p.y][p.x]
    if (piece) b.squares[p.y][p.x] = change(piece)
  })
}

function removePicked() {
  const p = picked.value
  if (p?.type === 'hand') edit((b) => addHand(b, p.side, p.kind, -1))
  else changePicked(() => null)
}

function removeAt(x: number, y: number) {
  if (props.mode === 'edit') edit((b) => (b.squares[y][x] = null))
}
</script>

<template>
  <div v-if="!board" class="invalid">SFEN を読み取れません</div>
  <div v-else class="editor-board" :class="mode">
    <template v-for="side in ['w', 'b'] as const" :key="side">
      <div class="hand" :class="{ turn: board.turn === side }" :style="{ order: side === 'w' ? 0 : 2 }" @click="clickHandArea(side)">
        <span>{{ side === 'w' ? '☖' : '☗' }}</span>
        <template v-for="kind in handKinds" :key="kind">
          <button
            v-if="board.hands[side][kind]"
            type="button"
            class="hand-piece"
            :class="{ picked: isPicked({ type: 'hand', side, kind }) }"
            :data-hand="side + kind"
            @click.stop="clickHandPiece(side, kind)"
          >
            {{ pieceName(kind) }}<small v-if="board.hands[side][kind] > 1">{{ board.hands[side][kind] }}</small>
          </button>
        </template>
      </div>
    </template>
    <div class="grid">
      <span v-for="n in 9" :key="'f' + n" class="label">{{ 10 - n }}</span><span></span>
      <template v-for="(row, y) in board.squares" :key="y">
        <div
          v-for="(piece, x) in row"
          :key="x"
          class="square"
          :class="{
            picked: isPicked({ type: 'square', x, y }),
            last: lastTo === squareName(x, y),
          }"
          :data-square="squareName(x, y)"
          @click="clickSquare(x, y)"
          @contextmenu.prevent="removeAt(x, y)"
        >
          <span v-if="piece" class="piece" :class="{ white: piece.side === 'w', promoted: piece.promoted }">{{
            pieceName(piece.kind, piece.promoted)
          }}</span>
        </div>
        <span class="label">{{ '一二三四五六七八九'[y] }}</span>
      </template>
    </div>
    <div v-if="pending" class="tools" style="order: 3">
      <button type="button" class="promote" @click="choosePromotion('+')">成る</button>
      <button type="button" class="not-promote" @click="choosePromotion('')">成らない</button>
    </div>
    <div v-if="mode === 'edit'" class="tools" style="order: 3">
      <div v-for="side in ['b', 'w'] as const" :key="side">
        {{ side === 'b' ? '☗' : '☖' }}
        <button
          v-for="kind in palette"
          :key="kind"
          type="button"
          class="palette"
          :class="{ picked: isPicked({ type: 'new', side, kind }) }"
          :data-palette="side + kind"
          @click="picked = isPicked({ type: 'new', side, kind }) ? null : { type: 'new', side, kind }"
        >
          {{ pieceName(kind) }}
        </button>
      </div>
      <button
        type="button"
        :disabled="!pickedPiece || !canPromote(pickedPiece.kind)"
        @click="changePicked((p) => ({ ...p, promoted: !p.promoted }))"
      >
        成／不成
      </button>
      <button
        type="button"
        :disabled="!pickedPiece"
        @click="changePicked((p) => ({ ...p, side: p.side === 'b' ? 'w' : 'b' }))"
      >
        先後
      </button>
      <button type="button" :disabled="!picked || picked.type === 'new'" @click="removePicked">消す</button>
      <button type="button" @click="edit((b) => (b.turn = b.turn === 'b' ? 'w' : 'b'))">手番を変える</button>
      <p class="hint">駒を選んで移動先を押します。右クリックで消えます。Esc で選択を解除します。</p>
    </div>
  </div>
</template>
