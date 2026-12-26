<script setup lang="ts">
defineProps<{
  /** 表紙の色 */
  color: string
  /** 表紙の色褪せの位置をずらす番号 (同じ柄が並ばないようにする) */
  seed: number
}>()

/** 綴じ穴の位置 (四つ目綴じ) */
const holes = [26, 74, 126, 174]
</script>

<template>
  <button type="button" class="book-card">
    <!-- 和綴じの古書のイラスト (背景) -->
    <svg class="illustration" viewBox="0 0 150 205" aria-hidden="true">
      <!-- 影 -->
      <rect x="8" y="9" width="138" height="193" rx="1" fill="#3b2f2a" opacity="0.22" />
      <!-- 本文の紙の束 (小口) -->
      <rect x="4" y="6" width="138" height="193" fill="#d8c9a3" stroke="#6b5a44" stroke-width="0.8" />
      <path d="M5 197.2H141M5 195.4H141" stroke="#8f7c5e" stroke-width="0.5" />
      <!-- 表紙 -->
      <rect x="6" y="4" width="136" height="190" :fill="color" />
      <!-- 角裂 (綴じ側の角を補強する布) -->
      <g fill="#cbb98c" opacity="0.75">
        <rect x="128" y="4" width="14" height="22" />
        <rect x="128" y="172" width="14" height="22" />
      </g>
    </svg>
    <span class="wear" :style="{ backgroundPosition: `${seed * 83}px ${seed * 131}px, 0 0, 0 0` }"></span>
    <svg class="illustration" viewBox="0 0 150 205" aria-hidden="true">
      <!-- 綴じ糸 -->
      <g stroke="#2b211c" stroke-width="2.2" opacity="0.35" transform="translate(0.8 1)">
        <path d="M128 4V194" />
        <path v-for="y in holes" :key="y" :d="`M128 ${y}H142`" />
      </g>
      <g stroke="#ece2c6" stroke-width="1.6">
        <path d="M128 4V194" />
        <path v-for="y in holes" :key="y" :d="`M128 ${y}H142`" />
      </g>
      <g fill="#2b211c">
        <circle v-for="y in holes" :key="y" cx="128" :cy="y" r="1.3" />
      </g>
    </svg>
    <!-- 題簽 (書名を書いた紙片) -->
    <span class="slip">
      <span class="title"><slot name="title" /></span>
      <span class="volume"><slot name="volume" /></span>
    </span>
    <span class="note"><slot name="note" /></span>
    <span v-if="$slots.badge" class="badge stamp"><slot name="badge" /></span>
  </button>
</template>

<style scoped>
.book-card {
  position: relative;
  display: block;
  width: 100%;
  aspect-ratio: 150 / 205;
  container-type: inline-size; /* 文字の大きさを本の幅に連動させる */
  padding: 0;
  border: none;
  border-radius: 0;
  background: none;
  box-shadow: none;
  text-shadow: none;
  font: inherit;
  color: var(--ink);
  cursor: pointer;
  transition: transform 0.15s;
}
.book-card:hover:not(:disabled),
.book-card:focus-visible {
  filter: none;
  transform: translateY(-4px);
}
.book-card:active:not(:disabled) {
  box-shadow: none;
  transform: none;
}
.illustration {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}
/* 表紙 (viewBox 上の x=6..142, y=4..194) に、布目・擦れ・日焼けを重ねる */
.wear {
  position: absolute;
  left: 4%;
  top: 1.95%;
  width: 90.7%;
  height: 92.7%;
  background-image:
    var(--old-cloth),
    repeating-linear-gradient(0deg, rgba(255, 245, 220, 0.07) 0 1px, transparent 1px 3px),
    repeating-linear-gradient(90deg, rgba(30, 20, 15, 0.08) 0 1px, transparent 1px 3px);
  box-shadow:
    inset 0 0 14px rgba(236, 220, 180, 0.4),
    inset 0 0 3px rgba(240, 228, 196, 0.6);
}
.slip {
  position: absolute;
  left: 10%;
  top: 7%;
  width: 26%;
  height: 73%;
  box-sizing: border-box;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 0;
  background-color: #e9dcb9;
  background-image: var(--old-paper);
  box-shadow:
    inset 0 0 0 2px #e9dcb9,
    inset 0 0 0 3px rgba(59, 47, 42, 0.65),
    inset 0 0 12px rgba(140, 100, 50, 0.35),
    0 1px 2px rgba(30, 20, 15, 0.5);
  font-family: var(--font-mincho);
  font-size: 8.9cqw;
  line-height: 1.2;
  white-space: nowrap;
  /* 日本語は縦書きにする */
  writing-mode: vertical-rl;
  text-orientation: upright; /* 「1手詰」などの数字も立てる */
}
.title {
  font-weight: bold;
}
.volume {
  font-size: 0.75em;
}
/* 縦書きに向かない言語では、題簽を横長にして横書きにする */
.slip:not(:lang(ja)) {
  width: 66%;
  height: 44%;
  flex-direction: column;
  justify-content: center;
  gap: 6px;
  white-space: normal;
  padding: 8px;
  writing-mode: horizontal-tb;
}
.note {
  position: absolute;
  left: 10%;
  bottom: 9%;
  color: #f3ead2;
  font-size: 0.8em;
  text-shadow: 0 1px 2px rgba(20, 12, 8, 0.7);
}
.badge {
  position: absolute;
  right: 18%;
  bottom: 19%;
  font-size: 0.85em;
  background-color: rgba(240, 230, 203, 0.92);
}
</style>
