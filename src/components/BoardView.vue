<script setup lang="ts">
// ShogiHome (https://github.com/sunfish-shogi/shogihome) のポートレイト盤レイアウトを再現した盤面。
// 座標系とパラメーターは ShogiHome の src/renderer/view/primitive/board/params.ts に合わせている。
import { computed, ref, watch } from 'vue'
import { Color, Move, Position, PieceType, Square, handPieceTypes } from 'tsshogi'
import { t } from '../i18n'

const props = defineProps<{
  sfen: string
  /** 指し手を入力できるか */
  interactive?: boolean
}>()

const emit = defineEmits<{
  move: [usi: string]
}>()

// ---- レイアウトパラメーター (ShogiHome の portraitViewParams などと同じ値) ----
const frame = { width: 878, height: 1168 }
const pieceSize = { width: 88, height: 93 }
const board = {
  x: 0,
  y: 104,
  width: 878,
  height: 960,
  squareWidth: 94.85,
  squareHeight: 104,
  leftSquarePadding: 12.6,
  topSquarePadding: 12.8,
  leftPiecePadding: 16.0,
  topPiecePadding: 18.5,
  leftLabelPadding: 16.0,
  labelFontSize: 24,
}
const hand = {
  black: { x: 0, y: 1064 },
  white: { x: 214, y: 0 },
  width: 664,
  height: 104,
  squareWidth: 94.85,
  squareHeight: 104,
  leftPiecePadding: 3.4,
  topPiecePadding: 5.7,
}
const turnLabel = {
  black: { x: 664, y: 1068 },
  white: { x: 0, y: 54 },
  width: 214,
  height: 50,
  fontSize: 30,
}
const playerName = {
  black: { x: 664, y: 1116 },
  white: { x: 0, y: 0 },
  width: 214,
  height: 52,
  fontSize: 25,
}

const assetBase = `${import.meta.env.BASE_URL}shogihome`
const boardImage = `${assetBase}/board/wood_light2.webp`
const standImage = `${assetBase}/stand/wood_dark.webp`

/** 駒画像の URL (先手の玉は「玉」、後手の玉は「王」の画像を使う) */
function pieceImage(color: Color, type: PieceType): string {
  const name = color === Color.BLACK && type === PieceType.KING ? 'king2' : type
  const snake = name.replace(/([A-Z])/g, '_$1').toLowerCase()
  return `${assetBase}/piece/hitomoji_wood/${color}_${snake}.png`
}

/** フレーム座標 (frame.width x frame.height) を % 指定のスタイルに変換する */
function rect(x: number, y: number, width: number, height: number) {
  return {
    left: `${(x / frame.width) * 100}%`,
    top: `${(y / frame.height) * 100}%`,
    width: `${(width / frame.width) * 100}%`,
    height: `${(height / frame.height) * 100}%`,
  }
}

/** フレームの幅を基準にしたフォントサイズ */
function fontSize(size: number): string {
  return `${(size / frame.width) * 100}cqw`
}

// ---- 局面 ----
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

function squareRect(square: Square) {
  return rect(
    board.x + board.leftSquarePadding + board.squareWidth * square.x,
    board.y + board.topSquarePadding + board.squareHeight * square.y,
    board.squareWidth,
    board.squareHeight,
  )
}

const squares = computed(() =>
  Square.all.map((square) => {
    const piece = position.value.board.at(square)
    return {
      square,
      style: squareRect(square),
      selected: selected.value instanceof Square && selected.value.equals(square),
      piece: piece && {
        image: pieceImage(piece.color, piece.type),
        style: rect(
          board.x + board.leftPiecePadding + board.squareWidth * square.x,
          board.y + board.topPiecePadding + board.squareHeight * square.y,
          pieceSize.width,
          pieceSize.height,
        ),
      },
    }
  }),
)

const rankChars = ['一', '二', '三', '四', '五', '六', '七', '八', '九']
const labels = computed(() => {
  const fs = board.labelFontSize
  const result: { id: string; text: string; style: Record<string, string> }[] = []
  for (let rank = 1; rank <= 9; rank++) {
    const x = board.width - board.leftLabelPadding * 0.5 - fs * 0.5
    const y = board.topSquarePadding + (rank - 0.5) * board.squareHeight - fs * 0.5
    result.push({
      id: `rank${rank}`,
      text: rankChars[rank - 1],
      style: rect(board.x + x, board.y + y, fs, fs),
    })
  }
  for (let file = 1; file <= 9; file++) {
    const x = board.leftLabelPadding + (9.5 - file) * board.squareWidth - fs * 0.5
    const y = board.topSquarePadding * 0.7 - fs * 0.6
    result.push({
      id: `file${file}`,
      text: String(file),
      style: rect(board.x + x, board.y + y, fs, fs),
    })
  }
  return result
})

/** 盤の罫線 (盤の座標系) */
const grid = (() => {
  const left = board.leftSquarePadding
  const top = board.topSquarePadding
  const right = left + board.squareWidth * 9
  const bottom = top + board.squareHeight * 9
  const lines: { x1: number; y1: number; x2: number; y2: number }[] = []
  for (let i = 1; i < 9; i++) {
    const x = left + board.squareWidth * i
    const y = top + board.squareHeight * i
    lines.push({ x1: x, y1: top, x2: x, y2: bottom })
    lines.push({ x1: left, y1: y, x2: right, y2: y })
  }
  const stars = [3, 6].flatMap((i) =>
    [3, 6].map((j) => ({ cx: left + board.squareWidth * i, cy: top + board.squareHeight * j })),
  )
  return { left, top, width: right - left, height: bottom - top, lines, stars }
})()

function handPieces(color: Color) {
  const h = position.value.hand(color)
  const base = hand[color]
  const types = handPieceTypes.filter((type) => h.count(type) > 0)
  return types.map((type, i) => {
    // 先手は左から、後手は右から並べる
    const index = color === Color.BLACK ? i : handPieceTypes.length - i - 1
    const left = base.x + hand.squareWidth * index
    const count = h.count(type)
    const numberOffset = hand.squareWidth * (count < 10 ? 0.6 : 0.3)
    return {
      type,
      count,
      image: pieceImage(color, type),
      squareStyle: rect(left, base.y, hand.squareWidth, hand.squareHeight),
      pieceStyle: rect(
        left + hand.leftPiecePadding,
        base.y + hand.topPiecePadding,
        pieceSize.width,
        pieceSize.height,
      ),
      numberStyle: {
        ...rect(
          left + numberOffset,
          base.y + hand.squareHeight * 0.5,
          hand.squareWidth - numberOffset,
          hand.squareHeight * 0.5,
        ),
        'font-size': fontSize(40),
      },
      selected: selected.value === type && position.value.color === color,
    }
  })
}

const blackHand = computed(() => handPieces(Color.BLACK))
const whiteHand = computed(() => handPieces(Color.WHITE))

/** 成り・不成の選択肢 (ShogiHome の PromotionSelectorStyle.HORIZONTAL と同じ配置) */
const promotionSelector = computed(() => {
  const move = pendingPromotion.value
  if (!move) {
    return null
  }
  const sx = move.to.x
  const x1 =
    board.x +
    board.leftSquarePadding +
    board.squareWidth * (sx === 0 ? 0 : sx === 8 ? 7 : sx - 0.5)
  const y = board.y + board.topSquarePadding + board.squareHeight * move.to.y
  const promoted = move.withPromote()
  return {
    promote: {
      image: pieceImage(move.color, promotedType(move.pieceType)),
      style: rect(x1, y, board.squareWidth, board.squareHeight),
      move: promoted,
    },
    notPromote: {
      image: pieceImage(move.color, move.pieceType),
      style: rect(x1 + board.squareWidth, y, board.squareWidth, board.squareHeight),
      move,
    },
  }
})

const promotedTypeMap: Partial<Record<PieceType, PieceType>> = {
  [PieceType.PAWN]: PieceType.PROM_PAWN,
  [PieceType.LANCE]: PieceType.PROM_LANCE,
  [PieceType.KNIGHT]: PieceType.PROM_KNIGHT,
  [PieceType.SILVER]: PieceType.PROM_SILVER,
  [PieceType.BISHOP]: PieceType.HORSE,
  [PieceType.ROOK]: PieceType.DRAGON,
}

function promotedType(type: PieceType): PieceType {
  return promotedTypeMap[type] ?? type
}

const turnStyle = computed(() => {
  const p = turnLabel[position.value.color]
  return {
    ...rect(p.x, p.y, turnLabel.width, turnLabel.height),
    'font-size': fontSize(turnLabel.fontSize),
  }
})

function playerNameStyle(color: Color) {
  const p = playerName[color]
  return {
    ...rect(p.x, p.y, playerName.width, playerName.height),
    'font-size': fontSize(playerName.fontSize),
  }
}

// ---- 操作 ----
function isOwnPiece(square: Square): boolean {
  return position.value.board.at(square)?.color === position.value.color
}

function onClickSquare(square: Square) {
  if (!props.interactive) {
    return
  }
  if (pendingPromotion.value) {
    pendingPromotion.value = null
    selected.value = null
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
  selected.value =
    isOwnPiece(square) && !(from instanceof Square && from.equals(square)) ? square : null
}

function onClickHand(color: Color, type: PieceType) {
  if (!props.interactive || pendingPromotion.value || color !== position.value.color) {
    return
  }
  selected.value = selected.value === type ? null : type
}

function choosePromotion(move: Move) {
  pendingPromotion.value = null
  selected.value = null
  emit('move', move.usi)
}
</script>

<template>
  <div class="board-view">
    <div class="frame">
      <!-- 後手の駒台 -->
      <img
        class="stand"
        :src="standImage"
        :style="rect(hand.white.x, hand.white.y, hand.width, hand.height)"
        alt=""
      />
      <!-- 盤 -->
      <img
        class="board-image"
        :src="boardImage"
        :style="rect(board.x, board.y, board.width, board.height)"
        alt=""
      />
      <svg
        class="grid"
        :viewBox="`0 0 ${board.width} ${board.height}`"
        preserveAspectRatio="none"
        :style="rect(board.x, board.y, board.width, board.height)"
      >
        <g stroke="black" stroke-width="2">
          <rect :x="grid.left" :y="grid.top" :width="grid.width" :height="grid.height" fill="none" />
          <line v-for="(l, i) in grid.lines" :key="i" v-bind="l" />
        </g>
        <circle v-for="(s, i) in grid.stars" :key="i" v-bind="s" r="6" fill="black" />
      </svg>
      <div
        v-for="s in squares"
        :key="s.square.index"
        class="highlight"
        :class="{ selected: s.selected }"
        :style="s.style"
      ></div>
      <template v-for="s in squares" :key="s.square.index">
        <img v-if="s.piece" class="piece" :src="s.piece.image" :style="s.piece.style" alt="" />
      </template>
      <div
        v-for="l in labels"
        :key="l.id"
        class="label"
        :style="{ ...l.style, 'font-size': fontSize(board.labelFontSize) }"
      >
        {{ l.text }}
      </div>
      <!-- 先手の駒台 -->
      <img
        class="stand front"
        :src="standImage"
        :style="rect(hand.black.x, hand.black.y, hand.width, hand.height)"
        alt=""
      />
      <template v-for="[color, pieces] in [[Color.WHITE, whiteHand], [Color.BLACK, blackHand]] as const" :key="color">
        <template v-for="p in pieces" :key="p.type">
          <div class="highlight hand-piece" :class="{ selected: p.selected }" :style="p.squareStyle"></div>
          <img class="piece hand-piece" :src="p.image" :style="p.pieceStyle" alt="" />
        </template>
        <!-- 枚数が隣の駒に隠れないように、全ての駒の後に描画する -->
        <template v-for="p in pieces" :key="p.type">
          <div v-if="p.count > 1" class="number hand-piece" :style="p.numberStyle">{{ p.count }}</div>
        </template>
      </template>
      <!-- 手番・対局者名 -->
      <div class="turn" :style="turnStyle">{{ t('turn') }}</div>
      <div class="player-name" :style="playerNameStyle(Color.BLACK)">☗{{ t('black') }}</div>
      <div class="player-name" :style="playerNameStyle(Color.WHITE)">☖{{ t('white') }}</div>

      <!-- 操作用レイヤー -->
      <div
        v-for="s in squares"
        :key="s.square.index"
        class="operation"
        :class="{ interactive }"
        :style="s.style"
        @click="onClickSquare(s.square)"
      ></div>
      <template v-for="[color, pieces] in [[Color.WHITE, whiteHand], [Color.BLACK, blackHand]] as const" :key="color">
        <div
          v-for="p in pieces"
          :key="p.type"
          class="operation"
          :class="{ interactive: interactive && color === position.color }"
          :style="p.squareStyle"
          @click="onClickHand(color, p.type)"
        ></div>
      </template>
      <template v-if="promotionSelector">
        <div
          class="promote operation interactive"
          :style="promotionSelector.promote.style"
          :title="t('promote')"
          @click="choosePromotion(promotionSelector.promote.move)"
        >
          <img class="piece-fill" :src="promotionSelector.promote.image" :alt="t('promote')" />
        </div>
        <div
          class="not-promote operation interactive"
          :style="promotionSelector.notPromote.style"
          :title="t('notPromote')"
          @click="choosePromotion(promotionSelector.notPromote.move)"
        >
          <img class="piece-fill" :src="promotionSelector.notPromote.image" :alt="t('notPromote')" />
        </div>
      </template>
    </div>
  </div>
</template>

<style scoped>
.board-view {
  container-type: inline-size;
  width: 100%;
}
/* 親がサイズコンテナ (container-type: size) の場合は、その幅と高さの両方に収める */
@container (min-width: 0px) {
  .board-view {
    width: min(100cqw, 100cqh * 878 / 1168);
  }
}
.frame {
  position: relative;
  width: 100%;
  aspect-ratio: 878 / 1168;
  user-select: none;
}
.frame > * {
  position: absolute;
  box-sizing: border-box;
}
.stand {
  z-index: 10;
}
.board-image,
.grid,
.highlight,
.piece,
.label {
  z-index: 11;
}
.stand.front,
.hand-piece {
  z-index: 12;
}
.piece {
  object-fit: contain;
}
.highlight.selected {
  background-color: #0088ff;
  opacity: 0.7;
}
.label {
  color: black;
  font-weight: bold;
  line-height: 1;
  text-align: center;
  text-shadow: 0.25cqw 0.25cqw 0.25cqw white;
}
.number {
  color: #fff;
  font-weight: 900;
  line-height: 1;
  text-align: left;
  text-shadow:
    0.2cqw 0.2cqw 0.2cqw #000,
    -0.2cqw 0.2cqw 0.2cqw #000,
    0.2cqw -0.2cqw 0.2cqw #000,
    -0.2cqw -0.2cqw 0.2cqw #000;
}
.turn {
  display: flex;
  justify-content: center;
  align-items: center;
  border: 1px solid var(--ink);
  color: var(--washi);
  background-color: var(--kurumi);
  background-image: var(--wood-grain);
  font-weight: bold;
  overflow: hidden;
}
.player-name {
  display: flex;
  align-items: center;
  padding-left: 0.5cqw;
  border: 1px solid var(--ink);
  background-color: var(--washi);
  color: var(--ink);
  white-space: nowrap;
  overflow: hidden;
}
.turn,
.player-name,
.operation {
  z-index: 30;
}
.operation.interactive {
  cursor: pointer;
}
.promote {
  background-color: white;
}
.not-promote {
  background-color: gray;
}
.piece-fill {
  width: 100%;
  height: 100%;
  object-fit: contain;
}
</style>
