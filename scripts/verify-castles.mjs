#!/usr/bin/env node
// 囲いデータ（app/lib/castles.ts）の整合チェック。
//
// 使い方: npm run verify:castles
//   問題が 1 件でもあれば exit 1。
//
// チェック内容（全囲い）:
//   A. 誘導モードの各手が、アプリ自身の駒の動き（app/lib/shogiMoves.ts の getValidMoves）で合法なこと
//      - 移動元に自分の駒がある / 移動先が空いている / その駒の動きで届く
//   B. 指し手の表記（例: ▲5八金左）が、実際に動く駒・移動先と一致していること
//      - 同じ駒種が同じマスへ行ける場合の「右/左」の付け方も確認する
//   C. 各手の表示盤面（boardPosition）が、前の手までを適用した盤面と一致していること
//   D. 手順を最後まで適用した盤面が完成図（pieces）と一致し、玉が手順の中で動いていること
//   E. 誘導モードとテストモードの初期配置が同じで、駒の数が完成図と同じこと
//
// .ts を直接読み込むため、型ストリップ付きで自分自身を再実行する
// （Node 22.6 以降。Node 23.6 以降は既定で有効だがフラグを渡しても害はない）。
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

if (!process.env.__VERIFY_CASTLES_STRIPPED) {
  const r = spawnSync(
    process.execPath,
    ['--experimental-strip-types', '--no-warnings', fileURLToPath(import.meta.url), ...process.argv.slice(2)],
    { stdio: 'inherit', env: { ...process.env, __VERIFY_CASTLES_STRIPPED: '1' } }
  )
  process.exit(r.status ?? 1)
}

const { CASTLES } = await import('../app/lib/castles.ts')
const { getValidMoves } = await import('../app/lib/shogiMoves.ts')

const KANJI_ROW = { '一': 1, '二': 2, '三': 3, '四': 4, '五': 5, '六': 6, '七': 7, '八': 8, '九': 9 }
const sq = (s) => `${s.col}${'〇一二三四五六七八九'[s.row]}`
const at = (board, col, row) => board.find((p) => p.col === col && p.row === row)
const key = (b) => b.map((p) => `${p.isGote ? 'g' : 's'}${p.kanji}${p.col}${p.row}`).sort().join(',')

let problems = 0
const ng = (msg) => {
  console.log(`  [NG] ${msg}`)
  problems++
}

for (const castle of CASTLES) {
  console.log(`== ${castle.id}（${castle.name}） ${castle.guideSteps.length} 手順`)
  let board = castle.guidePieces
  let kingMoved = false

  castle.guideSteps.forEach((step, i) => {
    const tag = `#${i + 1} ${step.move}`
    if (step.boardPosition && key(step.boardPosition) !== key(board)) ng(`${tag}: 表示盤面が前の手までの結果と一致しません`)
    if (!step.from || !step.to) {
      if (i !== castle.guideSteps.length - 1) ng(`${tag}: 最後以外に移動のない手順があります`)
      return
    }
    const piece = at(board, step.from.col, step.from.row)
    if (!piece || piece.isGote) {
      ng(`${tag}: 移動元 ${sq(step.from)} に自分の駒がありません`)
      return
    }
    const legal = getValidMoves(piece, board).some((mv) => mv.col === step.to.col && mv.row === step.to.row)
    if (!legal) ng(`${tag}: ${sq(step.from)} の${piece.kanji}は ${sq(step.to)} へ動けません`)
    if (at(board, step.to.col, step.to.row)) ng(`${tag}: 移動先 ${sq(step.to)} に駒があります`)

    const parsed = step.move.match(/^▲([1-9])([一二三四五六七八九])(歩|香|桂|銀|金|角|飛|玉)(右|左)?$/)
    if (!parsed) {
      ng(`${tag}: 指し手の表記を読み取れません`)
    } else {
      const [, col, row, kanji, side] = parsed
      if (Number(col) !== step.to.col || KANJI_ROW[row] !== step.to.row) ng(`${tag}: 表記の移動先と to ${sq(step.to)} が違います`)
      if (kanji !== piece.kanji) ng(`${tag}: 表記の駒（${kanji}）と動く駒（${piece.kanji}）が違います`)
      const rivals = board.filter(
        (p) => !p.isGote && p !== piece && p.kanji === piece.kanji &&
          getValidMoves(p, board).some((mv) => mv.col === step.to.col && mv.row === step.to.row)
      )
      // 先手から見て「右」は筋の数字が小さい側
      const want = rivals.length === 0 ? undefined : rivals.every((r) => piece.col < r.col) ? '右' : '左'
      if (side !== want) ng(`${tag}: 右/左の表記は「${want ?? 'なし'}」が正しい`)
    }
    if (piece.kanji === '玉') kingMoved = true
    board = [
      ...board.filter((p) => p !== piece && !(p.col === step.to.col && p.row === step.to.row)),
      { ...piece, col: step.to.col, row: step.to.row },
    ]
  })

  if (!kingMoved) ng('手順の中で玉が一度も動きません')
  if (key(board) !== key(castle.pieces)) ng('手順を最後まで適用した盤面が完成図と一致しません')
  if (castle.testPieces.length !== castle.pieces.length) ng('テストの初期配置と完成図で駒の数が違います')
  if (key(castle.guidePieces) !== key(castle.testPieces)) ng('誘導モードとテストモードの初期配置が違います')
}

console.log(`\n結果: 問題 ${problems} 件（対象 ${CASTLES.length} 囲い）`)
process.exit(problems > 0 ? 1 : 0)
