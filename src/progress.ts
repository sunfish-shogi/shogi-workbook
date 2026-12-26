import { reactive } from 'vue'

const STORAGE_KEY = 'shogi-workbook:progress'
const LAST_SECTION_KEY = 'shogi-workbook:last-section'

export type SectionRecord = {
  /** 一度でも合格したか */
  cleared: boolean
  /** 最高正解数 */
  bestCorrect: number
  /** 前回の正解数 */
  lastCorrect: number
  /** 問題数 */
  total: number
  /** 最終更新日時 (ISO 8601) */
  updatedAt: string
}

/** 問題ごとの記録 */
export type QuestionRecord = {
  /** 直近の解答が正解だったか */
  correct: boolean
  /** 最終解答日時 (ISO 8601) */
  answeredAt: string
}

export type ProgressData = {
  version: 2
  /** セクション ID ごとの記録 */
  sections: Record<string, SectionRecord>
  /** 問題 ID ごとの記録 */
  questions: Record<string, QuestionRecord>
}

function emptyProgress(): ProgressData {
  return { version: 2, sections: {}, questions: {} }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isProgressData(data: unknown): data is ProgressData {
  return (
    isRecord(data) && data.version === 2 && isRecord(data.sections) && isRecord(data.questions)
  )
}

function load(): ProgressData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const data: unknown = JSON.parse(raw)
      if (isProgressData(data)) {
        return data
      }
    }
  } catch {
    // 読み込めない場合は空のデータを使う
  }
  return emptyProgress()
}

export const progress = reactive<ProgressData>(load())

function save(): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress))
  } catch {
    // 保存できない環境では無視する
  }
}

/** 1 問解答するごとに呼び出す (セクションを途中でやめても記録は残る) */
export function recordAnswer(questionId: string, correct: boolean) {
  progress.questions[questionId] = { correct, answeredAt: new Date().toISOString() }
  save()
}

export function recordResult(sectionId: string, correct: number, total: number, passed: boolean) {
  const prev = progress.sections[sectionId]
  progress.sections[sectionId] = {
    cleared: (prev?.cleared ?? false) || passed,
    bestCorrect: Math.max(prev?.bestCorrect ?? 0, correct),
    lastCorrect: correct,
    total,
    updatedAt: new Date().toISOString(),
  }
  save()
}

/** 最後に挑戦したセクションを記録する (途中でやめた場合も含む) */
export function saveLastSection(sectionId: string): void {
  try {
    localStorage.setItem(LAST_SECTION_KEY, sectionId)
  } catch {
    // 保存できない環境では無視する
  }
}

export function loadLastSection(): string | null {
  try {
    return localStorage.getItem(LAST_SECTION_KEY)
  } catch {
    return null
  }
}

export function exportProgress(): string {
  return JSON.stringify(progress, null, 2)
}

/** インポートに成功した場合は true を返す */
export function importProgress(json: string): boolean {
  let data: unknown
  try {
    data = JSON.parse(json)
  } catch {
    return false
  }
  if (!isProgressData(data)) {
    return false
  }
  progress.sections = data.sections
  progress.questions = data.questions
  save()
  return true
}
