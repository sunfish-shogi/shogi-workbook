import { Position } from 'tsshogi'

/** 局面に USI 形式の指し手を適用した後の SFEN を返す。不正な指し手の場合は null を返す。 */
export function applyUSIMove(sfen: string, usi: string): string | null {
  const position = Position.newBySFEN(sfen)
  if (!position) {
    return null
  }
  const move = position.createMoveByUSI(usi)
  if (!move || !position.doMove(move)) {
    return null
  }
  return position.sfen
}
