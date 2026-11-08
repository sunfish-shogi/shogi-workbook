import { ref, watch } from 'vue'
import type { Language, LocalizedText } from './quiz/types'

const STORAGE_KEY = 'shogi-workbook:language'

export const languages: { code: Language; name: string }[] = [
  { code: 'ja', name: '日本語' },
  { code: 'en', name: 'English' },
]

const messages = {
  ja: {
    appTitle: '将棋ワークブック',
    language: '言語',
    sections: 'セクション',
    cleared: '合格',
    best: '最高 {correct}/{total}',
    loading: '読み込み中...',
    loadError: '読み込みに失敗しました',
    exportProgress: '進捗をエクスポート',
    importProgress: '進捗をインポート',
    importSucceeded: '進捗をインポートしました',
    importFailed: '進捗のインポートに失敗しました',
    back: 'メイン画面に戻る',
    questionNumber: '第 {n} 問',
    progress: '{n} / {total}',
    correct: '正解',
    incorrect: '不正解',
    next: '次へ',
    finish: '結果を見る',
    retry: 'もう一度挑戦する',
    result: '結果',
    score: '{correct} / {total} 問正解',
    passingCriteria: '合格基準: {minCorrect} 問以上正解',
    passed: '合格です！',
    failed: '不合格です',
    promote: '成る',
    notPromote: '成らない',
    cancel: 'キャンセル',
    blackHand: '先手の持ち駒',
    whiteHand: '後手の持ち駒',
    none: 'なし',
    toMove: '手番: {color}',
    black: '先手',
    white: '後手',
    explanation: '解説',
  },
  en: {
    appTitle: 'Shogi Workbook',
    language: 'Language',
    sections: 'Sections',
    cleared: 'Cleared',
    best: 'Best {correct}/{total}',
    loading: 'Loading...',
    loadError: 'Failed to load',
    exportProgress: 'Export progress',
    importProgress: 'Import progress',
    importSucceeded: 'Progress imported',
    importFailed: 'Failed to import progress',
    back: 'Back to main',
    questionNumber: 'Question {n}',
    progress: '{n} / {total}',
    correct: 'Correct',
    incorrect: 'Incorrect',
    next: 'Next',
    finish: 'See results',
    retry: 'Try again',
    result: 'Result',
    score: '{correct} / {total} correct',
    passingCriteria: 'To pass: {minCorrect} or more correct',
    passed: 'Passed!',
    failed: 'Not passed',
    promote: 'Promote',
    notPromote: 'Do not promote',
    cancel: 'Cancel',
    blackHand: "Sente's hand",
    whiteHand: "Gote's hand",
    none: 'None',
    toMove: 'To move: {color}',
    black: 'Sente',
    white: 'Gote',
    explanation: 'Explanation',
  },
} satisfies Record<Language, Record<string, string>>

export type MessageKey = keyof (typeof messages)['ja']

function isLanguage(value: unknown): value is Language {
  return languages.some((l) => l.code === value)
}

function detectLanguage(): Language {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (isLanguage(saved)) {
      return saved
    }
  } catch {
    // ignore
  }
  for (const lang of navigator.languages ?? [navigator.language]) {
    const code = lang.toLowerCase().split('-')[0]
    if (isLanguage(code)) {
      return code
    }
  }
  return 'en'
}

export const language = ref<Language>(detectLanguage())

watch(
  language,
  (lang) => {
    document.documentElement.lang = lang
    try {
      localStorage.setItem(STORAGE_KEY, lang)
    } catch {
      // ignore
    }
  },
  { immediate: true },
)

function format(template: string, params?: Record<string, string | number>): string {
  if (!params) {
    return template
  }
  return template.replace(/\{(\w+)\}/g, (m, key: string) =>
    key in params ? String(params[key]) : m,
  )
}

/** UI 文言を取得する */
export function t(key: MessageKey, params?: Record<string, string | number>): string {
  return format(messages[language.value][key], params)
}

/** クイズデータなどの多言語テキストから現在の言語の文言を取得する */
export function lt(text: LocalizedText | undefined): string {
  if (!text) {
    return ''
  }
  return text[language.value] ?? text.ja
}
