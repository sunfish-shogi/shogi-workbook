// public/quizzes 以下のクイズデータを検証する
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { Position } from 'tsshogi'

const dir = join(import.meta.dirname, '..', 'public', 'quizzes')
const errors = []

function readJSON(name) {
  return JSON.parse(readFileSync(join(dir, `${name}.json`), 'utf-8'))
}

function checkText(where, text) {
  if (!text || typeof text.ja !== 'string') {
    errors.push(`${where}: missing ja text`)
  }
}

function parse(where, sfen) {
  const position = Position.newBySFEN(sfen)
  if (!position) {
    errors.push(`${where}: invalid sfen: ${sfen}`)
  }
  return position
}

function apply(where, position, usi) {
  const move = position.createMoveByUSI(usi)
  if (!move || !position.isValidMove(move)) {
    errors.push(`${where}: illegal move: ${usi}`)
    return false
  }
  position.doMove(move)
  return true
}

const index = readJSON('index')
for (const summary of index.sections) {
  const section = readJSON(summary.id)
  const s = `${summary.id}`
  if (section.id !== summary.id) {
    errors.push(`${s}: id mismatch`)
  }
  checkText(`${s}.title`, section.title)
  const n = section.questions.length
  if (!(section.passing?.minCorrect >= 0 && section.passing.minCorrect <= n)) {
    errors.push(`${s}: invalid passing.minCorrect`)
  }
  section.questions.forEach((q, i) => {
    const w = `${s}[${i}]`
    checkText(`${w}.text`, q.text)
    switch (q.type) {
      case 'move': {
        const position = parse(w, q.sfen)
        if (!position) break
        if (!q.answers?.length) errors.push(`${w}: no answers`)
        for (const usi of q.answers ?? []) apply(w, position.clone(), usi)
        break
      }
      case 'sequence': {
        const position = parse(w, q.sfen)
        if (!position) break
        if (!q.steps?.length) errors.push(`${w}: no steps`)
        q.steps.forEach((step, j) => {
          if (!step.answers?.length) errors.push(`${w}.steps[${j}]: no answers`)
          for (const usi of step.answers.slice(1)) apply(`${w}.steps[${j}]`, position.clone(), usi)
          if (!apply(`${w}.steps[${j}]`, position, step.answers[0])) return
          if (step.reply && j + 1 < q.steps.length) apply(`${w}.steps[${j}].reply`, position, step.reply)
          if (step.reply && j + 1 === q.steps.length) errors.push(`${w}: reply on last step`)
          if (!step.reply && j + 1 < q.steps.length) errors.push(`${w}.steps[${j}]: missing reply`)
        })
        break
      }
      case 'choice': {
        if (q.sfen) parse(w, q.sfen)
        q.choices.forEach((c, j) => checkText(`${w}.choices[${j}]`, c))
        if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer >= q.choices.length) {
          errors.push(`${w}: invalid answer index`)
        }
        break
      }
      default:
        errors.push(`${w}: unknown type: ${q.type}`)
    }
  })
}

if (errors.length) {
  for (const e of errors) console.error(e)
  process.exit(1)
}
console.log('all quizzes are valid')
