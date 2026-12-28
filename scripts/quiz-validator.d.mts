import type { CourseIndex, Section } from '../src/quiz/types'

export function newQuestionId(): string
export function validateQuizzes(index: CourseIndex, loadSection: (id: string) => Section): string[]
