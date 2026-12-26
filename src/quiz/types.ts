/** 言語コード */
export type Language = 'ja' | 'en'

/** 言語ごとの文言 (ja は必須、その他の言語が無い場合は ja を表示する) */
export type LocalizedText = { ja: string } & Partial<Record<Language, string>>

/** 全ての問題に共通する項目 */
type QuestionBase = {
  /** 全コースを通して一意な ID。並び替えや文言の修正では変えない */
  id: string
  text: LocalizedText
  explanation?: LocalizedText
}

/** 指し手を1回だけ入力する問題 */
export type MoveQuestion = QuestionBase & {
  type: 'move'
  /** 出題局面 (SFEN) */
  sfen: string
  /** 正解の指し手 (USI 形式) */
  answers: string[]
}

/** 指し手を複数回入力する問題の 1 手分 */
export type SequenceStep = {
  /** 正解の指し手 (USI 形式) */
  answers: string[]
  /** 正解後に自動で指される相手の応手 (USI 形式) */
  reply?: string
}

/** 指し手を複数回入力する問題 */
export type SequenceQuestion = QuestionBase & {
  type: 'sequence'
  sfen: string
  steps: SequenceStep[]
}

/** 選択肢を選ぶ問題 (局面を併せて表示することも可能) */
export type ChoiceQuestion = QuestionBase & {
  type: 'choice'
  sfen?: string
  choices: LocalizedText[]
  /** 正解の選択肢のインデックス (0 始まり) */
  answer: number
}

export type Question = MoveQuestion | SequenceQuestion | ChoiceQuestion

/** 合格基準 */
export type PassingCriteria = {
  /** 合格に必要な正解数 */
  minCorrect: number
}

/** セクション (1 ファイル = 1 セクション) */
export type Section = {
  id: string
  title: LocalizedText
  description?: LocalizedText
  passing: PassingCriteria
  questions: Question[]
}

/** コースに含まれるセクションの概要 */
export type SectionSummary = {
  id: string
  title: LocalizedText
}

/** コース (入門編など、セクションをまとめる単位) */
export type Course = {
  id: string
  title: LocalizedText
  sections: SectionSummary[]
}

/** コース一覧 (index.json) */
export type CourseIndex = {
  courses: Course[]
}
