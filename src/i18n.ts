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
    cleared: '合格',
    notCleared: '不合格',
    best: '最高 {correct}/{total}',
    volume: '巻{n}',
    upcoming: '新コース',
    upcomingNote: 'ただいま構想中…',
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
    nextSection: '次のセクションへ',
    retry: 'もう一度挑戦する',
    result: '結果',
    score: '{correct} / {total} 問正解',
    passingCriteria: '合格基準: {minCorrect} 問以上正解',
    passed: '合格です！',
    failed: '不合格です',
    promote: '成る',
    notPromote: '成らない',
    turn: '手番',
    black: '先手',
    white: '後手',
    explanation: '解説',
    licenses: 'ライセンス',
    pieceMoves: '駒の動き',
    close: '閉じる',
    oneSquare: '1マス',
    anySquares: '何マスでも',
    movesLikeGold: '金と同じ動き',
    pawn: '歩',
    lance: '香車',
    knight: '桂馬',
    silver: '銀',
    gold: '金',
    king: '玉',
    bishop: '角',
    rook: '飛車',
    horse: '馬',
    dragon: '竜',
    promPawn: 'と金',
    promLance: '成香',
    promKnight: '成桂',
    promSilver: '成銀',
  },
  en: {
    appTitle: 'Shogi Workbook',
    language: 'Language',
    cleared: 'Cleared',
    notCleared: 'Not cleared',
    best: 'Best {correct}/{total}',
    volume: 'Vol. {n}',
    upcoming: 'New courses',
    upcomingNote: 'Ideas are brewing…',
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
    nextSection: 'Next section',
    retry: 'Try again',
    result: 'Result',
    score: '{correct} / {total} correct',
    passingCriteria: 'To pass: {minCorrect} or more correct',
    passed: 'Passed!',
    failed: 'Not passed',
    promote: 'Promote',
    notPromote: 'Do not promote',
    turn: 'To move',
    black: 'Sente',
    white: 'Gote',
    explanation: 'Explanation',
    licenses: 'Licenses',
    pieceMoves: 'Moves',
    close: 'Close',
    oneSquare: 'One square',
    anySquares: 'Any distance',
    movesLikeGold: 'Move like a gold',
    pawn: 'Pawn',
    lance: 'Lance',
    knight: 'Knight',
    silver: 'Silver',
    gold: 'Gold',
    king: 'King',
    bishop: 'Bishop',
    rook: 'Rook',
    horse: 'Horse',
    dragon: 'Dragon',
    promPawn: '+Pawn',
    promLance: '+Lance',
    promKnight: '+Knight',
    promSilver: '+Silver',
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

/** 1〜99 を漢数字にする */
function kanjiNumber(n: number): string {
  const digits = '〇一二三四五六七八九'
  const tens = Math.floor(n / 10)
  return (tens > 1 ? digits[tens] : '') + (tens > 0 ? '十' : '') + (n % 10 ? digits[n % 10] : '')
}

/** セクションの巻数 (日本語では「巻十七」のように漢数字で表す) */
export function volume(n: number): string {
  return t('volume', { n: language.value === 'ja' ? kanjiNumber(n) : n })
}

/** クイズデータなどの多言語テキストから現在の言語の文言を取得する */
export function lt(text: LocalizedText | undefined): string {
  if (!text) {
    return ''
  }
  return text[language.value] ?? text.ja
}
