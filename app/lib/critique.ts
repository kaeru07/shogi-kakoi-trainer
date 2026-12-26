import type { Castle, PiecePosition } from './types'

// テストモードの採点と講評。
// 「囲いに必要な駒」= 完成図のうち、初期配置から動かす必要がある自分の駒（玉・金・銀や突く歩など）。
// 相手の駒や動かさなくてよい駒は採点に含めない（含めると何もしなくても高得点になるため）。

export type TestCritique = {
  score: number
  message: string
  goodPoints: string[]
  fixPoints: string[]
}

const PIECE_ORDER = ['玉', '金', '銀', '香', '桂', '飛', '角', '歩']
const PIECE_NAME: Record<string, string> = {
  '玉': '玉',
  '金': '金',
  '銀': '銀',
  '香': '香車',
  '桂': '桂馬',
  '飛': '飛車',
  '角': '角',
  '歩': '歩',
}
const ROW_KANJI = '〇一二三四五六七八九'
const MAX_STRAY_POINTS = 2

const square = (p: { col: number; row: number }) => `${p.col}${ROW_KANJI[p.row]}`
const nameOf = (kanji: string) => PIECE_NAME[kanji] ?? kanji
const samePiece = (a: PiecePosition, b: PiecePosition) =>
  a.col === b.col && a.row === b.row && a.kanji === b.kanji && a.isGote === b.isGote
const order = (kanji: string) => {
  const i = PIECE_ORDER.indexOf(kanji)
  return i === -1 ? PIECE_ORDER.length : i
}

export function requiredPieces(castle: Castle): PiecePosition[] {
  return castle.pieces
    .filter(t => !t.isGote && !castle.testPieces.some(s => samePiece(s, t)))
    .sort((a, b) => order(a.kanji) - order(b.kanji))
}

export function critiqueTest(castle: Castle, current: PiecePosition[]): TestCritique {
  const required = requiredPieces(castle)
  const placed = required.filter(t => current.some(p => samePiece(p, t)))
  const missing = required.filter(t => !placed.includes(t))
  const score = required.length === 0 ? 100 : Math.round((placed.length / required.length) * 100)

  const goodPoints = placed.map(t => `${nameOf(t.kanji)}が${square(t)}に入っている`)

  const fixPoints = missing.map(t => {
    const mine = current.filter(p => !p.isGote && p.kanji === t.kanji)
    if (mine.length === 1) {
      return `${nameOf(t.kanji)}を${square(t)}へ（いまは${square(mine[0])}）`
    }
    const occupant = current.find(p => p.col === t.col && p.row === t.row)
    return occupant
      ? `${square(t)}に${nameOf(t.kanji)}を置こう（いまは${nameOf(occupant.kanji)}がいる）`
      : `${square(t)}に${nameOf(t.kanji)}を置こう`
  })

  // 囲いに使わない駒を動かしてしまった場合の指摘（足りない駒と同じ種類なら上の指摘に含まれるので除く）
  const missingKinds = new Set(missing.map(t => t.kanji))
  const strays = current
    .filter(p => !p.isGote && !missingKinds.has(p.kanji))
    .filter(p => !castle.testPieces.some(s => samePiece(s, p)))
    .filter(p => !castle.pieces.some(t => samePiece(t, p)))
    .sort((a, b) => order(a.kanji) - order(b.kanji))
    .slice(0, MAX_STRAY_POINTS)
  for (const p of strays) {
    fixPoints.push(`${square(p)}の${nameOf(p.kanji)}は、この囲いでは動かさなくて大丈夫です`)
  }

  let message: string
  if (score === 100) message = '完璧！囲い完成です！'
  else if (score >= 75) message = 'あと少しで完成！'
  else if (score >= 50) message = '形が見えてきました'
  else if (score > 0) message = 'まずは玉と金銀の位置を確認しよう'
  else message = 'まだ囲いの形になっていません'

  return { score, message, goodPoints, fixPoints }
}
