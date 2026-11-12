<script setup lang="ts">
defineProps<{
  /** 表紙の色 */
  color: string
}>()

/** 上端のリングの x 座標 */
const rings = Array.from({ length: 8 }, (_, i) => 38 + i * 18)
</script>

<template>
  <button type="button" class="notebook-card">
    <!-- ポップなノートのイラスト (背景) -->
    <svg class="illustration" viewBox="0 0 200 140" aria-hidden="true">
      <rect x="14" y="20" width="180" height="116" rx="12" fill="#000" opacity="0.15" />
      <rect x="8" y="14" width="180" height="116" rx="12" :fill="color" stroke="#333" stroke-width="3" />
      <rect x="150" y="14" width="10" height="116" fill="#fff" opacity="0.45" />
      <circle cx="28" cy="112" r="4" fill="#fff" opacity="0.7" />
      <circle cx="40" cy="118" r="2.5" fill="#fff" opacity="0.7" />
      <path d="M172 104 l3 7 7 1 -5 5 1 7 -6 -3 -6 3 1 -7 -5 -5 7 -1z" fill="#fff" opacity="0.8" />
      <rect x="36" y="42" width="112" height="62" rx="10" fill="#fff" stroke="#333" stroke-width="2.5" />
      <g v-for="x in rings" :key="x">
        <circle :cx="x + 3" cy="24" r="3" fill="#333" />
        <rect :x="x" y="4" width="6" height="22" rx="3" fill="#f4f4f4" stroke="#333" stroke-width="2" />
      </g>
    </svg>
    <span class="content">
      <slot />
    </span>
    <span v-if="$slots.badge" class="badge"><slot name="badge" /></span>
  </button>
</template>

<style scoped>
.notebook-card {
  position: relative;
  display: block;
  width: 100%;
  aspect-ratio: 200 / 140;
  padding: 0;
  border: none;
  background: none;
  font: inherit;
  color: #222;
  cursor: pointer;
  transition: transform 0.15s;
}
.notebook-card:hover,
.notebook-card:focus-visible {
  transform: translateY(-4px) rotate(-1deg);
}
.illustration {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}
/* 表紙のラベル部分 (viewBox 上の x=36..148, y=42..104) に重ねる */
.content {
  position: absolute;
  left: 18%;
  top: 30%;
  width: 56%;
  height: 44.3%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  padding: 4px;
  box-sizing: border-box;
  text-align: center;
  overflow: hidden;
}
.badge {
  position: absolute;
  right: -2%;
  top: 4%;
  padding: 2px 8px;
  border: 2px solid #333;
  border-radius: 999px;
  background: #ffe14d;
  font-size: 0.8em;
  font-weight: bold;
  transform: rotate(10deg);
}
</style>
