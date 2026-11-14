<script setup lang="ts">
defineProps<{
  /** 表紙の色 */
  color: string
}>()
</script>

<template>
  <button type="button" class="notebook-card">
    <!-- 昭和の学習帳風のノートのイラスト (背景) -->
    <svg class="illustration" viewBox="0 0 200 140" aria-hidden="true">
      <!-- 影 -->
      <rect x="12" y="18" width="180" height="116" rx="3" fill="#3b2f2a" opacity="0.18" />
      <!-- 表紙 -->
      <rect x="8" y="14" width="180" height="116" rx="3" :fill="color" stroke="#3b2f2a" stroke-width="2.5" />
      <!-- 表紙の飾り罫 -->
      <g stroke="#f6f1e3" opacity="0.7">
        <line x1="40" y1="24" x2="182" y2="24" stroke-width="2" />
        <line x1="40" y1="28" x2="182" y2="28" stroke-width="0.8" />
        <line x1="40" y1="116" x2="182" y2="116" stroke-width="0.8" />
        <line x1="40" y1="120" x2="182" y2="120" stroke-width="2" />
      </g>
      <!-- 背のクロステープとミシン目 -->
      <rect x="8" y="14" width="26" height="116" rx="3" fill="#3b2f2a" opacity="0.55" />
      <line x1="30" y1="18" x2="30" y2="126" stroke="#f6f1e3" stroke-width="1" stroke-dasharray="3 3" opacity="0.6" />
      <!-- 題箋 (タイトル枠) -->
      <rect x="50" y="38" width="120" height="64" fill="#f6f1e3" stroke="#3b2f2a" stroke-width="2" />
      <rect x="54" y="42" width="112" height="56" fill="none" stroke="#3b2f2a" stroke-width="0.8" />
      <!-- 番号欄 -->
      <text x="134" y="111" font-size="6" font-family="serif" fill="#f6f1e3">No.</text>
      <line x1="146" y1="111" x2="170" y2="111" stroke="#f6f1e3" stroke-width="0.8" />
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
  border-radius: 0;
  background: none;
  box-shadow: none;
  font: inherit;
  color: #3b2f2a;
  cursor: pointer;
  transition: transform 0.15s;
}
.notebook-card:hover,
.notebook-card:focus-visible {
  background: none;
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
  /* 題箋 (viewBox 上の x=54..166, y=42..98) に重ねる */
  left: 27%;
  top: 30%;
  width: 56%;
  height: 40%;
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
  border: 2px solid #8e2a24;
  border-radius: 999px;
  /* 朱印風 */
  background: #b7463b;
  color: #f6f1e3;
  font-size: 0.8em;
  font-weight: bold;
  transform: rotate(10deg);
}
</style>
