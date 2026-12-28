// 規則に縛られずに局面を編集するための、SFEN の簡単な読み書き
export type Side = 'b' | 'w'
/** kind は SFEN の駒の文字 (小文字) */
export type Piece = { side: Side; kind: string; promoted: boolean }
export type Board = {
  /** squares[段][左からの列] */
  squares: (Piece | null)[][]
  turn: Side
  hands: Record<Side, Record<string, number>>
}

/** 持ち駒の並び順 */
export const handKinds = ['r', 'b', 'g', 's', 'n', 'l', 'p']
export const canPromote = (kind: string) => 'rbsnlp'.includes(kind)

const names: Record<string, string> = {
  k: '玉', r: '飛', b: '角', g: '金', s: '銀', n: '桂', l: '香', p: '歩',
  '+r': '竜', '+b': '馬', '+s': '全', '+n': '圭', '+l': '杏', '+p': 'と',
}
export const pieceName = (kind: string, promoted = false) => names[(promoted ? '+' : '') + kind]

export function parseBoard(sfen: string): Board | null {
  const [rows, turn, hand] = sfen.trim().split(/\s+/)
  if (!rows || !/^[bw]$/.test(turn ?? '') || !/^(-|(\d*[rbgsnlp])+)$/i.test(hand ?? '')) return null
  const squares = rows.split('/').map((row) => {
    if (!/^(\+?[krbgsnlp]|[1-9])+$/i.test(row)) return []
    return [...row.matchAll(/\+?[a-z]|\d/gi)].flatMap(([token]): (Piece | null)[] => {
      if (/\d/.test(token)) return Array(Number(token)).fill(null)
      const c = token.replace('+', '')
      const kind = c.toLowerCase()
      return [{ side: c === kind ? 'w' : 'b', kind, promoted: token.startsWith('+') }]
    })
  })
  if (squares.length !== 9 || squares.some((row) => row.length !== 9)) return null
  const hands: Board['hands'] = { b: {}, w: {} }
  if (hand !== '-') {
    for (const [, n, c] of hand.matchAll(/(\d*)([a-z])/gi)) {
      const kind = c.toLowerCase()
      const side = c === kind ? 'w' : 'b'
      hands[side][kind] = (hands[side][kind] ?? 0) + Number(n || 1)
    }
  }
  return { squares, turn: turn as Side, hands }
}

export function formatBoard({ squares, turn, hands }: Board): string {
  const letter = (side: Side, kind: string) => (side === 'b' ? kind.toUpperCase() : kind)
  const rows = squares.map((row) =>
    row
      .map((p) => (p ? (p.promoted ? '+' : '') + letter(p.side, p.kind) : '1'))
      .join('')
      .replace(/1+/g, (s) => String(s.length)),
  )
  const hand = (['b', 'w'] as const)
    .flatMap((side) =>
      handKinds.map((kind) => {
        const n = hands[side][kind] ?? 0
        return n ? (n > 1 ? n : '') + letter(side, kind) : ''
      }),
    )
    .join('')
  return `${rows.join('/')} ${turn} ${hand || '-'} 1`
}

/** 列 (左から 0 始まり) と段 (上から 0 始まり) を USI 形式のマスにする */
export const squareName = (x: number, y: number) => `${9 - x}${'abcdefghi'[y]}`

/** 指し手を「▲2三銀成(24)」のような日本語にする */
export function moveText(sfen: string, usi: string): string {
  const board = parseBoard(sfen)
  const m = /^(?:([1-9])([a-i])|([A-Z])\*)([1-9])([a-i])(\+?)$/.exec(usi)
  if (!board || !m) return usi
  const mark = board.turn === 'b' ? '▲' : '△'
  const to = `${m[4]}${'一二三四五六七八九'['abcdefghi'.indexOf(m[5])]}`
  if (m[3]) return `${mark}${to}${pieceName(m[3].toLowerCase()) ?? '?'}打`
  const y = 'abcdefghi'.indexOf(m[2])
  const piece = board.squares[y][9 - Number(m[1])]
  if (!piece) return usi
  const zone = (r: number) => (board.turn === 'b' ? r <= 2 : r >= 6)
  const couldPromote =
    !piece.promoted && canPromote(piece.kind) && (zone(y) || zone('abcdefghi'.indexOf(m[5])))
  const suffix = m[6] ? '成' : couldPromote ? '不成' : ''
  return `${mark}${to}${pieceName(piece.kind, piece.promoted)}${suffix}(${m[1]}${y + 1})`
}

const csaNames: Record<string, string> = {
  k: 'OU', r: 'HI', b: 'KA', g: 'KI', s: 'GI', n: 'KE', l: 'KY', p: 'FU',
  '+r': 'RY', '+b': 'UM', '+s': 'NG', '+n': 'NK', '+l': 'NY', '+p': 'TO',
}
const usiPattern = /^(?:([1-9])([a-i])|([RBGSNLP])\*)([1-9])([a-i])(\+?)$/
const digit = (rank: string) => 'abcdefghi'.indexOf(rank) + 1
const rankOf = (n: string) => 'abcdefghi'[Number(n) - 1]

/** USI 形式の指し手を CSA 形式 (手番の符号は省く) にする。動かす駒が無い場合は null を返す */
export function usiToCsa(sfen: string, usi: string): string | null {
  const board = parseBoard(sfen)
  const m = usiPattern.exec(usi)
  if (!board || !m) return null
  const to = `${m[4]}${digit(m[5])}`
  if (m[3]) return `00${to}${csaNames[m[3].toLowerCase()]}`
  const piece = board.squares[digit(m[2]) - 1][9 - Number(m[1])]
  if (piece?.side !== board.turn) return null
  const name = csaNames[(piece.promoted || m[6] ? '+' : '') + piece.kind]
  return name ? `${m[1]}${digit(m[2])}${to}${name}` : null
}

/** 入力された指し手 (CSA 形式。USI 形式も可) を USI 形式にする。局面と合わない場合は null を返す */
export function parseMoveInput(sfen: string, text: string): string | null {
  const board = parseBoard(sfen)
  if (!board) return null
  const m = /^[+-]?(\d)(\d)([1-9])([1-9])([A-Z]{2})$/i.exec(text)
  if (!m) {
    const usi = text.replace(/^[a-z]\*/, (s) => s.toUpperCase())
    return usiPattern.test(usi) ? usi : null
  }
  const to = m[3] + rankOf(m[4])
  const key = Object.keys(csaNames).find((k) => csaNames[k] === m[5].toUpperCase())
  if (!key) return null
  if (m[1] + m[2] === '00') return handKinds.includes(key) ? `${key.toUpperCase()}*${to}` : null
  if (m[1] === '0' || m[2] === '0') return null
  const piece = board.squares[Number(m[2]) - 1][9 - Number(m[1])]
  if (piece?.side !== board.turn || piece.kind !== key.replace('+', '')) return null
  // CSA 形式の駒は動かした後の駒なので、盤上の駒と比べて成る手かどうかを決める
  const promoted = key.startsWith('+')
  if (piece.promoted && !promoted) return null
  return m[1] + rankOf(m[2]) + to + (promoted && !piece.promoted ? '+' : '')
}
