// クイズデータの検証処理。検証スクリプトと問題エディター (tools/quiz-editor) で共用するため、ブラウザーでも動くようにする
import { Position } from 'tsshogi'

let errors = []

/** 問題 ID の候補 (8 桁の 16 進数) を作る */
export function newQuestionId() {
  const bytes = crypto.getRandomValues(new Uint8Array(4))
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}

function checkText(where, text) {
  if (!text || typeof text.ja !== 'string') {
    errors.push(`${where}: missing ja text`)
  }
}

const pieceLimits = { p: 18, l: 4, n: 4, s: 4, g: 4, b: 2, r: 2 }

/** 規則上あり得ない配置 (行き所のない駒・二歩・駒数超過・手番でない側への王手) を検出する */
function checkPlacement(where, position) {
  const [board, turn, hand] = position.sfen.split(' ')
  const counts = {}
  const add = (c, n = 1) => (counts[c] = (counts[c] ?? 0) + n)
  const pawnFiles = new Set()
  board.split('/').forEach((row, y) => {
    let file = 9
    for (const [token] of row.matchAll(/\+?[a-z]|\d/gi)) {
      if (/\d/.test(token)) {
        file -= Number(token)
        continue
      }
      const black = token === token.toUpperCase()
      const kind = token.toLowerCase()
      const square = `${file}${'abcdefghi'[y]}`
      // 自分から見た段 (1 が最も奥)
      const rank = black ? y + 1 : 9 - y
      if (((kind === 'p' || kind === 'l') && rank === 1) || (kind === 'n' && rank <= 2)) {
        errors.push(`${where}: immovable piece: ${token} on ${square}`)
      }
      if (kind === 'p') {
        const key = `${black}${file}`
        if (pawnFiles.has(key)) errors.push(`${where}: two pawns on file ${file}`)
        pawnFiles.add(key)
      }
      add(kind === 'k' ? token : kind.replace('+', ''))
      file--
    }
  })
  for (const [, n, c] of hand.matchAll(/(\d*)([a-z])/gi)) add(c.toLowerCase(), Number(n || 1))
  for (const c in counts) {
    if (counts[c] > (pieceLimits[c] ?? 1)) errors.push(`${where}: too many pieces: ${c}`)
  }
  const opposite = Position.newBySFEN(`${board} ${turn === 'b' ? 'w' : 'b'} ${hand} 1`)
  if (opposite?.checked) errors.push(`${where}: king of the side not to move is in check`)
}

function parse(where, sfen) {
  const position = Position.newBySFEN(sfen)
  if (!position) {
    errors.push(`${where}: invalid sfen: ${sfen}`)
  } else {
    checkPlacement(where, position)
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
  checkPlacement(`${where} after ${usi}`, position)
  return true
}

function isPlayable(position, usi) {
  const move = position.createMoveByUSI(usi)
  return !!move && position.isValidMove(move)
}

/**
 * クイズデータ全体を検証し、問題点の一覧を返す
 * @param index index.json の内容
 * @param loadSection セクション ID からセクションの内容を返す関数
 */
export function validateQuizzes(index, loadSection) {
  errors = []
  const courseIds = new Set()
  const sectionIds = new Set()
  const questionIds = new Set()
  for (const course of index.courses) {
    if (!course.id || courseIds.has(course.id)) errors.push(`missing or duplicate course id: ${course.id}`)
    courseIds.add(course.id)
    checkText(`course ${course.id}.title`, course.title)
    if (!course.sections?.length) errors.push(`course ${course.id}: no sections`)
  }
  for (const summary of index.courses.flatMap((c) => c.sections ?? [])) {
    // 進捗はセクション ID ごとに保存するので、コースが違っても重複は許さない
    if (sectionIds.has(summary.id)) errors.push(`duplicate section id: ${summary.id}`)
    sectionIds.add(summary.id)
    const section = loadSection(summary.id)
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
      if (typeof q.id !== 'string' || !/^[0-9a-f]{8}$/.test(q.id)) {
        errors.push(`${w}: missing or invalid id (unused id: ${newQuestionId()})`)
      } else if (questionIds.has(q.id)) {
        errors.push(`${w}: duplicate id: ${q.id} (unused id: ${newQuestionId()})`)
      }
      questionIds.add(q.id)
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
          // 正解が複数ある手番では局面が枝分かれするため、到達しうる全ての局面をたどる
          let positions = [position]
          q.steps.forEach((step, j) => {
            const sw = `${w}.steps[${j}]`
            const last = j + 1 === q.steps.length
            if (!positions.length) return
            if (!step.answers?.length) {
              errors.push(`${sw}: no answers`)
              positions = []
              return
            }
            const usable = new Set()
            const nexts = []
            for (const pos of positions) {
              const answers = step.answers.filter((usi) => isPlayable(pos, usi))
              if (!answers.length) errors.push(`${sw}: no legal answer: ${pos.sfen}`)
              for (const usi of answers) {
                usable.add(usi)
                const next = pos.clone()
                if (apply(sw, next, usi)) nexts.push(next)
              }
            }
            for (const usi of step.answers) if (!usable.has(usi)) errors.push(`${sw}: illegal move: ${usi}`)
            if (last && step.reply) errors.push(`${w}: reply on last step`)
            if (!last && !step.reply) errors.push(`${sw}: missing reply`)
            positions = !last && step.reply ? nexts.filter((pos) => apply(`${sw}.reply`, pos, step.reply)) : nexts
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
  return errors
}
