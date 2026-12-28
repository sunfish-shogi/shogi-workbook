import { Color, PieceType } from 'tsshogi'

/** 駒画像の URL (先手の玉は「玉」、後手の玉は「王」の画像を使う) */
export function pieceImage(color: Color, type: PieceType): string {
  const name = color === Color.BLACK && type === PieceType.KING ? 'king2' : type
  const snake = name.replace(/([A-Z])/g, '_$1').toLowerCase()
  return `${import.meta.env.BASE_URL}shogihome/piece/hitomoji_wood/${color}_${snake}.png`
}
