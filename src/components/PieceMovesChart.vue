<script setup lang="ts">
// 各駒と動ける方向の一覧。盤と同じ大きさで、盤の上に重ねて表示する。
import { Color, PieceType } from 'tsshogi'
import { onMounted, onUnmounted } from 'vue'
import { t, type MessageKey } from '../i18n'
import { pieceImage } from '../pieceImage'

const emit = defineEmits<{ close: [] }>()

type Vector = [x: number, y: number]
type Entry = {
  type: PieceType
  name: MessageKey
  /** 1 マスだけ動ける方向 (桂馬は跳ぶ先) */
  steps: Vector[]
  /** 何マスでも動ける方向 */
  slides: Vector[]
}

const straight: Vector[] = [[0, -1], [-1, 0], [1, 0], [0, 1]]
const diagonal: Vector[] = [[-1, -1], [1, -1], [-1, 1], [1, 1]]
const gold: Vector[] = [...straight, [-1, -1], [1, -1]]

// 「角と馬」「飛車と竜」が縦に並び、右下に金と同じ動きの成駒をまとめる
const entries: Entry[] = [
  { type: PieceType.PAWN, name: 'pawn', steps: [[0, -1]], slides: [] },
  { type: PieceType.LANCE, name: 'lance', steps: [], slides: [[0, -1]] },
  { type: PieceType.KNIGHT, name: 'knight', steps: [[-1, -2], [1, -2]], slides: [] },
  { type: PieceType.SILVER, name: 'silver', steps: [...diagonal, [0, -1]], slides: [] },
  { type: PieceType.GOLD, name: 'gold', steps: gold, slides: [] },
  { type: PieceType.KING, name: 'king', steps: [...straight, ...diagonal], slides: [] },
  { type: PieceType.BISHOP, name: 'bishop', steps: [], slides: diagonal },
  { type: PieceType.ROOK, name: 'rook', steps: [], slides: straight },
  { type: PieceType.HORSE, name: 'horse', steps: straight, slides: diagonal },
  { type: PieceType.DRAGON, name: 'dragon', steps: diagonal, slides: straight },
]
const likeGold: { type: PieceType; name: MessageKey }[] = [
  { type: PieceType.PROM_PAWN, name: 'promPawn' },
  { type: PieceType.PROM_LANCE, name: 'promLance' },
  { type: PieceType.PROM_KNIGHT, name: 'promKnight' },
  { type: PieceType.PROM_SILVER, name: 'promSilver' },
]

// ---- 図 (3x3 マス。中心が原点で、1 マスは 40) ----
const cell = 40
/** 桂馬は 2 段先へ跳ぶので、駒を下の段に置く */
const originY = (entry: Entry) => (entry.type === PieceType.KNIGHT ? cell : 0)

function arrow([dx, dy]: Vector, slide: boolean, oy: number) {
  const length = Math.hypot(dx, dy)
  const [ux, uy] = [dx / length, dy / length]
  // 矢印の先は、1 マスの動きでは移動先のマスの中に、何マスでも動ける場合は図の外側まで伸ばす
  const end = slide ? 72 * Math.max(Math.abs(dx), Math.abs(dy)) * length : cell * length + 8
  const start = 21 * (dx && dy && Math.abs(dy) === 1 ? 1.15 : 1)
  const at = (d: number, side = 0) => [ux * d - uy * side, oy + uy * d + ux * side] as const
  const head = [at(end), at(end - 13, 8), at(end - 13, -8)]
  const [x1, y1] = at(start)
  const [x2, y2] = at(end - 11)
  return {
    key: `${dx},${dy}`,
    line: { x1, y1, x2, y2 },
    head: head.map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' '),
  }
}

const figures = entries.map((entry) => {
  const oy = originY(entry)
  return {
    ...entry,
    y: oy,
    steps: entry.steps.map((v) => arrow(v, false, oy)),
    slides: entry.slides.map((v) => arrow(v, true, oy)),
  }
})

const onKey = (e: KeyboardEvent) => {
  if (e.key === 'Escape') emit('close')
}
onMounted(() => window.addEventListener('keydown', onKey))
onUnmounted(() => window.removeEventListener('keydown', onKey))
</script>

<template>
  <div class="moves-chart">
    <div class="sheet" @click="emit('close')">
      <div class="figures">
        <figure v-for="f in figures" :key="f.type" :class="f.type">
          <svg viewBox="-74 -74 148 148" aria-hidden="true">
            <path class="grid" d="M-60-60H60V60H-60ZM-20-60V60M20-60V60M-60-20H60M-60 20H60" />
            <g v-for="(arrows, kind) in { step: f.steps, slide: f.slides }" :key="kind" :class="kind">
              <template v-for="a in arrows" :key="a.key">
                <line v-bind="a.line" />
                <polygon :points="a.head" />
              </template>
            </g>
            <image :href="pieceImage(Color.BLACK, f.type)" x="-19" :y="f.y - 20" width="38" height="40" />
          </svg>
          <figcaption>{{ t(f.name) }}</figcaption>
        </figure>
        <div class="like-gold">
          <p>{{ t('movesLikeGold') }}</p>
          <div v-for="p in likeGold" :key="p.type">
            <img :src="pieceImage(Color.BLACK, p.type)" alt="" />
            {{ t(p.name) }}
          </div>
        </div>
      </div>
      <div class="footer">
        <span class="legend step">
          <svg viewBox="0 0 30 16" aria-hidden="true"><line x1="0" y1="8" x2="18" y2="8" /><polygon points="29,8 16,0 16,16" /></svg>
          {{ t('oneSquare') }}
        </span>
        <span class="legend slide">
          <svg viewBox="0 0 30 16" aria-hidden="true"><line x1="0" y1="8" x2="18" y2="8" /><polygon points="29,8 16,0 16,16" /></svg>
          {{ t('anySquares') }}
        </span>
        <button type="button" @click.stop="emit('close')">{{ t('close') }}</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.moves-chart {
  container-type: size;
  display: flex;
  justify-content: center;
  pointer-events: none; /* 一覧の外側の操作は妨げない */
}
/* 盤 (BoardView) と同じ大きさにする。文字も盤の幅に合わせて伸び縮みさせる */
.sheet {
  --unit: calc(min(100cqw, 100cqh * 878 / 1168) / 100);
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  width: calc(var(--unit) * 100);
  height: calc(var(--unit) * 100 * 1168 / 878);
  padding: calc(var(--unit) * 1.5);
  border: 1px solid var(--ink);
  background-color: var(--washi);
  font-size: clamp(11px, calc(var(--unit) * 3.4), 20px);
  line-height: 1.2;
  cursor: pointer;
  pointer-events: auto;
}
.figures {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  grid-template-rows: repeat(4, minmax(0, 1fr));
}
figure {
  display: flex;
  flex-direction: column;
  align-items: center;
  min-height: 0;
  margin: 0;
}
figure svg {
  flex: 1;
  min-height: 0;
  width: 100%;
}
figcaption {
  font-weight: bold;
}
.horse {
  grid-area: 4 / 1;
}
.dragon {
  grid-area: 4 / 2;
}
.like-gold {
  grid-area: 3 / 3 / 5 / 4;
  align-self: center;
  justify-self: center;
}
.like-gold p {
  margin: 0 0 0.4em;
  font-weight: bold;
}
.like-gold div {
  display: flex;
  align-items: center;
  gap: 0.4em;
  text-align: left;
}
.like-gold img {
  width: calc(var(--unit) * 8);
}
.grid {
  fill: #fbe3a6;
  stroke: #b79a62;
  stroke-width: 1;
}
line {
  stroke: currentColor;
  stroke-width: 6;
}
polygon {
  fill: currentColor;
}
.step {
  color: var(--asagi);
}
.slide {
  color: var(--shu);
}
.footer {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  align-items: center;
  gap: 2px 1em;
  padding: calc(var(--unit) * 1) 0 3px;
}
.legend {
  font-weight: bold;
}
.legend svg {
  width: 1.8em;
  vertical-align: -0.1em;
}
.footer button {
  padding: 2px 12px;
  font-size: 1em;
}
</style>
