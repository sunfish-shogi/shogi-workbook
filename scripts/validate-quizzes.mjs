// public/quizzes 以下のクイズデータを検証する
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { validateQuizzes } from './quiz-validator.mjs'

const dir = join(import.meta.dirname, '..', 'public', 'quizzes')

function readJSON(name) {
  return JSON.parse(readFileSync(join(dir, `${name}.json`), 'utf-8'))
}

const errors = validateQuizzes(readJSON('index'), readJSON)
if (errors.length) {
  for (const e of errors) console.error(e)
  process.exit(1)
}
console.log('all quizzes are valid')
