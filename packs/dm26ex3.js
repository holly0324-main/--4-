const OFFICIAL_IMAGE = 'https://dm.takaratomy.co.jp/wp-content/card/';

function unique(values) {
  return [...new Set(values.filter(Boolean))];
}

function imageCandidates(stems) {
  // 公式カード画像は、通常の `dm26ex3-007.jpg` のほか、
  // ハイパーモード / ツインパクト等で `dm26ex3-006a.jpg` のように
  // 末尾 a が付くカードがある。番号だけで決め打ちせず両方を試す。
  const variants = unique(stems.flatMap(stem => {
    if (/[ab]$/i.test(stem)) return [stem];
    return [stem, `${stem}a`, `${stem}b`];
  }));

  return unique(variants.flatMap(stem => [
    `${OFFICIAL_IMAGE}cardimage/${stem}.jpg`,
    `${OFFICIAL_IMAGE}cardthumb/${stem}.jpg`,
  ]));
}

const normalRows = [
  [1, "VIC", "勝利宣言 鬼丸「覇」"],
  [2, "KGM", "王来英雄 モモキングRX"],
  [3, "LEG", "蒼き守護神 ドギラゴン閃"],
  [4, "SR", "神聖龍 エモーショナル・ハードコア"],
  [5, "SR", "ボルシャック・アークゼオスNEX"],
  [6, "SR", "天命＜天下のお嬢様ですのよ＞"],
  [7, "SR", "流星アーシュ＜私が主役!?＞"],
  [8, "SR", "ジュラ子・リューバー＜LOVEですわ＞"],
  [9, "SR", "ボルシャック・ガラワルド"],
  [10, "SR", "永遠のリュウセイ・カイザー"],
  [11, "SR", "真久間メガ＜ボクにおまかせ！＞"],
  [12, "SR", "クリム・美心・ギャラクシー＜アガる！＞"],
  [13, "SR", "超神龍バイラス・カースド"],
  [14, "SR", "邪帝類五龍目 ドミティウス"],
  [15, "SR", "音卿の精霊龍 ラフルル・ラブ / 「未来から来る、だからミラクル」"],
  [16, "SR", "庵野しゅうら＜楽しんでね！＞"],
  [17, "SR", "伍代ドーラ＜楽勝じゃ！＞"],
  [18, "SR", "ボルシャック・ドラゴ大王"],
  [19, "SR", "無双と竜機の伝説"],
  [20, "SR", "龍風混成 ザーディクリカ"],
  [21, "SR", "庵野水晶＜がんばるっ!!＞"],
  [22, "SR", "恋葉ココア"],
  [23, "SR", "砕慄接続 グレイトフル・ベン"],
  [24, "SR", "王道の革命 ドギラゴン"],
  [25, "SR", "桜龍パーフェクト・スターズ"],
  [26, "VR", "サーヴァ・K・ゼオス＜スゴイ！＞"],
  [27, "VR", "玖伍零壱"],
  [28, "VR", "蒼斬しのぶ＜やったるばい！＞"],
  [29, "VR", "バイケンの海幻"],
  [30, "VR", "熊田不死子＜かわいらしいわ～＞"],
  [31, "VR", "闇王ゼーロ"],
  [32, "VR", "深淵の逆転撃"],
  [33, "VR", "地封院ギャイ＜まかしとき！＞"],
  [34, "VR", "春咲栄久＜アンコールだ＞"],
  [35, "VR", "ボルシャック・ロマネスク"],
  [36, "VR", "王闘の大地"],
  [37, "VR", "行くよー！Jack-Pot、ハイチーズ！"],
  [38, "VR", "行くよー！アオハル、ハイチーズ！"],
  [39, "VR", "桜龍スプリング・アース"],
  [40, "VR", "行くよー！生徒会、ハイチーズ！"],
  [41, "R", "DG-パルテノン ～龍の創り出される地～"],
  [42, "R", "庵野しゅうら"],
  [43, "R", "サーヴァ・K・ゼオス"],
  [44, "R", "ドラゴンズ・サイン"],
  [45, "R", "スローリー・チェーン"],
  [46, "R", "ルード・ザーナ＜音が鳴いてる＞"],
  [47, "R", "ルード・ザーナ"],
  [48, "R", "蒼神龍トライクラブ・トライショット"],
  [49, "R", "蒼斬しのぶ"],
  [50, "R", "江戸素・Q・真理＜計算通り！＞"],
  [51, "R", "吹貴ゼツ"],
  [52, "R", "B.F.F. モーメント"],
  [53, "R", "Dの機関 オール・フォー・ワン"],
  [54, "R", "帝王坂∞＜…………！＞"],
  [55, "R", "熊田すず"],
  [56, "R", "最終龍覇 ボロフ"],
  [57, "R", "熊田すず＜わらわは天才！＞"],
  [58, "R", "阿武祖怒幽竜"],
  [59, "R", "龍騎旋竜ボルシャック・バルガ"],
  [60, "R", "真久間メガ"],
  [61, "R", "メガ・メイキング・ドラゴン"],
  [62, "R", "エクス・リボルバー・ドラゴン"],
  [63, "R", "春咲栄久"],
  [64, "R", "ドラゴカリプス・デイ"],
  [65, "R", "スクランブル・チェンジ"],
  [66, "R", "キリモミ・ヤマアラシ"],
  [67, "R", "龍世界 ～龍の降臨する地～"],
  [68, "R", "闘争類拳嘩目 ステゴロ・カイザー / お清めシャラップ"],
  [69, "R", "地封院ギャイ"],
  [70, "R", "宿禰マロン＜最強傑作でし！＞"],
  [71, "R", "帝哲人＜声出していけヨ！＞"],
  [72, "R", "星増樹"],
  [73, "R", "星増樹＜あきない遊びだぜ！＞"],
  [74, "R", "ミステリー・キューブ"],
  [75, "R", "龍の呼び声"],
  [76, "R", "母なる星域"],
  [77, "R", "Dの花道 ズンドコ晴れ舞台"],
  [78, "R", "天使と悪魔の墳墓"],
  [79, "R", "帝王坂∞"],
  [80, "R", "ブレイン・スラッシュ"],
  [81, "R", "流星アーシュ"],
  [82, "R", "蒼龍の大地"],
  [83, "R", "メンデルスゾーン"],
  [84, "R", "メンデルスゾーン"],
  [85, "R", "メンデルスゾーン"],
  [86, "R", "庵野水晶"],
  [87, "R", "T・T・T"],
  [88, "R", "雨森まもり"],
  [89, "R", "ジュラ子・リューバー"],
  [90, "R", "宿禰マロン"],
  [91, "R", "伍代ドーラ"],
  [92, "U", "スラッシュ・チャージャー"],
  [93, "U", "龍の世界 龍幻郷"],
  [94, "C", "ケンザン・チャージャー"],
  [95, "C", "ブレイン・Re:チャージャー"],
  [96, "C", "龍脈術 落城の計"],
  [97, "C", "ボイル・チャージャー"],
  [98, "C", "ライフプラン・Re:チャージャー"],
  [99, "C", "ボルシャック・栄光・ルピア"],
  [100, "C", "ネオ・ボルシャック・ドラゴン / ボルシャックゾーン"],
];

const normalCards = normalRows.map(([number, rarity, name]) => {
  const no = String(number).padStart(3, '0');
  return {
    id: `normal-${no}`,
    number,
    displayNo: no,
    code: `${no}/100`,
    rarity,
    name,
    imageUrls: imageCandidates([`dm26ex3-${no}`]),
  };
});

const secretRows = [
  [1, "SR", "天命＜天下のお嬢様ですのよ＞", 6],
  [2, "SR", "流星アーシュ＜私が主役!?＞", 7],
  [3, "SR", "ジュラ子・リューバー＜LOVEですわ＞", 8],
  [4, "SR", "真久間メガ＜ボクにおまかせ！＞", 11],
  [5, "SR", "クリム・美心・ギャラクシー＜アガる！＞", 12],
  [6, "SR", "庵野しゅうら＜楽しんでね！＞", 16],
  [7, "SR", "伍代ドーラ＜楽勝じゃ！＞", 17],
  [8, "SR", "庵野水晶＜がんばるっ!!＞", 21],
  [9, "VR", "サーヴァ・K・ゼオス＜スゴイ！＞", 26],
  [10, "VR", "蒼斬しのぶ＜やったるばい！＞", 28],
  [11, "VR", "熊田不死子＜かわいらしいわ～＞", 30],
  [12, "VR", "地封院ギャイ＜まかしとき！＞", 33],
  [13, "VR", "春咲栄久＜アンコールだ＞", 34],
  [14, "R", "ルード・ザーナ＜音が鳴いてる＞", 46],
  [15, "R", "江戸素・Q・真理＜計算通り！＞", 50],
  [16, "R", "帝王坂∞＜…………！＞", 54],
  [17, "R", "熊田すず＜わらわは天才！＞", 57],
  [18, "R", "宿禰マロン＜最強傑作でし！＞", 70],
  [19, "R", "帝哲人＜声出していけヨ！＞", 71],
  [20, "R", "星増樹＜あきない遊びだぜ！＞", 73],
];

const secretCards = secretRows.map(([number, rarity, name, baseNumber]) => {
  const no = String(number).padStart(3, '0');
  const baseNo = String(baseNumber).padStart(3, '0');
  return {
    id: `secret-${no}`,
    number,
    displayNo: `秘${number}`,
    code: `㊙${number}/㊙20`,
    rarity,
    name,
    imageUrls: imageCandidates([`dm26ex3-SEC${no}a`, `dm26ex3-SEC${no}`, `dm26ex3-${baseNo}`]),
  };
});

const signedCards = secretRows.map(([number, rarity, name, baseNumber]) => {
  const no = String(number).padStart(3, '0');
  const baseNo = String(baseNumber).padStart(3, '0');
  return {
    id: `signed-${no}`,
    number,
    displayNo: `秘${number}超`,
    code: `㊙${number}超/㊙20`,
    rarity,
    name,
    imageUrls: imageCandidates([`dm26ex3-SEC${no}CHOa`, `dm26ex3-SEC${no}CHO`, `dm26ex3-SEC${no}a`, `dm26ex3-${baseNo}`]),
  };
});

const dragonRows = [
  [1, "龍世界 ドラゴ大王"],
  [2, "∞龍 ゲンムエンペラー"],
  [3, "煌龍 サッヴァーク"],
  [4, "「修羅」の頂 VAN・ベートーベン"],
  [5, "蒼神龍アナザー・ワールド"],
  [6, "斬隠蒼頭龍バイケン"],
  [7, "超竜バジュラズテラ"],
  [8, "メガ・マグマ・ドラゴン"],
  [9, "地封龍 ギャイア"],
  [10, "水晶の王 ゴスペル"],
  [11, "流星のガイアッシュ・カイザー"],
  [12, "ボルバルザーク・エクス"],
  [13, "龍仙ロマネスク"],
  [14, "悪魔龍 ダークマスターズ"],
  [15, "インフェル星樹"],
];

const dragonCards = dragonRows.map(([number, name]) => {
  const no = String(number).padStart(3, '0');
  return {
    id: `dragon-${no}`,
    number,
    displayNo: `DCR${number}`,
    code: `DCR${number}/DCR15`,
    rarity: 'DCR',
    name,
    imageUrls: imageCandidates([`dm26ex3-DCR${no}`, `dm26ex3-DCR${no}a`]),
  };
});

const diamondRows = [
  [1, "SR", "流星アーシュ＜私が主役!?＞", 7],
  [2, "SR", "真久間メガ＜ボクにおまかせ！＞", 11],
  [3, "VR", "サーヴァ・K・ゼオス＜スゴイ！＞", 26],
  [4, "VR", "地封院ギャイ＜まかしとき！＞", 33],
  [5, "R", "熊田すず＜わらわは天才！＞", 57],
];

const diamondCards = diamondRows.map(([number, rarity, name, baseNumber]) => {
  const no = String(number).padStart(3, '0');
  const baseNo = String(baseNumber).padStart(3, '0');
  return {
    id: `diamond-${no}`,
    number,
    displayNo: `SSP${number}`,
    code: `SSP${number}/SSP5`,
    rarity,
    name,
    imageUrls: imageCandidates([`dm26ex3-SSP${no}`, `dm26ex3-SSP${no}a`, `dm26ex3-${baseNo}`]),
  };
});

export const pack = {
  id: 'dm26-ex3',
  shortName: 'ドラ娘100％',
  name: 'DM26-EX3 キャラプレミアムパック ドラゴン娘になりたくないっ！ 文化祭だョ！全員集合!!ドラ娘100％パック',
  imageSourceName: 'デュエル・マスターズ公式',
  imageSourceUrl: 'https://dm.takaratomy.co.jp/product/dm26ex3/',
  defaultCategoryId: 'normal',
  categories: [
    { id: 'normal', shortLabel: '通常', label: '通常版100種', targetCopies: 4, mode: 'fourCon', cards: normalCards },
    { id: 'secret', shortLabel: 'シク', label: 'シークレット20種', targetCopies: 1, mode: 'collection', cards: secretCards },
    { id: 'signed', shortLabel: 'サイン', label: 'サイン20種', targetCopies: 1, mode: 'collection', cards: signedCards },
    { id: 'dragon', shortLabel: 'ドラゴン変身', label: 'ドラゴン変身レア15種', targetCopies: 1, mode: 'collection', cards: dragonCards },
    { id: 'diamond', shortLabel: 'ダイヤモンド', label: 'ダイヤモンドトレジャー5種', targetCopies: 1, mode: 'collection', cards: diamondCards },
  ],
};
