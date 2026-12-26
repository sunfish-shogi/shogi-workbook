<script setup lang="ts">
import { ref } from 'vue'
import appLicense from '../../LICENSE?raw'
import { t } from '../i18n'

/** Vite の build.license が出力する JSON の要素 */
type License = {
  name: string
  version?: string
  /** ライセンスの種類 (SPDX 識別子) */
  identifier?: string | null
  text?: string
}

const licenses = ref<License[] | null>(null)
const loadError = ref(false)

async function fetchFile(path: string): Promise<Response> {
  const res = await fetch(import.meta.env.BASE_URL + path)
  if (!res.ok) {
    throw new Error(`failed to fetch ${path}: ${res.status}`)
  }
  return res
}

async function load() {
  const [libraries, shogihome] = await Promise.all([
    // ビルド時に生成されるため、開発サーバーでは読み込めない
    fetchFile('licenses.json').then((res) => res.json() as Promise<License[]>),
    fetchFile('shogihome/LICENSE.txt').then((res) => res.text()),
  ])
  licenses.value = [
    { name: 'ShogiWorkbook', identifier: 'MIT', text: appLicense },
    { name: 'ShogiHome', identifier: 'MIT', text: shogihome },
    ...libraries,
  ]
}

load().catch(() => {
  loadError.value = true
})
</script>

<template>
  <div class="license-view">
    <h2 class="heading">{{ t('licenses') }}</h2>
    <p v-if="loadError">{{ t('loadError') }}</p>
    <p v-else-if="!licenses">{{ t('loading') }}</p>
    <template v-else>
      <details v-for="l in licenses" :key="l.name" class="license">
        <summary>{{ l.name }} {{ l.version }} ({{ l.identifier }})</summary>
        <pre class="text">{{ l.text }}</pre>
      </details>
    </template>
  </div>
</template>

<style scoped>
.license-view {
  max-width: 640px;
  margin: 0 auto;
}
.heading {
  margin: 12px 0 16px;
  text-align: center;
  font-size: 1.4em;
}
.license {
  border-bottom: 1px solid var(--ink);
}
.license summary {
  padding: 10px 4px;
  cursor: pointer;
  overflow-wrap: anywhere;
}
.text {
  margin: 0;
  padding: 4px 4px 16px;
  font-size: 0.8em;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
</style>
