// 1手詰の余詰を調べる
import { Position } from 'tsshogi'
import { formatBoard, handKinds, parseBoard, squareName } from './board'

export type MateResult = {
  /** 1手で詰む手。robust は、相手が残りの駒を全て持っていて合駒できるとしても詰むか */
  one: { usi: string; robust: boolean }[]
  /** 1手では詰まないが、続けて3手で詰む手 (合駒は局面に書かれた相手の持ち駒だけを考える) */
  three: string[]
}

const totals: Record<string, number> = { r: 2, b: 2, g: 4, s: 4, n: 4, l: 4, p: 18 }
const names = Array.from({ length: 81 }, (_, i) => squareName(i % 9, Math.floor(i / 9)))

function legalMoves(sfen: string): string[] {
  const position = Position.newBySFEN(sfen)
  const board = parseBoard(sfen)
  if (!position || !board) return []
  const result: string[] = []
  const add = (usi: string) => {
    const move = position.createMoveByUSI(usi)
    if (move && position.isValidMove(move)) result.push(usi)
  }
  board.squares.flat().forEach((piece, i) => {
    if (piece?.side !== board.turn) return
    for (const to of names) {
      if (to === names[i]) continue
      add(names[i] + to)
      add(names[i] + to + '+')
    }
  })
  for (const kind of handKinds) {
    if (board.hands[board.turn][kind]) for (const to of names) add(`${kind.toUpperCase()}*${to}`)
  }
  return result
}

function play(sfen: string, usi: string): { sfen: string; checked: boolean } {
  const position = Position.newBySFEN(sfen)!
  position.doMove(position.createMoveByUSI(usi)!)
  return { sfen: position.sfen, checked: position.checked }
}

/** 相手が、盤上と攻め方の持ち駒以外の全ての駒を持っている局面にする */
function withAllDefenderPieces(sfen: string): string {
  const board = parseBoard(sfen)!
  const attacker = board.turn === 'b' ? 'w' : 'b'
  const rest = { ...totals }
  for (const p of board.squares.flat()) if (p && p.kind !== 'k') rest[p.kind]--
  for (const kind of handKinds) {
    rest[kind] = Math.max(0, rest[kind] - (board.hands[attacker][kind] ?? 0))
  }
  board.hands[board.turn] = rest
  return formatBoard(board)
}

/** 打ち歩詰めは反則なので、歩を打つ手は詰みに数えない */
const isMate = (usi: string, after: { sfen: string; checked: boolean }) =>
  after.checked && !usi.startsWith('P*') && !legalMoves(after.sfen).length

export function findMates(sfen: string): MateResult {
  const result: MateResult = { one: [], three: [] }
  for (const usi of legalMoves(sfen)) {
    const after = play(sfen, usi)
    if (!after.checked) continue
    const replies = legalMoves(after.sfen)
    if (!replies.length) {
      if (isMate(usi, after)) {
        result.one.push({ usi, robust: !legalMoves(withAllDefenderPieces(after.sfen)).length })
      }
      continue
    }
    const forced = replies.every((reply) => {
      const next = play(after.sfen, reply).sfen
      return legalMoves(next).some((m) => isMate(m, play(next, m)))
    })
    if (forced) result.three.push(usi)
  }
  return result
}
