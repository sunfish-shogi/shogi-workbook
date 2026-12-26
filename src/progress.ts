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

export type ProgressData = {
  version: 1
  sections: Record<string, SectionRecord>
}

function emptyProgress(): ProgressData {
  return { version: 1, sections: {} }
}

function isProgressData(data: unknown): data is ProgressData {
  if (typeof data !== 'object' || data === null) {
    return false
  }
  const d = data as Record<string, unknown>
  return d.version === 1 && typeof d.sections === 'object' && d.sections !== null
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
  save()
  return true
}
