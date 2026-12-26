import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [vue()],
  // GitHub Pages のサブディレクトリ (/<リポジトリ名>/) でも動くように相対パスで参照する
  base: './',
  build: {
    // GitHub Pages の「Deploy from a branch」で公開できるディレクトリ
    outDir: 'docs',
    // バンドルに含まれるライブラリのライセンス一覧 (LicenseView.vue で表示する)
    license: { fileName: 'licenses.json' },
  },
})
