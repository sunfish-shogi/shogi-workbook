import { InitialPositionSFEN, Position } from 'tsshogi'
import { applyUSIMove } from '../../../src/quiz/moves'
import { formatBoard, parseBoard } from './board'

/** その局面で指せる手か */
export function isLegal(sfen: string, usi: string): boolean {
  const position = Position.newBySFEN(sfen)
  const move = position?.createMoveByUSI(usi)
  return !!move && position!.isValidMove(move)
}

/** 候補の局面のうち、その手を指せるもの (無ければ最初の局面) */
export const positionFor = (sfens: string[], usi: string) =>
  sfens.find((sfen) => isLegal(sfen, usi)) ?? sfens[0] ?? ''

/**
 * SFEN を読み取って整える。「position sfen ... moves ...」や「position startpos moves ...」の形なら、
 * 指し手を全て進めた局面にする。読み取れない場合は null を返す
 */
export function normalizeSfen(text: string): string | null {
  const [head, moves] = text.trim().replace(/^position\s+/, '').split(/\s*\bmoves\b\s*/)
  let sfen: string | null = head.replace(/^sfen\s+/, '').replace(/^startpos$/, InitialPositionSFEN.STANDARD)
  for (const usi of moves?.split(/\s+/).filter(Boolean) ?? []) {
    sfen = isLegal(sfen, usi) ? applyUSIMove(sfen, usi) : null
    if (!sfen) return null
  }
  const board = parseBoard(sfen)
  return board && formatBoard(board)
}
