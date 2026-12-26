import type { BoardHighlight, Castle, GuideStep, PiecePosition } from './types'

const GOTE_STANDARD: PiecePosition[] = [
  { kanji: '香', col: 9, row: 1, isGote: true },
  { kanji: '桂', col: 8, row: 1, isGote: true },
  { kanji: '銀', col: 7, row: 1, isGote: true },
  { kanji: '金', col: 6, row: 1, isGote: true },
  { kanji: '玉', col: 5, row: 1, isGote: true },
  { kanji: '金', col: 4, row: 1, isGote: true },
  { kanji: '銀', col: 3, row: 1, isGote: true },
  { kanji: '桂', col: 2, row: 1, isGote: true },
  { kanji: '香', col: 1, row: 1, isGote: true },
  { kanji: '飛', col: 8, row: 2, isGote: true },
  { kanji: '角', col: 2, row: 2, isGote: true },
  ...Array.from({ length: 9 }, (_, i): PiecePosition => ({
    kanji: '歩', col: 9 - i, row: 3, isGote: true,
  })),
]

const SENTE_STANDARD: PiecePosition[] = [
  { kanji: '歩', col: 9, row: 7, isGote: false },
  { kanji: '歩', col: 8, row: 7, isGote: false },
  { kanji: '歩', col: 7, row: 7, isGote: false },
  { kanji: '歩', col: 6, row: 7, isGote: false },
  { kanji: '歩', col: 5, row: 7, isGote: false },
  { kanji: '歩', col: 4, row: 7, isGote: false },
  { kanji: '歩', col: 3, row: 7, isGote: false },
  { kanji: '歩', col: 2, row: 7, isGote: false },
  { kanji: '歩', col: 1, row: 7, isGote: false },
  { kanji: '角', col: 8, row: 8, isGote: false },
  { kanji: '飛', col: 2, row: 8, isGote: false },
  { kanji: '香', col: 9, row: 9, isGote: false },
  { kanji: '桂', col: 8, row: 9, isGote: false },
  { kanji: '銀', col: 7, row: 9, isGote: false },
  { kanji: '金', col: 6, row: 9, isGote: false },
  { kanji: '玉', col: 5, row: 9, isGote: false },
  { kanji: '金', col: 4, row: 9, isGote: false },
  { kanji: '銀', col: 3, row: 9, isGote: false },
  { kanji: '桂', col: 2, row: 9, isGote: false },
  { kanji: '香', col: 1, row: 9, isGote: false },
]

const INITIAL_PIECES: PiecePosition[] = [
  ...GOTE_STANDARD,
  ...SENTE_STANDARD,
]

// --- Guide step helpers ---

function movePiece(
  pieces: PiecePosition[],
  from: BoardHighlight,
  to: BoardHighlight
): PiecePosition[] {
  const idx = pieces.findIndex(p => p.col === from.col && p.row === from.row)
  if (idx === -1) return pieces
  const moving = pieces[idx]
  return [
    ...pieces.filter((p, i) => i !== idx && !(p.col === to.col && p.row === to.row)),
    { ...moving, col: to.col, row: to.row },
  ]
}

type MoveSpec = {
  move: string
  hint: string
  from: BoardHighlight | null
  to: BoardHighlight | null
}

function buildGuideSteps(initial: PiecePosition[], specs: MoveSpec[]): GuideStep[] {
  const result: GuideStep[] = []
  let board = initial

  for (const s of specs) {
    result.push({
      move: s.move,
      hint: s.hint,
      highlight: s.to ?? undefined,
      from: s.from ?? undefined,
      to: s.to ?? undefined,
      boardPosition: board,
    })
    if (s.from && s.to) {
      board = movePiece(board, s.from, s.to)
    }
  }

  return result
}

// 完成図は「初期配置に手順をすべて適用した盤面」から作る。
// 手順と完成図が食い違わないよう、完成図を別に手書きしない。
function finalPosition(initial: PiecePosition[], specs: MoveSpec[]): PiecePosition[] {
  let board = initial
  for (const s of specs) {
    if (s.from && s.to) board = movePiece(board, s.from, s.to)
  }
  return board
}

function moveList(specs: MoveSpec[]): string[] {
  return specs.filter(s => s.from && s.to).map(s => s.move)
}

const m = (
  move: string,
  hint: string,
  from: [number, number],
  to: [number, number]
): MoveSpec => ({
  move,
  hint,
  from: { col: from[0], row: from[1] },
  to: { col: to[0], row: to[1] },
})

const done = (move: string, hint: string): MoveSpec => ({ move, hint, from: null, to: null })

// 手順はすべて「先手だけが続けて指す」前提で、駒の動きとして合法な手だけで組む。
// 変更したら npm run verify:castles で合法性と完成図の一致を確認すること。

// 振り飛車（四間飛車）で玉を右側へ運ぶ共通の前半
const SHIKENBISHA_KING_TO_28: MoveSpec[] = [
  m('▲7六歩', '角道を開けます。🟡の駒を🟢のマスへ動かしてください。', [7, 7], [7, 6]),
  m('▲6六歩', '6筋の歩を突いて角道を止め、飛車を振る準備をします。', [6, 7], [6, 6]),
  m('▲6八飛', '飛車を6筋に振ります（四間飛車）。玉の通り道が空きます。', [2, 8], [6, 8]),
  m('▲4八玉', '玉を右側へ移動させ始めます。', [5, 9], [4, 8]),
  m('▲3八玉', '玉をさらに右へ。飛車から遠ざけるのが振り飛車の基本です。', [4, 8], [3, 8]),
  m('▲2八玉', '玉を2八に収めます。ここが美濃囲いの玉の定位置です。', [3, 8], [2, 8]),
  m('▲3八銀', '右の銀を3八に上げ、玉の左斜め前を守ります。', [3, 9], [3, 8]),
]

// 美濃囲い（本美濃）
const MINO_MOVE_SPECS: MoveSpec[] = [
  ...SHIKENBISHA_KING_TO_28,
  m('▲5八金左', '左の金を5八に上げます。4九の金・3八の銀とつながり本美濃の完成です。', [6, 9], [5, 8]),
  done('美濃囲い完成！', '玉2八・銀3八・金4九・金5八の美濃囲いが完成しました！'),
]

// 高美濃: 美濃囲いから4七に金を上げる
const TAKAMINO_MOVE_SPECS: MoveSpec[] = [
  ...MINO_MOVE_SPECS.slice(0, -1),
  m('▲4六歩', '4筋の歩を突き、金が4七へ上がるマスを空けます。', [4, 7], [4, 6]),
  m('▲4七金', '5八の金を4七に上げます。玉の上部が厚くなります。', [5, 8], [4, 7]),
  m('▲3六歩', '3筋の歩も突いて、4七の金と歩の形を整えます。', [3, 7], [3, 6]),
  done('高美濃囲い完成！', '玉2八・銀3八・金4七・金4九の高美濃囲いが完成しました！'),
]

// 銀冠: 高美濃から銀を2七に上げる
const GINKAN_MOVE_SPECS: MoveSpec[] = [
  ...TAKAMINO_MOVE_SPECS.slice(0, -1),
  m('▲2六歩', '2筋の歩を突き、銀が2七へ上がるマスを空けます。', [2, 7], [2, 6]),
  m('▲2七銀', '銀を2七に上げます。玉の真上を銀が守る「銀の冠」です。', [3, 8], [2, 7]),
  m('▲3八金', '4九の金を3八に上げ、銀が抜けたあとを埋めます。', [4, 9], [3, 8]),
  done('銀冠完成！', '玉2八・銀2七・金3八・金4七の銀冠が完成しました！'),
]

// 矢倉囲い（金矢倉）
const YAGURA_MOVE_SPECS: MoveSpec[] = [
  m('▲7六歩', '7筋の歩を突きます。🟡の駒を🟢のマスへ動かしてください。', [7, 7], [7, 6]),
  m('▲6八銀', '左の銀を6八に上げます。', [7, 9], [6, 8]),
  m('▲6六歩', '6筋の歩を突いて角道を止めます。', [6, 7], [6, 6]),
  m('▲7七銀', '銀を7七に上げます。矢倉の要の銀です。', [6, 8], [7, 7]),
  m('▲7八金', '左の金を7八に上げます。', [6, 9], [7, 8]),
  m('▲5八金', '右の金を5八に上げ、6七へ向かいます。', [4, 9], [5, 8]),
  m('▲6七金右', '5八の金を6七に上げます。金銀3枚で矢倉の屋根ができます。', [5, 8], [6, 7]),
  m('▲7九角', '角を7九に引き、玉の通り道を空けます。', [8, 8], [7, 9]),
  m('▲6八角', '角を6八へ移します。7九と8八が玉のために空きました。', [7, 9], [6, 8]),
  m('▲6九玉', '玉を左へ移動させ始めます。', [5, 9], [6, 9]),
  m('▲7九玉', '玉をさらに左へ。', [6, 9], [7, 9]),
  m('▲8八玉', '玉を8八に収めます。矢倉囲いの完成です！', [7, 9], [8, 8]),
  done('矢倉囲い完成！', '玉8八・金7八・銀7七・金6七の金矢倉が完成しました！'),
]

// 舟囲い（居飛車の急戦向け）
const FUNE_MOVE_SPECS: MoveSpec[] = [
  m('▲7六歩', '角道を開けます。🟡の駒を🟢のマスへ動かしてください。', [7, 7], [7, 6]),
  m('▲6八玉', '玉を左へ寄せ、飛車から遠ざけます。', [5, 9], [6, 8]),
  m('▲7八玉', '玉を7八に収めます。舟囲いの玉の位置です。', [6, 8], [7, 8]),
  m('▲5八金右', '右の金を5八に上げます。6九の金と並んで玉を守ります。', [4, 9], [5, 8]),
  done('舟囲い完成！', '玉7八・金6九・金5八の舟囲いが完成しました！少ない手数で組めるのが特長です。'),
]

// 居飛車穴熊
const IBISHA_ANAGUMA_MOVE_SPECS: MoveSpec[] = [
  m('▲7六歩', '角道を開けます。🟡の駒を🟢のマスへ動かしてください。', [7, 7], [7, 6]),
  m('▲6八玉', '玉を左へ移動させ始めます。', [5, 9], [6, 8]),
  m('▲7八玉', '玉をさらに左へ。', [6, 8], [7, 8]),
  m('▲7七角', '角を7七に上がり、8八を玉のために空けます。', [8, 8], [7, 7]),
  m('▲8八玉', '玉を8八へ。穴熊の入り口です。', [7, 8], [8, 8]),
  m('▲9八香', '香車を9八に上げ、玉が入る9九を空けます。', [9, 9], [9, 8]),
  m('▲9九玉', '玉を9九に潜らせます。穴熊の「穴」に入りました。', [8, 8], [9, 9]),
  m('▲8八銀', '銀で8八にふたをします。玉の斜め前を守る穴熊の急所です。', [7, 9], [8, 8]),
  m('▲7九金', '金を7九に寄せ、銀とくっつけて完成です！', [6, 9], [7, 9]),
  done('居飛車穴熊完成！', '玉9九・香9八・銀8八・金7九の居飛車穴熊が完成しました！'),
]

// 振り飛車穴熊（三間飛車）
const FURIBISHA_ANAGUMA_MOVE_SPECS: MoveSpec[] = [
  m('▲7六歩', '角道を開けます。🟡の駒を🟢のマスへ動かしてください。', [7, 7], [7, 6]),
  m('▲7八飛', '飛車を7筋に振ります（三間飛車）。玉の通り道が空きます。', [2, 8], [7, 8]),
  m('▲4八玉', '玉を右側へ移動させ始めます。', [5, 9], [4, 8]),
  m('▲3八玉', '玉をさらに右へ。', [4, 8], [3, 8]),
  m('▲2八玉', '玉を2八へ。穴熊の入り口です。', [3, 8], [2, 8]),
  m('▲1八香', '香車を1八に上げ、玉が入る1九を空けます。', [1, 9], [1, 8]),
  m('▲1九玉', '玉を1九に潜らせます。', [2, 8], [1, 9]),
  m('▲2八銀', '銀で2八にふたをします。振り飛車穴熊の要です。', [3, 9], [2, 8]),
  m('▲3九金', '右の金を3九に寄せ、銀とくっつけて完成です！', [4, 9], [3, 9]),
  done('振り飛車穴熊完成！', '玉1九・香1八・銀2八・金3九の振り飛車穴熊が完成しました！'),
]

export const CASTLES: Castle[] = [
  {
    id: 'mino',
    name: '美濃囲い',
    type: 'furibisha',
    difficulty: 'easy',
    tags: ['振り飛車向き'],
    description: [
      'バランスが良く扱いやすい',
      '横からの攻めに強い',
      '初心者におすすめの基本形',
    ],
    features: [
      'バランスが良く扱いやすい',
      '横からの攻めに強い',
      '少ない手数で組める',
    ],
    weaknesses: [
      '端を攻められると弱い',
      '玉頭（上から）の攻めにやや弱い',
      '攻めがやや受け身になりやすい',
    ],
    recommendedAgainst: '居飛車（対抗形）\n急戦にも持久戦にも使える',
    basicSteps: moveList(MINO_MOVE_SPECS),
    pieces: finalPosition(INITIAL_PIECES, MINO_MOVE_SPECS),
    guidePieces: INITIAL_PIECES,
    guideSteps: buildGuideSteps(INITIAL_PIECES, MINO_MOVE_SPECS),
    testPieces: INITIAL_PIECES,
  },
  {
    id: 'takamino',
    name: '高美濃',
    type: 'furibisha',
    difficulty: 'medium',
    tags: ['振り飛車向き'],
    description: [
      '美濃囲いをさらに発展させた形',
      '玉の上部が厚くなる',
      'しっかり捌きたい人に向く',
    ],
    features: [
      '美濃囲いより上からの攻めに強い',
      '銀冠へ発展できる',
      '持久戦に強い',
    ],
    weaknesses: [
      '組むのに手数がかかる',
      '横からの攻めは本美濃よりやや弱い',
    ],
    recommendedAgainst: '持久戦志向の居飛車党',
    basicSteps: moveList(TAKAMINO_MOVE_SPECS),
    pieces: finalPosition(INITIAL_PIECES, TAKAMINO_MOVE_SPECS),
    guidePieces: INITIAL_PIECES,
    guideSteps: buildGuideSteps(INITIAL_PIECES, TAKAMINO_MOVE_SPECS),
    testPieces: INITIAL_PIECES,
  },
  {
    id: 'ginkan',
    name: '銀冠',
    type: 'furibisha',
    difficulty: 'medium',
    tags: ['振り飛車向き'],
    description: [
      '高美濃から銀を2七に上げた形',
      '玉の真上を銀が守る',
      '持久戦で頼れる囲い',
    ],
    features: [
      '玉の上部がとても厚い',
      '持久戦に強い',
      '相穴熊を避けたいときにも使える',
    ],
    weaknesses: [
      '組むのに手数がかかる',
      '端攻めや横からの攻めに注意',
    ],
    recommendedAgainst: '居飛車の持久戦（穴熊など）',
    basicSteps: moveList(GINKAN_MOVE_SPECS),
    pieces: finalPosition(INITIAL_PIECES, GINKAN_MOVE_SPECS),
    guidePieces: INITIAL_PIECES,
    guideSteps: buildGuideSteps(INITIAL_PIECES, GINKAN_MOVE_SPECS),
    testPieces: INITIAL_PIECES,
  },
  {
    id: 'yagura',
    name: '矢倉囲い',
    type: 'ibisha',
    difficulty: 'hard',
    tags: ['居飛車向き'],
    description: [
      '居飛車の代表的な堅い囲い',
      '金銀3枚で玉を守る',
      '囲いの理解が重要',
    ],
    features: [
      '上からの攻めに強い',
      '持久戦に強い',
      '攻めと守りのバランスが良い',
    ],
    weaknesses: [
      '組むのに多くの手数',
      '急戦に崩されることも',
    ],
    recommendedAgainst: '相居飛車（矢倉戦）',
    basicSteps: moveList(YAGURA_MOVE_SPECS),
    pieces: finalPosition(INITIAL_PIECES, YAGURA_MOVE_SPECS),
    guidePieces: INITIAL_PIECES,
    guideSteps: buildGuideSteps(INITIAL_PIECES, YAGURA_MOVE_SPECS),
    testPieces: INITIAL_PIECES,
  },
  {
    id: 'fune',
    name: '舟囲い',
    type: 'ibisha',
    difficulty: 'medium',
    tags: ['居飛車向き'],
    description: [
      '居飛車の急戦で使う基本の囲い',
      '少ない手数で組める',
      'すぐに攻めに移れる',
    ],
    features: [
      '素早く組める',
      '攻撃的な構え',
      '柔軟な対応が可能',
    ],
    weaknesses: [
      '守りが薄い',
      '持久戦には向かない',
    ],
    recommendedAgainst: '振り飛車（居飛車の急戦で）',
    basicSteps: moveList(FUNE_MOVE_SPECS),
    pieces: finalPosition(INITIAL_PIECES, FUNE_MOVE_SPECS),
    guidePieces: INITIAL_PIECES,
    guideSteps: buildGuideSteps(INITIAL_PIECES, FUNE_MOVE_SPECS),
    testPieces: INITIAL_PIECES,
  },
  {
    id: 'ibisha-anaguma',
    name: '居飛車穴熊',
    type: 'ibisha',
    difficulty: 'hard',
    tags: ['居飛車向き'],
    description: [
      '最も堅固な囲いの一つ',
      '守りを固めて攻撃を狙う',
      '上級者向けの戦法',
    ],
    features: [
      '圧倒的な堅さ',
      '持久戦最強クラス',
      '玉が安全',
    ],
    weaknesses: [
      '組むのが難しい',
      '攻めへの転換に手数',
      '端攻めに注意',
    ],
    recommendedAgainst: '振り飛車党（対振り飛車で多用）',
    basicSteps: moveList(IBISHA_ANAGUMA_MOVE_SPECS),
    pieces: finalPosition(INITIAL_PIECES, IBISHA_ANAGUMA_MOVE_SPECS),
    guidePieces: INITIAL_PIECES,
    guideSteps: buildGuideSteps(INITIAL_PIECES, IBISHA_ANAGUMA_MOVE_SPECS),
    testPieces: INITIAL_PIECES,
  },
  {
    id: 'furibisha-anaguma',
    name: '振り飛車穴熊',
    type: 'furibisha',
    difficulty: 'hard',
    tags: ['振り飛車向き'],
    description: [
      '振り飛車の最強囲い',
      '玉を遠く囲って戦う',
      '受けの強さは抜群',
    ],
    features: [
      '振り飛車最強の守り',
      '長期戦で力を発揮',
      '王手がかかりにくい',
    ],
    weaknesses: [
      '組むのが長い',
      '端攻めを食らいやすい',
      '攻めの駒が使いにくい',
    ],
    recommendedAgainst: '居飛車党（相穴熊も含む）',
    basicSteps: moveList(FURIBISHA_ANAGUMA_MOVE_SPECS),
    pieces: finalPosition(INITIAL_PIECES, FURIBISHA_ANAGUMA_MOVE_SPECS),
    guidePieces: INITIAL_PIECES,
    guideSteps: buildGuideSteps(INITIAL_PIECES, FURIBISHA_ANAGUMA_MOVE_SPECS),
    testPieces: INITIAL_PIECES,
  },
]

export function getCastle(id: string): Castle | undefined {
  return CASTLES.find(c => c.id === id)
}
