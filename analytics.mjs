import fs from "node:fs";
// X Growth Radar — nk-dash 互換スコア・分析エンジン (pure ESM)

export const MINOR_RE = /(?:高校生|中学生|小学生|高[1-3１-３]|中[1-3１-３]|(?:^|[^a-zA-Z0-9])(?:[LF]?JK[1-3]?|JC[1-3]?|DK[1-3]?|JS|U18|u18|U20|u20)(?:[^a-zA-Z0-9]|$)|(?:1[0-9]|20)\s*(?:歳|才|yo)|(?:1[0-9]|20)歳|未成年|０[6-9]line|0[6-9]line|0[6-9]年(?:生|まれ)|200[6-9]年|201[0-9]年|現役JK|女子高生|男子高生|専門学生1年|大学1年|18↑|19↓|20↓|(?:^|[^\d])(?:1[0-9]|20)\s*[\/／]\s*(?!\d)|10代(?!の頃)|１０代(?!の頃)|女子大\s*[1１一]年|(?:^|[^\d])0[6-9][\.．]\s*\d{1,2}\s*[\/／]\s*\d{1,2}|(?:^|[^\d０-９])(?:1[0-9]|20)(?:大学生|専門学生|ゲイ)|[１][０-９]\s*(?:歳|才)|２０\s*(?:歳|才)|(?:^|[\s|｜/／])中学(?:$|[\s|｜/／])|(?:1[0-9]|20|[１][０-９]|２０)\s*(?:ｻｲ|サイ)|(?:^|[^\d０-９\/／.．\-])(?:200[6-9]|２００[6-9６-９])(?![\d０-９\/／.．\-年])|(?:^|\|\|\s*)(?:0[6-9]|０[6-9])(?=$|[\s|｜\/／,、。!！♡])|[\u3040-\u30ff\u4e00-\u9fff🚺♀]\s*(?:0[6-9]|０[6-9])(?=$|[\s|｜\/／,、。!！♡])|(?:^|[^\d０-９\/／.．])(?:0[6-9]|０[6-9])\s*(?:JD|jd|女子大)|(?:^|[\s、,，|｜])[^\s、,，|｜]{1,8}高[^\s、,，|｜校]{0,6}部\s*[1-3１-３]|(?:^|[^\d０-９])(?:1[0-9]|20|[１][０-９]|２０)\s*[、,，]\s*(?![0-9０-９])|(?:^|\n)\s*(?:1[0-9]|20|[１][０-９]|２０)\s*(?=$|\n)|(?:^|\n)\s*(?:1[0-9]|20|[１][０-９]|２０)\s+(?:[0-9０-９]{3}(?![0-9０-９])|(?![0-9０-９代]))|[|｜]\s*(?:1[0-9]|20|[１][０-９]|２０)\s*[|｜])/i;

export const DM_SOLICIT_RE = /(?:副業|稼げる|不労所得|投資案件|バイナリー|FX自動|現金配布|PayPay配布|お金配り|パパ活募集|ママ活募集|援助交際|業者の|紹介報酬|DMで稼|DMに誘導|LINE登録で[0-9万]+円)/i;

export const JAPAN_REGIONS = [
  { region: "北海道", prefs: [{ name: "北海道", kw: ["北海道", "札幌", "旭川", "函館", "釧路", "帯広"] }] },
  { region: "東北", prefs: [
    { name: "青森", kw: ["青森", "弘前", "八戸"] },
    { name: "岩手", kw: ["岩手", "盛岡"] },
    { name: "宮城", kw: ["宮城", "仙台", "東北"] },
    { name: "秋田", kw: ["秋田"] },
    { name: "山形", kw: ["山形"] },
    { name: "福島", kw: ["福島", "郡山", "いわき"] },
  ]},
  { region: "関東", prefs: [
    { name: "東京", kw: ["東京", "都内", "新宿", "渋谷", "池袋", "品川", "上野", "秋葉原", "町田", "立川", "関東"] },
    { name: "神奈川", kw: ["神奈川", "横浜", "川崎", "湘南", "藤沢", "相模原", "横須賀"] },
    { name: "埼玉", kw: ["埼玉", "大宮", "浦和", "川口", "川越", "所沢"] },
    { name: "千葉", kw: ["千葉", "船橋", "柏", "松戸", "市川", "津田沼"] },
    { name: "茨城", kw: ["茨城", "水戸", "つくば"] },
    { name: "栃木", kw: ["栃木", "宇都宮"] },
    { name: "群馬", kw: ["群馬", "高崎", "前橋"] },
  ]},
  { region: "中部", prefs: [
    { name: "愛知", kw: ["愛知", "名古屋", "栄", "豊田", "岡崎", "豊橋", "東海"] },
    { name: "静岡", kw: ["静岡", "浜松", "沼津"] },
    { name: "岐阜", kw: ["岐阜"] },
    { name: "新潟", kw: ["新潟", "長岡"] },
    { name: "長野", kw: ["長野", "松本"] },
    { name: "石川", kw: ["石川", "金沢", "北陸"] },
    { name: "富山", kw: ["富山"] },
    { name: "福井", kw: ["福井"] },
    { name: "山梨", kw: ["山梨", "甲府"] },
  ]},
  { region: "関西", prefs: [
    { name: "大阪", kw: ["大阪", "梅田", "難波", "なんば", "心斎橋", "天王寺", "堺", "関西"] },
    { name: "京都", kw: ["京都", "河原町", "烏丸"] },
    { name: "兵庫", kw: ["兵庫", "神戸", "三宮", "姫路", "西宮", "尼崎"] },
    { name: "奈良", kw: ["奈良"] },
    { name: "滋賀", kw: ["滋賀", "大津"] },
    { name: "和歌山", kw: ["和歌山"] },
    { name: "三重", kw: ["三重", "四日市", "津"] },
  ]},
  { region: "中国", prefs: [
    { name: "広島", kw: ["広島", "福山"] },
    { name: "岡山", kw: ["岡山", "倉敷"] },
    { name: "山口", kw: ["山口", "下関"] },
    { name: "島根", kw: ["島根", "松江"] },
    { name: "鳥取", kw: ["鳥取"] },
  ]},
  { region: "四国", prefs: [
    { name: "香川", kw: ["香川", "高松", "四国"] },
    { name: "愛媛", kw: ["愛媛", "松山"] },
    { name: "徳島", kw: ["徳島"] },
    { name: "高知", kw: ["高知"] },
  ]},
  { region: "九州・沖縄", prefs: [
    { name: "福岡", kw: ["福岡", "博多", "天神", "北九州", "小倉", "九州"] },
    { name: "熊本", kw: ["熊本"] },
    { name: "鹿児島", kw: ["鹿児島"] },
    { name: "長崎", kw: ["長崎", "佐世保"] },
    { name: "大分", kw: ["大分"] },
    { name: "宮崎", kw: ["宮崎"] },
    { name: "佐賀", kw: ["佐賀"] },
    { name: "沖縄", kw: ["沖縄", "那覇"] },
  ]},
];

function median(arr) {
  if (!arr.length) return 0;
  const s = [...arr].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

function percentileRanks(values) {
  const n = values.length;
  if (n <= 1) return values.map(() => 50);
  const sorted = [...values].sort((a, b) => a - b);
  return values.map(v => {
    let below = 0, equal = 0;
    for (const x of sorted) {
      if (x < v) below++;
      else if (x === v) equal++;
    }
    return ((below + 0.5 * equal) / n) * 100;
  });
}

function jstHour(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 0;
  return (d.getUTCHours() + 9) % 24;
}

function jstMinute(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 0;
  return d.getUTCMinutes();
}

function normalizeTextForSim(s) {
  return (s || "")
    .replace(/https?:\/\/\S+/g, "")
    .replace(/#[^\s#　]+/g, "")
    .replace(/@\w+/g, "")
    .replace(/[\s　\n\r]+/g, "")
    .toLowerCase();
}

function trigrams(s) {
  const set = new Set();
  if (s.length < 3) {
    if (s.length > 0) set.add(s);
    return set;
  }
  for (let i = 0; i <= s.length - 3; i++) set.add(s.slice(i, i + 3));
  return set;
}

function jaccard(a, b) {
  if (!a.size || !b.size) return 0;
  let inter = 0;
  for (const x of a) if (b.has(x)) inter++;
  return inter / (a.size + b.size - inter);
}

export function classifyFunnel(acc, accPosts) {
  const urls = [
    ...(acc.bioUrls || []),
    acc.url || "",
    ...accPosts.flatMap(p => p.expandedUrls || []),
  ].filter(Boolean).map(u => u.toLowerCase());
  const text = [
    acc.description || "",
    ...accPosts.map(p => p.text || ""),
  ].join(" ");
  const joinedUrls = urls.join(" ");

  if (/line\.me|lin\.ee|line\.naver/.test(joinedUrls) || /(?:LINE|らいん|ライン|カカオ|kakao)(?:追加|誘導|交換|ID|はこちら|プロフ|から)/i.test(text)) {
    return "LINE誘導";
  }
  if (/lit\.link|linktr\.ee|profcard|potofu|bento\.me|instabio|bio\.site|knoow|html\.co\.jp|linkfly|taplink/.test(joinedUrls)) {
    return "リンク集";
  }
  if (/a8\.net|moshimo|amzn\.to|amazon\.co\.jp|rakuten|fanbox|fantia|dmm\.co|fanza|myfans|candfans|onlyfans|patreon/.test(joinedUrls) || /アフィリ|PR案件|有料ファンクラブ|myfans|candfans|fantia/i.test(text)) {
    return "ASP・アフィ";
  }
  if (/discord\.gg|discord\.com/.test(joinedUrls) || /(?:ディスコード|ディスコ|Discord|鯖募集|通話鯖)/i.test(text)) {
    return "Discord誘導";
  }
  if (/note\.com|brain-market|tips\.jp|booth\.pm/.test(joinedUrls)) {
    return "note・有料";
  }
  if (/twitcasting|twitch\.tv|yay\.space|reality\.app|spooncast|iriam|17\.live|pococha|showroom/.test(joinedUrls) || /(?:ツイキャス|キャス配信|Spoon|IRIAM|配信アプリ)/i.test(text)) {
    return "配信アプリ";
  }
  if (/instagram\.com|tiktok\.com|threads\.net|youtube\.com|youtu\.be/.test(joinedUrls) || /(?:インスタ|Instagram|TikTok|ティックトック)/i.test(text)) {
    return "外部SNS";
  }
  const hasExternalUrl = urls.some(u => /^https?:\/\//.test(u) && !/t\.co\/|twitter\.com|x\.com/.test(u));
  if (hasExternalUrl) return "外部LP";
  if (/(?:DM|dm|でぃーえむ|開放|解放|気軽にDM|DM待って|DMきて|DMください|DMまで)/i.test(text)) {
    return "DM誘導";
  }
  return "なし";
}

function extractUrlFingerprints(acc, accPosts) {
  const fps = new Set();
  const urls = [
    ...(acc.bioUrls || []),
    ...accPosts.flatMap(p => p.expandedUrls || []),
  ].filter(Boolean);
  for (const raw of urls) {
    try {
      const u = new URL(raw);
      if (/^(t\.co|x\.com|twitter\.com|www\.x\.com|www\.twitter\.com)$/.test(u.hostname)) continue;
      fps.add((u.hostname + u.pathname).replace(/\/+$/, "").toLowerCase());
    } catch {}
  }
  const text = (acc.description || "") + " " + accPosts.map(p => p.text || "").join(" ");
  const lineIds = text.match(/(?:line\.me\/ti\/p\/[A-Za-z0-9_~-]+|lin\.ee\/[A-Za-z0-9]+)/gi);
  if (lineIds) for (const id of lineIds) fps.add(id.toLowerCase());
  return [...fps];
}

function detectRegionForText(text) {
  if (!text) return null;
  for (const r of JAPAN_REGIONS) {
    for (const p of r.prefs) {
      for (const kw of p.kw) {
        if (text.includes(kw)) return { region: r.region, prefecture: p.name };
      }
    }
  }
  return null;
}


export const TACTIC_DEFINITIONS = [
  { key: "myfans誘導", short: "myfans", color: "#f43f5e", desc: "myfans（マイファンズ）への誘導：リンク実遷移先・転送リンクが myfans.jp / mfco.link に到達、またはプロフ・投稿文・リンク先タイトルで myfans / マイファンズ に言及" },
  { key: "TikTok Lite誘導", short: "TikTok Lite", color: "#00f2ea", desc: "リンク実遷移先がTikTok Lite招待/キャンペーンへ到達する投稿・垢（直リンク・リダイレクト・LP経由を検証済）" },
  { key: "ランダムチャット誘導", short: "ランチャ誘導", color: "#f59e0b", desc: "ランダムチャット・斎藤さん・オルカ・ひまチャット等の通話/見せ合い誘導" },
  { key: "ネカマ・裏垢導線", short: "ネカマ・裏垢", color: "#ec4899", desc: "裏垢女子・おな電・ちん凸・鍵垢誘導・ネカマ型テンプレ運用" },
  { key: "出会い系・アダアフィ", short: "出会い・アダアフィ", color: "#ef4444", desc: "MGS動画・FANZA/DMM・myfans/candfans・ハピメ/ワクメ/PCMAX等のアフィ/LP" },
  { key: "メルレ・チャトレ", short: "メルレ・チャトレ", color: "#a855f7", desc: "メルレ・チャトレ・ライブチャット紹介/稼働導線" },
  { key: "海外垢・名義便乗/模倣", short: "海外垢・便乗", color: "#3b82f6", desc: "海外購入垢の日本語化・デスドル名義模倣・【速報】フェイク釣り＋転送リンク" },
  { key: "リプ欄・固定誘導", short: "リプ欄・固定", color: "#14b8a6", desc: "「続きはリプ欄」「プロフから」「固定ポスト」「⏬【PR】」等の2段階導線" },
  { key: "相互RTリング・拡散", short: "相互RTリング", color: "#f97316", desc: "複数垢での相互RT拡散・同一RT網・不自然なRT/表示比" },
  { key: "通常・タグ運用", short: "通常タグ", color: "#64748b", desc: "上記の収益化・便乗手法に該当しない通常のタグ運用" },
];

const JP_ROMAJI_HINT = /(?:tanaka|suzuki|sato|yamada|takahashi|watanabe|ito|nakamura|kobayashi|yoshida|kato|sasaki|yamaguchi|matsumoto|inoue|kimura|hayashi|saito|shimizu|mori|abe|ikeda|hashimoto|yamashita|ishikawa|nakajima|maeda|fujita|ogawa|okada|goto|hasegawa|murakami|kondo|ishii|sakamoto|endo|aoki|fujii|nishimura|fukuda|ota|miura|fujiwara|okamoto|matsuda|nakagawa|nakano|harada|ono|tamura|takeuchi|kaneko|wada|nakayama|ishida|ueda|morita|kojima|shibata|hara|miyazaki|sakai|kudo|yokoyama|miyake|uchida|takagi|ando|taniguchi|ono|maruyama|imai|takeda|fujimoto|kono|ueno|sugiyama|chiba|kubo|matsui|iwasaki|sakurai|kinoshita|noguchi|matsuo|kikuchi|nomura|sano|onishi|sugimoto|arai|kuroda|hirano|kawaguchi|tani|yoshikawa|yama|kawa|mura|hina|yui|rina|momo|nana|kana|mana|saki|miku|riko|ayaka|haruka|sakura|mio|ren|kai|ryo|sho|ken|yu|aoi|sora|ura|aka|erot|tsuuwa|hima|neochi|yami|otona|japan|tokyo|osaka|kawaii|chan|kun|san|sama|desu|dayo|nyan|neko|inu|usagi)/i;

function looksForeignHandle(username) {
  const u = (username || "").trim();
  if (!u || JP_ROMAJI_HINT.test(u)) return false;
  // Classic western/foreign handle patterns like akmalflash, jacobkgsq632, kellypascallola, garay_mathias, joelporto92, kuchdarosa, crazy8044
  return /^[a-zA-Z]{4,18}(?:_[a-zA-Z0-9]{2,14})?[0-9]{0,5}$/.test(u) && !/^[a-z]{1,3}[0-9]{5,}$/i.test(u);
}

export function classifyTactics({ text = "", urls = [], bio = "", name = "", username = "", createdAt = null, retweets = 0, impressions = 0, replies = 0, inRing = false, sourceTag = "" }) {
  const joinedUrls = (urls || []).filter(Boolean).join(" ").toLowerCase();
  const fullText = [text, bio, name].filter(Boolean).join(" ");
  const found = [];

  // 1. TikTok Lite誘導 — strictly link-verified via applyResolvedDestToTactics() only (no text-only heuristics)

  // 2. ランダムチャット誘導
  if (
    /randomchat|himachat|saitousan|orca\.jp|yay\.space/.test(joinedUrls) ||
    /(?:ランダムチャット|ランチャ|ひまチャット|斎藤さん|オルカ|見せ合い.*チャット|チャット.*見せ合い)/i.test(fullText) ||
    sourceTag === "tactic:random_chat_main" || sourceTag === "tactic:random_chat_lnk"
  ) {
    found.push("ランダムチャット誘導");
  }

  // 3. ネカマ・裏垢導線
  if (
    /(?:#裏垢女子|#裏垢|#おな電|#オナ電|#ちん凸|#チン凸|#マン凸|#見せ合い|#エロ通話|裏垢女子|ネカマ|見せ合いする|えっち.*通話|おな電|鍵垢で.*動画|抜ける動画|オカズ.*提供)/i.test(fullText)
  ) {
    found.push("ネカマ・裏垢導線");
  }

  // 4. 出会い系・アダアフィ
  if (
    /mgstage\.com|mgs_affiliate|dmm\.co\.jp|fanza|myfans\.jp|candfans\.jp|fantia\.jp|onlyfans\.com|happymail|550909|pcmax|mintj|ikukuru|194964|a8\.net|accesstrade|afb\.ne\.jp/.test(joinedUrls) ||
    /(?:ハッピーメール|ハピメ|ワクワクメール|ワクメ|PCMAX|Jメール|イククル|FANZA|MGS動画|myfans|candfans|fantia|アダアフィ|抜きTOK|抜き抜きTOK|厳選された抜ける動画|【PR】.*デビュー|情状酌量.*デビュー)/i.test(fullText) ||
    sourceTag === "tactic:deai_asp" || sourceTag === "tactic:adaafi_mgs_fanza" || sourceTag === "tactic:adaafi_myfans"
  ) {
    found.push("出会い系・アダアフィ");
  }

  // 5. メルレ・チャトレ
  if (
    /mocom|vi-vo|famu|angel-live|chatpia|dxlive|dmm\.co\.jp\/live/.test(joinedUrls) ||
    /(?:メルレ|チャトレ|メールレディ|チャットレディ|ライブチャット|ビーボ|モコム|ファム|ノンアダ|アダ稼働)/i.test(fullText) ||
    sourceTag === "tactic:merure_chatre"
  ) {
    found.push("メルレ・チャトレ");
  }

  // 6. 海外垢・名義便乗/模倣
  const accAgeYears = createdAt ? (Date.now() - new Date(createdAt).getTime()) / (365.25 * 86400000) : 0;
  const hasRedirector = /linkmisty\.com|lnk-to\.com|bit\.ly|tinyurl\.com|cutt\.ly|rebrand\.ly/.test(joinedUrls);
  const hasImpersonationOrBait = /(?:デスドル|DEATHDOL|Deathdol|名前の書かれた者は晒される|【速報】.*(?:暴露|流出|結婚|事故|逮捕|映像|コカイン|破局)|抜きTOK|抜き抜きTOK|厳選された抜ける動画)/i.test(fullText);
  const hasJapaneseText = /[ぁ-んァ-ヶ一-龥]/.test(fullText);
  const isForeignPurchased = looksForeignHandle(username) && hasJapaneseText && (
    (accAgeYears >= 5 && (found.length > 0 || inRing)) ||
    hasRedirector ||
    hasImpersonationOrBait ||
    /^[a-z]{4,10}[a-z]{3,6}[0-9]{2,4}$/.test(username || "") && (found.length > 0 || inRing)
  );
  if (hasImpersonationOrBait || (hasRedirector && hasJapaneseText) || isForeignPurchased) {
    found.push("海外垢・名義便乗/模倣");
  }

  // 7. リプ欄・固定誘導
  if (
    /(?:リプ欄|リプに|返信欄|固定ポスト|固定ツイート|固定から|プロフのリンク|プロフから|プロフに貼|プロフURL|プロフ見て|続きはリプ|続きはプロフ|リンクはリプ|鍵垢.*リンク|⏬.*【PR】)/i.test(fullText)
  ) {
    found.push("リプ欄・固定誘導");
  }

  // 8. 相互RTリング・拡散
  const abnormalRtRatio = retweets >= 15 && impressions > 0 && (retweets / impressions) >= 0.008;
  const highRtLowReply = retweets >= 30 && replies <= 5;
  if (inRing || abnormalRtRatio || highRtLowReply) {
    found.push("相互RTリング・拡散");
  }

  if (!found.length) found.push("通常・タグ運用");
  return found;
}


export const NK_GENRES = [
  "ネカマ(アフィ)",
  "乞食",
  "ニューハーフ",
  "男の娘・女装",
  "拡散専用",
  "未分類",
];

export const NK_CHARAS = [
  "地雷系",
  "病み・メンヘラ",
  "清楚",
  "ギャル",
  "OL・JD",
  "人妻・大人系",
  "オタク女子",
  "あざとい系",
  "ごつい系",
  "不明",
];

export const NK_STAGES = [
  "収益化リンクあり",
  "誘導段階",
  "インプ稼ぎ段階",
];

export const NK_FUNNELS = [
  "サブ垢誘導",
  "DM誘導",
  "リンク集",
  "ほしいものリスト",
  "LINE誘導",
  "リンク誘導文句",
  "出会い系・招待",
  "ファンサイト",
  "ASP・アフィリンク",
  "DMMリンク",
];

export function classifyNkFunnels({ text = "", urls = [], bio = "", name = "" }) {
  const joinedUrls = urls.filter(Boolean).join(" ").toLowerCase();
  const full = (name + " " + bio + " " + text).trim();
  const out = [];

  if (/(?:サブ垢|本垢|鍵垢|裏垢はこちら|別垢|メイン垢|避難垢|サブ→|サブ:|サブ作|@[A-Za-z0-9_]{3,15}\s*(?:もフォロー|こっち|サブ|鍵|に移行))/i.test(full)) {
    out.push("サブ垢誘導");
  }
  if (/(?:DM|dm|でぃーえむ|開放|解放|DM待って|DMきて|DMください|DMまで|DMで|メッセージ待って|気軽にDM|DM歓迎)/i.test(full)) {
    out.push("DM誘導");
  }
  if (/(?:lit\.link|linktr\.ee|profcard|potofu|bento\.me|instabio|bio\.site|knoow|html\.co\.jp|linkfly|taplink|lnk-to\.com|linkmisty\.com|1link\.jp|profu\.link|piku\.page|beacons\.ai)/i.test(joinedUrls) ||
      /(?:リンクまとめ|リンク集|lit\.link|linktr\.ee|lnk-to)/i.test(full)) {
    out.push("リンク集");
  }
  if (/(?:amazon\.co\.jp\/hz\/wishlist|amazon\.jp\/hz\/wishlist|amazon\.co\.jp\/gp\/registry\/wishlist|giftee\.com|giftee\.co)/i.test(joinedUrls) ||
      /(?:ほしい物リスト|ほしいものリスト|欲しい物リスト|欲しいものリスト|ウィッシュリスト|ギフティ|giftee)/i.test(full)) {
    out.push("ほしいものリスト");
  }
  if (/(?:line\.me|lin\.ee|line\.naver)/i.test(joinedUrls) ||
      /(?:LINE|らいん|ライン|カカオ|kakao)(?:追加|誘導|交換|ID|はこちら|プロフ|から|待って|で)/i.test(full)) {
    out.push("LINE誘導");
  }
  if (/(?:続きは|リプ欄|固定(?:ポスト|ツイ|から)|プロフ(?:のリンク|から|見て|欄)|⏬|👇|⬇️|【PR】|ここから|URLから|ハイライトから)/i.test(full)) {
    out.push("リンク誘導文句");
  }
  if (/(?:happymail|pcmax|wakumail|jmail|mintj|194964|tinder|pairs|with\.is|lite\.tiktok\.com|ran-chat|randomchat|saitou)/i.test(joinedUrls) ||
      /(?:ハピメ|ハッピーメール|ワクメ|ワクワクメール|PCMAX|イククル|出会い系|ランダムチャット|ランチャ|斎藤さん|オルカ|ひまチャット|招待コード|招待リンク|TikTok\s*Lite)/i.test(full)) {
    out.push("出会い系・招待");
  }
  if (/(?:myfans|candfans|fantia|fanbox|onlyfans|patreon|fansly)/i.test(joinedUrls) ||
      /(?:myfans|candfans|fantia|fanbox|onlyfans|ファンクラブ|限定動画|有料会員|サブスク)/i.test(full)) {
    out.push("ファンサイト");
  }
  if (/(?:a8\.net|moshimo|valuecommerce|accesstrade|felmat|rentracks|mgstage\.com|amzn\.to|rakuten\.co\.jp|al\.dmm|aff=|asp)/i.test(joinedUrls) ||
      /(?:アフィリ|MGS動画|PR案件)/i.test(full)) {
    out.push("ASP・アフィリンク");
  }
  if (/(?:dmm\.co\.jp|dmm\.com|fanza|al\.dmm)/i.test(joinedUrls) || /(?:FANZA|DMM動画|DMMブックス)/i.test(full)) {
    out.push("DMMリンク");
  }
  return out;
}

export function classifyNkGenre({ text = "", urls = [], bio = "", name = "", tactics = [], funnels = [], inRing = false, postCount = 0, repostsMade = 0 }) {
  const joinedUrls = urls.filter(Boolean).join(" ").toLowerCase();
  const full = (name + " " + bio + " " + text).trim();

  if (/(?:ニューハーフ|(?<![a-zA-Z])NH(?![a-zA-Z])|MTF|MtF|性転換|トランス女性|トランスジェンダー|ホルモン注射|オペ済|女装NH)/i.test(full)) {
    return "ニューハーフ";
  }
  if (/(?:男の娘|女装男子|女装子|女装っ子|女装垢|クロスドレス|メスイキ男子|スカート男子|女装さんと繋がりたい|#女装)/i.test(full)) {
    return "男の娘・女装";
  }
  if (funnels.includes("ほしいものリスト") ||
      /(?:PayPay乞食|PayPay送って|貢いで|お小遣いください|支援してください|支援希望|奢って|貢ぎ|乞食|アマギフください)/i.test(full)) {
    return "乞食";
  }
  if (/(?:拡散専用|拡散垢|RT専用|リポスト専用|RT垢|相互RT垢|拡散希望専用|PR拡散)/i.test(name + " " + bio) ||
      (postCount === 0 && repostsMade > 0) ||
      (inRing && tactics.includes("相互RTリング・拡散") && postCount <= 1 && repostsMade >= 1)) {
    return "拡散専用";
  }
  const hasMonetizeTactic = tactics.some(t => t !== "通常・タグ運用");
  const hasMonetizeFunnel = funnels.length > 0;
  const hasNekamaCue = /(?:裏垢女子|裏垢男子|裏垢さんと繋がりたい|おな電|見せ合い|ちん凸|通話募集|寝落ち通話|えろ|エロ|えっち|オナ|セフレ|抜ける|アダルト|ネカマ|メルレ|チャトレ|ランダムチャット)/i.test(full) ||
    /(?:lnk-to\.com|linkmisty\.com|mgstage\.com|dmm\.co|myfans|candfans|happymail|pcmax|lite\.tiktok\.com)/i.test(joinedUrls);
  if (hasMonetizeTactic || hasMonetizeFunnel || hasNekamaCue) {
    return "ネカマ(アフィ)";
  }
  return "未分類";
}

export function classifyNkChara({ text = "", bio = "", name = "" }) {
  const full = (name + " " + bio + " " + text).trim();
  if (/(?:地雷系|地雷女子|量産型|ぴえん|病みかわ|ツインテ|黒髪ぱっつん|マイメロ|クロミ|サンリオ|コンカフェ|歌舞伎|トー横)/i.test(full)) return "地雷系";
  if (/(?:メンヘラ|病み垢|病んでる|鬱|リスカ|OD|不眠|眠れない|構って|寂しい|寂しがり|かまって|依存|重め|情緒不安定|泣きたい)/i.test(full)) return "病み・メンヘラ";
  if (/(?:ギャル|黒ギャル|白ギャル|金髪|派手髪|ハイトーン|ネイル|パリピ|ビッチ|ヤリマン|渋谷系|キャバ|ガルバ|ラウンジ)/i.test(full)) return "ギャル";
  if (/(?:人妻|既婚|熟女|アラサー|アラフォー|30代|40代|お姉さん|大人女子|大人の|色気|ママ|不倫|レス|旦那|夫に内緒)/i.test(full)) return "人妻・大人系";
  if (/(?:(?<![a-zA-Z])OL(?![a-zA-Z])|会社員|事務|看護師|ナース|保育士|歯科衛生士|(?<![a-zA-Z])JD(?![a-zA-Z])|女子大生|大学生|専門学生|新卒|仕事終わり|残業|退勤|スーツ)/i.test(full)) return "OL・JD";
  if (/(?:オタク|腐女子|アニメ|漫画|ゲーム女子|ゲーマー|コスプレ|ボカロ|VTuber|推し活|原神|Apex|VALORANT|スプラ|DBD|配信者)/i.test(full)) return "オタク女子";
  if (/(?:清楚|黒髪|おしとやか|真面目|純粋|控えめ|天然|癒し|おっとり|カフェ巡り|読書|ピアノ|上品|綺麗系)/i.test(full)) return "清楚";
  if (/(?:あざと|甘えたい|甘えん坊|褒めて|撫でて|よしよし|可愛いって言って|えち|えっち|エッチ|ムラムラ|欲求不満|ドM|M女|変態|おねだり)/i.test(full)) return "あざとい系";
  if (/(?:筋トレ|マッチョ|ジム|スポーツ男子|体育会|筋肉|ガタイ|男らしい|裏垢男子|タチ|兄貴|ごつい|体格|俺の|僕の)/i.test(full)) return "ごつい系";
  return "不明";
}

export function classifyNkStage({ funnels = [], funnel = "なし", tactics = [], urls = [] }) {
  const monetizeFunnels = new Set(["ASP・アフィリンク", "DMMリンク", "出会い系・招待", "ファンサイト", "ほしいものリスト", "リンク集"]);
  if (funnels.some(f => monetizeFunnels.has(f))) return "収益化リンクあり";
  const hasExt = urls.some(u => /^https?:\/\//i.test(u || "") && !/^(?:https?:\/\/)?(?:www\.)?(?:t\.co|x\.com|twitter\.com)\b/i.test(u || ""));
  if (hasExt && (funnel === "ASP・アフィ" || funnel === "外部LP" || funnel === "リンク集" || funnel === "note・有料")) {
    return "収益化リンクあり";
  }
  if (funnels.length > 0 || funnel !== "なし" || tactics.some(t => t !== "通常・タグ運用" && t !== "相互RTリング・拡散")) {
    return "誘導段階";
  }
  return "インプ稼ぎ段階";
}

function jstDateStr(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  const j = new Date(d.getTime() + 9 * 3600000);
  const pad = n => String(n).padStart(2, "0");
  return j.getUTCFullYear() + "-" + pad(j.getUTCMonth() + 1) + "-" + pad(j.getUTCDate());
}

function buildPostInsights(p, acc) {
  const bullets = [];
  const flw = p.authorFollowers || 0;
  const ratio = p.impPerFollower || 0;
  if (p.isLowFollowerBuzz) {
    bullets.push("フォロワー" + flw.toLocaleString("ja-JP") + "人に対し" + ratio + "倍の表示（少フォロワー拡散）");
  } else if (ratio >= 5) {
    bullets.push("フォロワー比" + ratio + "倍で通常より高いリーチを獲得");
  }
  if (p.velocityMode === "follow" && p.velocityDeltaImp > 0) {
    bullets.push("直近追従で+" + p.velocityDeltaImp.toLocaleString("ja-JP") + " imp（" + p.impressionsPerHour + "/時）の増加を観測");
  } else if (p.impressionsPerHour >= 30) {
    bullets.push("投稿後平均 " + p.impressionsPerHour.toLocaleString("ja-JP") + " imp/時の高初速で推移");
  }
  if (p.mediaType === "video" || p.mediaType === "animated_gif") {
    bullets.push("動画付き投稿でタイムライン滞在・拡散が伸びやすい形式");
  } else if (p.mediaType === "photo") {
    bullets.push("画像付きで視認性・クリック率を底上げ");
  }
  if ((p.repostedBy || []).length > 0 || (p.retweets || 0) >= 3) {
    const who = (p.repostedBy || []).slice(0, 2).map(u => "@" + u).join(", ");
    bullets.push("リポスト拡散あり（" + (p.retweets || 0) + "RT" + (who ? "・" + who : "") + "）");
  }
  if ((p.funnels || []).includes("リンク誘導文句") || (p.tactics || []).includes("リプ欄・固定誘導")) {
    bullets.push("リプ欄・プロフ誘導型の2段階導線でクリックを誘発");
  } else if ((p.expandedUrls || []).some(u => !/t\.co|x\.com|twitter\.com/i.test(u))) {
    bullets.push("外部URL直貼りで遷移導線を直接配置");
  }
  if ((p.hashtags || []).length >= 3) {
    bullets.push((p.hashtags || []).length + "個の複合タグで検索・おすすめ流入を確保");
  }
  if (p.engagementRate >= 3.0 && (p.likes || 0) >= 5) {
    bullets.push("反応率" + p.engagementRate + "%・ブクマ" + (p.bookmarks || 0) + "件でアルゴリズム評価が上昇");
  }
  if (bullets.length < 2) {
    if (p.hourJst >= 23 || p.hourJst <= 4) bullets.push("深夜帯（" + p.hourJst + "時JST）の競合薄タイムに投稿");
    else if (p.hourJst >= 19 && p.hourJst <= 22) bullets.push("ゴールデン帯（" + p.hourJst + "時JST）のアクティブ層にリーチ");
    else bullets.push("タグ検索・おすすめ経由の自然流入が中心");
  }
  return bullets.slice(0, 3);
}


const LINK_CACHE_PATH = "/workspace/x-growth-radar-data/link-cache.json";
const URL_IN_TEXT_EXTRACT_RE = /https?:\/\/[^\s\u3000"'<>()）\]】」』]+/g;
const MONETIZATION_DESTS = new Set([
  "TikTok Lite", "ランダムチャット", "MGS動画アフィ", "FANZA・DMMアフィ",
  "出会い系ASP", "ファンサイト", "LINE誘導", "メルレ・チャトレ", "ほしいものリスト",
]);

function normalizeUrlForCache(raw) {
  if (!raw || typeof raw !== "string") return "";
  const cleaned = raw.trim().replace(/[.,;:!?。、）】」』'"<>]+$/, "");
  if (!/^https?:\/\//i.test(cleaned)) return "";
  try {
    const u = new URL(cleaned);
    u.hash = "";
    return u.toString();
  } catch {
    return "";
  }
}

function loadLinkCache() {
  try {
    if (fs.existsSync(LINK_CACHE_PATH)) {
      return JSON.parse(fs.readFileSync(LINK_CACHE_PATH, "utf8"));
    }
  } catch {}
  return {};
}

function extractRawUrlsFromStrings(urls = [], texts = []) {
  const out = new Set();
  const add = (raw) => {
    const norm = normalizeUrlForCache(raw);
    if (norm) out.add(norm);
  };
  for (const u of urls || []) add(typeof u === "string" ? u : u?.expanded_url || u?.url);
  for (const t of texts || []) {
    if (!t || typeof t !== "string") continue;
    for (const m of t.match(URL_IN_TEXT_EXTRACT_RE) || []) add(m);
  }
  return [...out];
}

function resolveUrlsWithCache(rawUrls, linkCache) {
  const resolvedLinks = [];
  const seenFinal = new Set();
  const destSet = new Set();
  const domainSet = new Set();
  const affKeySet = new Set();
  const expandedUrlStrings = [];
  let isTikTokLite = false;
  let tiktokLiteUrl = "";
  let tiktokLiteVia = "";

  for (const u of rawUrls || []) {
    const entry = linkCache[u];
    if (!entry) {
      try {
        const h = new URL(u).hostname.replace(/^www\./, "").toLowerCase();
        if (h && !/^(t\.co|x\.com|twitter\.com|pic\.twitter\.com|pic\.x\.com)$/.test(h)) {
          domainSet.add(h);
          expandedUrlStrings.push(u);
        }
      } catch {}
      continue;
    }
    const dts = (entry.destTypes || []).filter(d => d !== "X内部");
    if (dts.length === 0 && (entry.destTypes || []).includes("X内部")) continue;
    if (entry.isTikTokLite) {
      isTikTokLite = true;
      if (!tiktokLiteUrl && entry.tiktokLiteUrl) tiktokLiteUrl = entry.tiktokLiteUrl;
      if (!tiktokLiteVia && entry.tiktokLiteVia) tiktokLiteVia = entry.tiktokLiteVia;
    }
    for (const d of dts) destSet.add(d);
    if (entry.finalDomain && !/^(t\.co|x\.com|twitter\.com)$/.test(entry.finalDomain)) domainSet.add(entry.finalDomain);
    for (const od of entry.outboundDomains || []) {
      if (od && !/^(t\.co|x\.com|twitter\.com)$/.test(od)) domainSet.add(od);
    }
    for (const k of entry.affKeys || []) affKeySet.add(k);
    for (const cu of entry.chain || []) expandedUrlStrings.push(cu);
    if (entry.finalUrl) expandedUrlStrings.push(entry.finalUrl);
    for (const os of entry.outboundSample || []) if (os.url) expandedUrlStrings.push(os.url);

    const key = entry.finalUrl || u;
    if (!seenFinal.has(key)) {
      seenFinal.add(key);
      let srcDom = "";
      try { srcDom = new URL(u).hostname.replace(/^www\./, "").toLowerCase(); } catch {}
      resolvedLinks.push({
        sourceUrl: u,
        sourceDomain: srcDom,
        finalUrl: entry.finalUrl || u,
        finalDomain: entry.finalDomain || srcDom,
        title: (entry.title || "").slice(0, 120),
        destTypes: dts,
        isTikTokLite: Boolean(entry.isTikTokLite),
        tiktokLiteUrl: entry.tiktokLiteUrl || undefined,
        tiktokLiteVia: entry.tiktokLiteVia || undefined,
        chainDomains: [...new Set((entry.chain || []).map(cu => { try { return new URL(cu).hostname.replace(/^www\./, '').toLowerCase(); } catch { return ''; } }).filter(Boolean))].slice(0, 5),
        outboundDomains: (entry.outboundDomains || []).slice(0, 5),
      });
    }
  }

  // Prioritize monetization destinations ahead of generic リンク集 / SNS・動画 / その他LP
  const allDests = [...destSet];
  const primaryDests = allDests.filter(d => MONETIZATION_DESTS.has(d));
  const secondaryDests = allDests.filter(d => !MONETIZATION_DESTS.has(d));
  const realDestinations = primaryDests.length ? primaryDests : secondaryDests;

  return {
    resolvedLinks: resolvedLinks.slice(0, 8),
    realDestinations,
    realDomains: [...domainSet].slice(0, 10),
    affKeys: [...affKeySet],
    expandedUrlStrings,
    isTikTokLite,
    tiktokLiteUrl,
    tiktokLiteVia,
  };
}

// myfans誘導 — リンク実遷移先/転送リンク (myfans.jp, mfco.link) または プロフ・投稿文・リンク先の myfans / マイファンズ 言及
const MYFANS_DOMAIN_RE = /(?:myfans\.jp|mfco\.link)/i;
const MYFANS_TEXT_RE = /(?:my\s?fans|マイファン)/i;
function myfansLinkBlob(res) {
  if (!res) return "";
  const parts = [...(res.expandedUrlStrings || []), ...(res.realDomains || [])];
  for (const l of res.resolvedLinks || []) {
    parts.push(l.sourceUrl, l.finalUrl, l.sourceDomain, l.finalDomain, l.title, ...(l.chainDomains || []), ...(l.outboundDomains || []));
  }
  return parts.filter(Boolean).join(" ");
}
export function isMyfansRelated({ texts = [], urls = [], res = null, sourceTags = [] } = {}) {
  const urlBlob = [...(urls || []).filter(Boolean), myfansLinkBlob(res)].join(" ");
  if (MYFANS_DOMAIN_RE.test(urlBlob)) return true;
  if (MYFANS_TEXT_RE.test(urlBlob)) return true;
  if ((texts || []).some(t => t && MYFANS_TEXT_RE.test(String(t)))) return true;
  if ((sourceTags || []).some(t => /^tactic:(?:myfans_|adaafi_myfans)/.test(String(t || "")))) return true;
  return false;
}
function addMyfansTactic(tactics, hit) {
  if (!hit) return tactics;
  const set = new Set((tactics || []).filter(t => t !== "通常・タグ運用"));
  set.add("myfans誘導");
  return TACTIC_DEFINITIONS.map(d => d.key).filter(k => set.has(k));
}

function applyResolvedDestToTactics(tactics, realDestinations, isTikTokLite) {
  const set = new Set((tactics || []).filter(t => t !== "通常・タグ運用"));
  const ds = new Set(realDestinations || []);
  if (isTikTokLite || ds.has("TikTok Lite")) set.add("TikTok Lite誘導");
  if (ds.has("ランダムチャット")) set.add("ランダムチャット誘導");
  if (ds.has("MGS動画アフィ") || ds.has("FANZA・DMMアフィ") || ds.has("出会い系ASP")) set.add("出会い系・アダアフィ");
  if (ds.has("メルレ・チャトレ")) set.add("メルレ・チャトレ");
  if (!set.size) return ["通常・タグ運用"];
  return TACTIC_DEFINITIONS.map(d => d.key).filter(k => set.has(k));
}

function applyResolvedDestToFunnels(funnels, realDestinations, isTikTokLite) {
  const set = new Set(funnels || []);
  const ds = new Set(realDestinations || []);
  if (isTikTokLite || ds.has("TikTok Lite")) set.add("出会い系・招待");
  if (ds.has("ランダムチャット")) set.add("出会い系・招待");
  if (ds.has("MGS動画アフィ")) set.add("ASP・アフィリンク");
  if (ds.has("FANZA・DMMアフィ")) { set.add("DMMリンク"); set.add("ASP・アフィリンク"); }
  if (ds.has("出会い系ASP")) { set.add("出会い系・招待"); set.add("ASP・アフィリンク"); }
  if (ds.has("ファンサイト")) set.add("ファンサイト");
  if (ds.has("LINE誘導")) set.add("LINE誘導");
  if (ds.has("メルレ・チャトレ")) set.add("ASP・アフィリンク");
  if (ds.has("ほしいものリスト")) set.add("ほしいものリスト");
  if (ds.has("リンク集")) set.add("リンク集");
  return NK_FUNNELS.filter(f => set.has(f));
}

function normalizeBioForCluster(s) {
  if (!s) return "";
  return s
    .replace(/https?:\/\/\S+/g, "")
    .replace(/@[A-Za-z0-9_]+/g, "")
    .replace(/[\s\u3000・｜|／\/\-_―ー〜~!?！？。、.,「」『』（）()\[\]【】★☆♪♡♥❤️💕✨🔥👇⬇️⏬→⇒]+/g, "")
    .toLowerCase()
    .trim();
}

function normalizeCopyForCluster(s) {
  if (!s) return "";
  return s
    .replace(/https?:\/\/\S+/g, "")
    .replace(/#[\p{L}\p{N}_ー]+/gu, "")
    .replace(/@[A-Za-z0-9_]+/g, "")
    .replace(/[\s\u3000]+/g, "")
    .toLowerCase()
    .trim();
}

function buildOperatorClusters(enrichedAccounts, posts, diffusionGroups, reposts) {
  const accByKey = new Map(enrichedAccounts.map(a => [a.username.toLowerCase(), a]));
  const keys = [...accByKey.keys()];
  const parent = new Map(keys.map(k => [k, k]));
  function find(x) {
    let r = x;
    while (parent.get(r) !== r) r = parent.get(r);
    while (parent.get(x) !== r) { const nx = parent.get(x); parent.set(x, r); x = nx; }
    return r;
  }
  function union(a, b) {
    const ra = find(a), rb = find(b);
    if (ra !== rb) parent.set(ra, rb);
  }

  // Edge evidence per pair/account
  const edges = []; // { u, v, weight, type, label, domain? }
  const addGroupEdges = (accList, weight, type, label, domain = "") => {
    const uniq = [...new Set(accList.filter(k => accByKey.has(k)))];
    if (uniq.length < 2) return;
    for (let i = 1; i < uniq.length; i++) {
      union(uniq[0], uniq[i]);
      edges.push({ u: uniq[0], v: uniq[i], weight, type, label, domain });
    }
  };

  // 1. Exact affKeys (aff_id, tiktok_lite_user/code, hub, custom redir_domain/final_host)
  const affKeyMap = new Map();
  for (const a of enrichedAccounts) {
    const ak = a.username.toLowerCase();
    for (const k of a.affKeys || []) {
      if (!affKeyMap.has(k)) affKeyMap.set(k, new Set());
      affKeyMap.get(k).add(ak);
    }
  }
  for (const [k, set] of affKeyMap.entries()) {
    if (set.size < 2) continue;
    const members = [...set];
    if (/^(?:tiktok_lite_user|tiktok_lite_ucode|tiktok_lite_code|mgs_aff|dmm_aff|asp_id):/.test(k)) {
      addGroupEdges(members, 100, "aff_id", "共通アフィID/招待コード: " + k);
    } else if (k.startsWith("hub:")) {
      const hubVal = k.slice(4);
      addGroupEdges(members, 95, "hub", "同一リンク集/誘導ページ共有: " + hubVal, hubVal.split("/")[0]);
    } else if (k.startsWith("redir_domain:") || k.startsWith("final_host:")) {
      const dom = k.split(":")[1];
      if (set.size <= 80) {
        const lbl = k.startsWith("redir_domain:") ? "共通転送ドメイン: " + dom : "共通独自LPドメイン: " + dom;
        addGroupEdges(members, 80, "domain", lbl, dom);
      }
    }
  }

  // 2. Identical normalized bio (>= 14 chars)
  const bioMap = new Map();
  for (const a of enrichedAccounts) {
    const nb = normalizeBioForCluster(a.description || "");
    if (nb.length >= 14) {
      if (!bioMap.has(nb)) bioMap.set(nb, { sample: (a.description || "").replace(/\s+/g, " ").trim().slice(0, 36), accs: new Set() });
      bioMap.get(nb).accs.add(a.username.toLowerCase());
    }
  }
  for (const { sample, accs } of bioMap.values()) {
    if (accs.size >= 2 && accs.size <= 60) {
      addGroupEdges([...accs], 75, "bio", "同一bio一致「" + sample + "」");
    }
  }

  // 3. Identical normalized promo copy (>= 25 chars)
  const copyMap = new Map();
  for (const p of posts) {
    const nc = normalizeCopyForCluster(p.text || "");
    if (nc.length >= 25) {
      if (!copyMap.has(nc)) copyMap.set(nc, { sample: (p.text || "").replace(/https?:\/\/\S+/g, "").replace(/\s+/g, " ").trim().slice(0, 32), accs: new Set() });
      copyMap.get(nc).accs.add((p.authorUsername || "").toLowerCase());
    }
  }
  for (const { sample, accs } of copyMap.values()) {
    if (accs.size >= 2 && accs.size <= 40) {
      addGroupEdges([...accs], 65, "copy", "同一本文テンプレ一致「" + sample + "」");
    }
  }

  // 4. Tight RT ring (same post reposted by >= 3 accounts or mutual repost pairs)
  const rpByPost = new Map();
  for (const r of reposts || []) {
    if (!r.xPostId) continue;
    if (!rpByPost.has(r.xPostId)) rpByPost.set(r.xPostId, new Set());
    if (r.authorUsername) rpByPost.get(r.xPostId).add(r.authorUsername.toLowerCase());
    if (r.reposterUsername) rpByPost.get(r.xPostId).add(r.reposterUsername.toLowerCase());
  }
  for (const [pid, set] of rpByPost.entries()) {
    const valid = [...set].filter(k => accByKey.has(k));
    if (valid.length >= 3 && valid.length <= 20) {
      addGroupEdges(valid, 65, "rt_ring", "相互RTリング拡散（" + valid.length + "垢連動）");
    }
  }

  // Group accounts by connected component root
  const compMap = new Map();
  for (const k of keys) {
    const r = find(k);
    if (!compMap.has(r)) compMap.set(r, []);
    compMap.get(r).push(k);
  }

  const postsByAcc = new Map();
  for (const p of posts) {
    const ak = (p.authorUsername || "").toLowerCase();
    if (!postsByAcc.has(ak)) postsByAcc.set(ak, []);
    postsByAcc.get(ak).push(p);
  }

  // Map edges to components
  const compEdges = new Map();
  for (const e of edges) {
    const r = find(e.u);
    if (!compEdges.has(r)) compEdges.set(r, []);
    compEdges.get(r).push(e);
  }

  const rawClusters = [];
  for (const [root, memberKeys] of compMap.entries()) {
    if (memberKeys.length < 2) continue;
    const cEdges = compEdges.get(root) || [];
    const maxWeight = cEdges.length ? Math.max(...cEdges.map(e => e.weight)) : 65;
    const confidence = maxWeight >= 80 ? "高" : "中";

    // Deduplicate signals prioritized by weight
    const sigMap = new Map();
    const sharedDomSet = new Set();
    for (const e of cEdges) {
      const prev = sigMap.get(e.label);
      if (!prev || e.weight > prev.weight) sigMap.set(e.label, { label: e.label, weight: e.weight, type: e.type });
      if (e.domain) sharedDomSet.add(e.domain);
    }
    const signals = [...sigMap.values()].sort((a, b) => b.weight - a.weight).slice(0, 6).map(s => s.label);
    const sharedDomains = [...sharedDomSet].slice(0, 6);

    const cAccs = memberKeys.map(k => accByKey.get(k)).filter(Boolean);
    const cPosts = memberKeys.flatMap(k => postsByAcc.get(k) || []);
    const totalImpressions = cPosts.reduce((s, p) => s + (p.impressions || 0), 0);
    const medianImpressions = Math.round(median(cPosts.map(p => p.impressions || 0)));
    const maxImpressions = cPosts.length ? Math.max(...cPosts.map(p => p.impressions || 0)) : 0;

    // Top real destinations in this cluster
    const destCounts = new Map();
    const tacticCounts = new Map();
    for (const a of cAccs) {
      for (const d of a.realDestinations || []) destCounts.set(d, (destCounts.get(d) || 0) + 1);
      for (const t of a.tactics || []) if (t !== "通常・タグ運用") tacticCounts.set(t, (tacticCounts.get(t) || 0) + 1);
    }
    const realDestinations = [...destCounts.entries()]
      .sort((a, b) => (MONETIZATION_DESTS.has(b[0]) ? 1 : 0) - (MONETIZATION_DESTS.has(a[0]) ? 1 : 0) || b[1] - a[1])
      .map(([d]) => d)
      .slice(0, 4);

    const topDestLabel = realDestinations[0] || [...tacticCounts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || "共通運用網";
    let mainSigShort = "";
    if (sharedDomains.length) mainSigShort = sharedDomains[0] + " 網";
    else if (signals.some(s => s.startsWith("共通アフィID"))) mainSigShort = "同一アフィID";
    else if (signals.some(s => s.startsWith("同一bio"))) mainSigShort = "同一bio群";
    else if (signals.some(s => s.startsWith("相互RT"))) mainSigShort = "相互RTリング";
    else mainSigShort = "同一テンプレ群";

    rawClusters.push({
      confidence,
      maxWeight,
      signals,
      realDestinations,
      sharedDomains,
      topDestLabel,
      mainSigShort,
      accountCount: cAccs.length,
      postCount: cPosts.length,
      totalImpressions,
      medianImpressions,
      maxImpressions,
      accounts: [...cAccs]
        .sort((a, b) => (b.totalImpressions || 0) - (a.totalImpressions || 0))
        .map(a => ({
          username: a.username,
          name: a.name || a.username,
          followersCount: a.followersCount || 0,
          createdYear: a.createdAt ? new Date(a.createdAt).getFullYear() : null,
          totalImpressions: a.totalImpressions || 0,
          postCount: a.postCount || 0,
          status: a.status || "生存",
        })),
      topPosts: [...cPosts]
        .sort((a, b) => (b.impressions || 0) - (a.impressions || 0))
        .slice(0, 3)
        .map(p => ({
          xPostId: p.xPostId,
          authorUsername: p.authorUsername,
          text: (p.text || "").slice(0, 120),
          impressions: p.impressions || 0,
          likes: p.likes || 0,
          retweets: p.retweets || 0,
          realDestinations: p.realDestinations || [],
        })),
    });
  }

  rawClusters.sort((a, b) => b.totalImpressions - a.totalImpressions || b.accountCount - a.accountCount);

  const operatorClusters = rawClusters.map((c, idx) => {
    const num = String(idx + 1).padStart(2, "0");
    const id = "OP-" + num;
    const name = "業者#" + num + "｜" + c.topDestLabel + "（" + c.mainSigShort + "）";
    return {
      id,
      name,
      confidence: c.confidence,
      signals: c.signals,
      realDestinations: c.realDestinations,
      sharedDomains: c.sharedDomains,
      accountCount: c.accountCount,
      postCount: c.postCount,
      totalImpressions: c.totalImpressions,
      medianImpressions: c.medianImpressions,
      maxImpressions: c.maxImpressions,
      accounts: c.accounts,
      topPosts: c.topPosts,
    };
  });

  // Build lookup map username -> { operatorId, operatorName }
  const accOperatorMap = new Map();
  for (const oc of operatorClusters) {
    for (const a of oc.accounts) {
      accOperatorMap.set(a.username.toLowerCase(), { operatorId: oc.id, operatorName: oc.name });
    }
  }
  return { operatorClusters, accOperatorMap };
}

export function computeAnalytics(rawData) {
  const linkCache = loadLinkCache();
  const nowIso = rawData.syncedAt || new Date().toISOString();
  const nowMs = new Date(nowIso).getTime();

  const accounts = (rawData.accounts || []).map(a => ({ ...a }));
  const accMap = new Map(accounts.map(a => [a.username.toLowerCase(), a]));

  const reposts = (rawData.reposts || []).map(r => ({ ...r }));
  const repostsByPost = new Map();
  for (const r of reposts) {
    if (!repostsByPost.has(r.xPostId)) repostsByPost.set(r.xPostId, []);
    repostsByPost.get(r.xPostId).push(r);
  }
  const repostsByReposter = new Map();
  for (const r of reposts) {
    const rk = (r.reposterUsername || "").toLowerCase();
    if (!rk) continue;
    repostsByReposter.set(rk, (repostsByReposter.get(rk) || 0) + 1);
  }

  // Pre-detect RT ring posts & accounts from reposts overlap
  const ringPostIds = new Set();
  const ringAccountKeys = new Set();
  for (const [pid, rlist] of repostsByPost.entries()) {
    if (rlist.length >= 3) {
      ringPostIds.add(pid);
      for (const r of rlist) {
        if (r.authorUsername) ringAccountKeys.add(r.authorUsername.toLowerCase());
        if (r.reposterUsername) ringAccountKeys.add(r.reposterUsername.toLowerCase());
      }
    }
  }
  const reposterPostCounts = new Map();
  for (const r of reposts) {
    const rk = (r.reposterUsername || "").toLowerCase();
    reposterPostCounts.set(rk, (reposterPostCounts.get(rk) || 0) + 1);
  }
  for (const [rk, cnt] of reposterPostCounts.entries()) {
    if (cnt >= 2) ringAccountKeys.add(rk);
  }

  // 1. Enrich posts with velocity & ratios
  const posts = (rawData.posts || []).map(p => {
    const acc = accMap.get((p.authorUsername || "").toLowerCase());
    const followers = Math.max(acc?.followersCount ?? 0, 1);
    const imp = p.impressions ?? 0;
    const likes = p.likes ?? 0;
    const rts = p.retweets ?? 0;
    const replies = p.replies ?? 0;
    const bookmarks = p.bookmarks ?? 0;
    const quotes = p.quotes ?? 0;

    const snaps = Array.isArray(p.snapshots) ? [...p.snapshots].sort((a, b) => new Date(a.ts) - new Date(b.ts)) : [];
    let impressionsPerHour = 0;
    let velocityMode = "avg";
    let velocityDeltaHours = 0;
    let velocityDeltaImp = 0;

    if (snaps.length >= 2) {
      const prev = snaps[snaps.length - 2];
      const curr = snaps[snaps.length - 1];
      const dtH = (new Date(curr.ts).getTime() - new Date(prev.ts).getTime()) / 3600000;
      if (dtH >= 0.05) {
        velocityDeltaHours = Math.round(dtH * 10) / 10;
        velocityDeltaImp = Math.max(0, (curr.impressions ?? imp) - (prev.impressions ?? 0));
        impressionsPerHour = Math.round((velocityDeltaImp / dtH) * 10) / 10;
        velocityMode = "follow";
      }
    }
    if (velocityMode !== "follow") {
      const createdMs = new Date(p.createdAt || nowIso).getTime();
      const ageH = Math.max((nowMs - createdMs) / 3600000, 0.25);
      impressionsPerHour = Math.round((imp / ageH) * 10) / 10;
    }

    const createdMs2 = new Date(p.createdAt || nowIso).getTime();
    const ageH2 = Math.max((nowMs - createdMs2) / 3600000, 0.25);
    let likesPerHr = Math.round((likes / ageH2) * 10) / 10;
    if (velocityMode === "follow" && snaps.length >= 2) {
      const prev2 = snaps[snaps.length - 2];
      const curr2 = snaps[snaps.length - 1];
      const dtH2 = (new Date(curr2.ts).getTime() - new Date(prev2.ts).getTime()) / 3600000;
      if (dtH2 >= 0.05) {
        const dLikes = Math.max(0, (curr2.likes ?? likes) - (prev2.likes ?? 0));
        likesPerHr = Math.round((dLikes / dtH2) * 10) / 10;
      }
    }
    const recentImpPerHr = velocityMode === "follow" ? impressionsPerHour : null;
    const impPerFollower = Math.round((imp / followers) * 100) / 100;
    const likeRatio = Math.round((likes / followers) * 1000) / 1000;
    const isLowFollowerBuzz = (acc?.followersCount ?? 0) < 1000 && (imp >= 3000 || impPerFollower >= 10);
    const engTotal = likes + rts + replies + bookmarks + quotes;
    const engagementRate = imp > 0 ? Math.round((engTotal / imp) * 1000) / 10 : 0;
    const hourJst = jstHour(p.createdAt || nowIso);
    const dateJst = jstDateStr(p.createdAt || nowIso);
    const repostedBy = [...new Set((repostsByPost.get(p.xPostId) || []).map(r => r.reposterUsername).filter(Boolean))];
    const rawPostUrls = extractRawUrlsFromStrings(
      [...(p.expandedUrls || []), ...(p.urls || [])],
      [p.text || ""]
    );
    const rawAuthorUrls = extractRawUrlsFromStrings(
      [...(acc?.bioUrls || []), acc?.url || ""],
      [acc?.description || ""]
    );
    const postOwnRes = resolveUrlsWithCache(rawPostUrls, linkCache);
    const authorBioRes = resolveUrlsWithCache(rawAuthorUrls, linkCache);
    const BIO_FUNNEL_CUE_RE = /(?:プロフ|固定|リプ欄|リプに|リンク|URL|ここから|こちら|配布|動画|続き|⬇️|👇|🔗|gofile|TikTok\s*Lite|ティックトックライト)/i;
    const postIsTikTokLite = postOwnRes.isTikTokLite || (authorBioRes.isTikTokLite && BIO_FUNNEL_CUE_RE.test(p.text || ""));
    const postTiktokLiteVia = postOwnRes.isTikTokLite
      ? (postOwnRes.tiktokLiteVia || "direct")
      : (postIsTikTokLite ? "bio-link" : "");
    const postTiktokLiteUrl = postOwnRes.isTikTokLite
      ? (postOwnRes.tiktokLiteUrl || "")
      : (postIsTikTokLite ? (authorBioRes.tiktokLiteUrl || "") : "");
    const postResCombined = resolveUrlsWithCache([...new Set([...rawPostUrls, ...rawAuthorUrls])], linkCache);
    const postRes = {
      ...postResCombined,
      isTikTokLite: postIsTikTokLite,
      tiktokLiteVia: postTiktokLiteVia,
      tiktokLiteUrl: postTiktokLiteUrl,
      realDestinations: postIsTikTokLite
        ? postResCombined.realDestinations
        : postResCombined.realDestinations.filter(d => d !== "TikTok Lite"),
      resolvedLinks: postIsTikTokLite
        ? postResCombined.resolvedLinks
        : postResCombined.resolvedLinks.filter(l => !l.isTikTokLite),
    };
    const postFunnelsRaw = classifyNkFunnels({
      text: p.text || "",
      urls: [...(p.expandedUrls || []), ...(acc?.bioUrls || []), acc?.url || "", ...postRes.expandedUrlStrings],
      bio: acc?.description || "",
      name: acc?.name || "",
    });
    const postFunnels = applyResolvedDestToFunnels(postFunnelsRaw, postRes.realDestinations, postRes.isTikTokLite);

    // Detect region if not set
    let region = p.region || null;
    let prefecture = p.prefecture || null;
    if (!region) {
      const det = detectRegionForText((p.hashtags || []).join(" ") + " " + (p.text || "") + " " + (acc?.location || "") + " " + (acc?.description || ""));
      if (det) {
        region = det.region;
        prefecture = det.prefecture;
      }
    }

    const pTacticsBefore = classifyTactics({
      text: p.text || "",
      urls: [...(p.expandedUrls || []), ...(acc?.bioUrls || []), acc?.url || ""],
      bio: acc?.description || "",
      name: acc?.name || "",
      username: p.authorUsername || "",
      createdAt: acc?.createdAt || null,
      retweets: rts,
      impressions: imp,
      replies,
      inRing: ringPostIds.has(p.xPostId) || ringAccountKeys.has((p.authorUsername || "").toLowerCase()),
      sourceTag: p.sourceTag || "",
    });
    const pTacticsWithUrls = classifyTactics({
      text: p.text || "",
      urls: [...(p.expandedUrls || []), ...(acc?.bioUrls || []), acc?.url || "", ...postRes.expandedUrlStrings],
      bio: acc?.description || "",
      name: acc?.name || "",
      username: p.authorUsername || "",
      createdAt: acc?.createdAt || null,
      retweets: rts,
      impressions: imp,
      replies,
      inRing: ringPostIds.has(p.xPostId) || ringAccountKeys.has((p.authorUsername || "").toLowerCase()),
      sourceTag: p.sourceTag || "",
    });
    let pTactics = applyResolvedDestToTactics(pTacticsWithUrls, postRes.realDestinations, postRes.isTikTokLite);
    pTactics = addMyfansTactic(pTactics, isMyfansRelated({
      texts: [p.text || "", acc?.description || "", acc?.name || ""],
      urls: [...(p.expandedUrls || []), ...(acc?.bioUrls || []), acc?.url || ""],
      res: postRes,
      sourceTags: [p.sourceTag || ""],
    }));

    return {
      ...p,
      tactics: pTactics,
      primaryTactic: pTactics[0],
      _beforeTikTokLite: pTacticsBefore.includes("TikTok Lite誘導"),
      resolvedLinks: postRes.resolvedLinks,
      realDestinations: postRes.realDestinations,
      realDomains: postRes.realDomains,
      isTikTokLite: postRes.isTikTokLite,
      tiktokLiteVia: postRes.tiktokLiteVia || undefined,
      tiktokLiteUrl: postRes.tiktokLiteUrl || undefined,
      authorFollowers: acc?.followersCount ?? 0,
      authorName: acc?.name || p.authorUsername,
      impressionsPerHour,
      velocityMode,
      velocityDeltaHours,
      velocityDeltaImp,
      impPerFollower,
      engagementRate,
      hourJst,
      region,
      prefecture,
      reposterCountObserved: (repostsByPost.get(p.xPostId) || []).length,
      repostedBy,
      likesPerHr,
      recentImpPerHr,
      likeRatio,
      isLowFollowerBuzz,
      dateJst,
      funnels: postFunnels,
      series: snaps.length >= 2 ? snaps.map(s => [Math.round(new Date(s.ts).getTime() / 60000), s.impressions ?? 0, s.likes ?? 0]) : undefined,
    };
  });

  // Velocity p75 threshold for factor notes
  const velSorted = posts.map(p => p.impressionsPerHour).sort((a, b) => a - b);
  const velP75 = velSorted.length ? velSorted[Math.floor(velSorted.length * 0.75)] : 20;
  const baselineImpPerFollower = Math.max(median(posts.map(p => p.impPerFollower)), 0.5);

  // Add automatic factor notes to posts
  for (const p of posts) {
    const factors = [];
    if (p.authorFollowers <= 1000 && p.impPerFollower >= 5) factors.push("少フォロワー高倍率");
    if (p.velocityMode === "follow" && p.impressionsPerHour >= Math.max(velP75, 25)) factors.push("直近追従で急伸");
    else if (p.impressionsPerHour >= Math.max(velP75, 30)) factors.push("伸び速度上位");
    if (p.mediaType === "video" || p.mediaType === "animated_gif") factors.push("動画付き");
    else if (p.mediaType === "photo") factors.push("画像付き");
    if ((p.hashtags || []).length >= 3) factors.push("強い複合タグ");
    if (p.engagementRate >= 3.0 && (p.likes + p.replies + p.retweets) >= 3) factors.push("高エンゲージメント");
    if ((p.retweets || 0) >= 2 || p.reposterCountObserved > 0) factors.push("リポスト拡散あり");
    if ((p.bookmarks || 0) >= 3) factors.push("保存・ブクマ多め");
    if (p.hourJst >= 23 || p.hourJst <= 4) factors.push("深夜帯投稿");
    else if (p.hourJst >= 19 && p.hourJst <= 22) factors.push("ゴールデン帯投稿");
    if (!factors.length) factors.push("タグ流入中心");

    p.factors = factors.slice(0, 4);
    p.factorSummary = p.factors.join("・");
  }

  // Group posts by account
  const postsByAcc = new Map();
  for (const p of posts) {
    const k = (p.authorUsername || "").toLowerCase();
    if (!postsByAcc.has(k)) postsByAcc.set(k, []);
    postsByAcc.get(k).push(p);
  }

  // 2. Account status, funnel, automation suspicion
  const accPostTimeBuckets = new Map(); // 5-min bucket + tag fingerprint -> set of usernames
  for (const p of posts) {
    const t5 = Math.floor(new Date(p.createdAt || nowIso).getTime() / 300000);
    const tagKey = [...(p.hashtags || [])].map(h => h.toLowerCase()).sort().slice(0, 3).join("|");
    if (!tagKey) continue;
    const key = t5 + "::" + tagKey;
    if (!accPostTimeBuckets.has(key)) accPostTimeBuckets.set(key, new Set());
    accPostTimeBuckets.get(key).add((p.authorUsername || "").toLowerCase());
  }
  const simultaneousUsers = new Set();
  for (const set of accPostTimeBuckets.values()) {
    if (set.size >= 2) for (const u of set) simultaneousUsers.add(u);
  }

  const dmSolicitExclusions = [];
  const enrichedAccounts = accounts.map(acc => {
    const k = acc.username.toLowerCase();
    const ap = (postsByAcc.get(k) || []).sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    const totalImp = ap.reduce((s, p) => s + (p.impressions || 0), 0);
    const totalLikes = ap.reduce((s, p) => s + (p.likes || 0), 0);
    const totalRts = ap.reduce((s, p) => s + (p.retweets || 0), 0);
    const medImp = median(ap.map(p => p.impressions || 0));
    const maxImpPerFollower = ap.length ? Math.max(...ap.map(p => p.impPerFollower || 0)) : 0;
    const medImpPerFollower = median(ap.map(p => p.impPerFollower || 0));
    const medVel = median(ap.map(p => p.impressionsPerHour || 0));

    // Status heuristic
    let status = acc.status || "生存";
    if (acc.isProtected) status = "鍵";
    else if (acc.missingOnFollowUp && ap.length === 0) status = "削除";
    else if (status === "生存" && (acc.followersCount || 0) >= 200 && (acc.tweetCount || 0) >= 50 && ap.length >= 1 && medImp <= 15) {
      status = "シャドウバン疑い";
    }

    const funnel = classifyFunnel(acc, ap);
    const accTacticSet = new Set();
    for (const p of ap) for (const t of (p.tactics || [])) if (t !== "通常・タグ運用") accTacticSet.add(t);
    const accRawUrls = extractRawUrlsFromStrings(
      [...(acc.bioUrls || []), acc.url || "", ...ap.flatMap(p => p.expandedUrls || [])],
      [acc.description || "", ...ap.map(p => p.text || "")]
    );
    const accRes = resolveUrlsWithCache(accRawUrls, linkCache);
    const directAccTactics = classifyTactics({
      text: ap.map(p => p.text || "").join(" "),
      urls: [...(acc.bioUrls || []), acc.url || "", ...ap.flatMap(p => p.expandedUrls || []), ...accRes.expandedUrlStrings],
      bio: acc.description || "",
      name: acc.name || "",
      username: acc.username || "",
      createdAt: acc.createdAt || null,
      retweets: totalRts,
      impressions: totalImp,
      replies: ap.reduce((s, p) => s + (p.replies || 0), 0),
      inRing: ringAccountKeys.has(k),
    });
    for (const t of directAccTactics) if (t !== "通常・タグ運用") accTacticSet.add(t);
    let accTactics = applyResolvedDestToTactics([...accTacticSet], accRes.realDestinations, accRes.isTikTokLite);
    accTactics = addMyfansTactic(accTactics, ap.some(p => (p.tactics || []).includes("myfans誘導")) || isMyfansRelated({
      texts: [acc.description || "", acc.name || "", ...ap.map(p => p.text || "")],
      urls: [...(acc.bioUrls || []), acc.url || "", ...ap.flatMap(p => p.expandedUrls || [])],
      res: accRes,
      sourceTags: ap.map(p => p.sourceTag || ""),
    }));

    // Automation suspicion (0-100 across 7 patterns) with detailed breakdown
    const autoBreakdown = [];
    let autoScore = 0;
    const autoReasons = [];

    // 1. Fixed minute/hour
    let s1 = 0, d1 = "投稿2件未満";
    if (ap.length >= 2) {
      const mins = ap.map(p => jstMinute(p.createdAt));
      const sameMin = mins.filter(m => Math.abs(m - mins[0]) <= 1).length;
      if (sameMin >= 2 && sameMin === ap.length) {
        s1 = 20; d1 = "全" + ap.length + "件が毎時" + mins[0] + "分前後";
        autoReasons.push("固定分投稿");
      } else {
        d1 = "分のばらつきあり";
      }
    }
    autoBreakdown.push({ key: "fixedMin", label: "固定分投稿", score: s1, max: 20, detail: d1 });

    // 2. Constant interval
    let s2 = 0, d2 = "投稿3件未満";
    if (ap.length >= 3) {
      const gaps = [];
      for (let i = 1; i < ap.length; i++) gaps.push((new Date(ap[i].createdAt) - new Date(ap[i - 1].createdAt)) / 60000);
      const avgGap = gaps.reduce((a, b) => a + b, 0) / gaps.length;
      const maxDev = Math.max(...gaps.map(g => Math.abs(g - avgGap)));
      if (avgGap >= 5 && maxDev <= avgGap * 0.15) {
        s2 = 20; d2 = "平均" + Math.round(avgGap) + "分間隔 (誤差±" + Math.round(maxDev) + "分)";
        autoReasons.push("等間隔投稿");
      } else {
        d2 = "不規則間隔";
      }
    }
    autoBreakdown.push({ key: "constGap", label: "等間隔投稿", score: s2, max: 20, detail: d2 });

    // 3. Template text
    let s3 = 0, d3 = "投稿2件未満";
    if (ap.length >= 2) {
      const norms = ap.map(p => trigrams(normalizeTextForSim(p.text)));
      let highSim = 0, maxSim = 0;
      for (let i = 1; i < norms.length; i++) {
        const sim = jaccard(norms[0], norms[i]);
        if (sim > maxSim) maxSim = sim;
        if (sim >= 0.65) highSim++;
      }
      if (highSim >= 1) {
        s3 = 22; d3 = "最大類似度 " + Math.round(maxSim * 100) + "%";
        autoReasons.push("定型文連投");
      } else {
        d3 = "最大類似度 " + Math.round(maxSim * 100) + "%";
      }
    }
    autoBreakdown.push({ key: "template", label: "定型文連投", score: s3, max: 22, detail: d3 });

    // 4. Identical tag set
    let s4 = 0, d4 = "タグ付き2件未満";
    if (ap.length >= 2) {
      const tagSets = ap.map(p => [...(p.hashtags || [])].map(h => h.toLowerCase()).sort().join("|")).filter(Boolean);
      if (tagSets.length >= 2 && new Set(tagSets).size === 1) {
        s4 = 18; d4 = tagSets.length + "件連続で同一タグ構成";
        autoReasons.push("同一タグセット");
      } else if (tagSets.length >= 2) {
        d4 = new Set(tagSets).size + "パターンのタグ構成";
      }
    }
    autoBreakdown.push({ key: "sameTags", label: "同一タグセット", score: s4, max: 18, detail: d4 });

    // 5. 24h activity
    let s5 = 0, d5 = "時間帯偏りあり";
    if (ap.length >= 2) {
      const hours = ap.map(p => p.hourJst);
      if (hours.some(h => h >= 2 && h <= 5) && hours.some(h => h >= 10 && h <= 17)) {
        s5 = 12; d5 = "深夜(2-5時)と日中(10-17時)の両方で稼働";
        autoReasons.push("24時間稼働");
      } else {
        d5 = "稼働時間: " + [...new Set(hours)].sort((a,b)=>a-b).slice(0,4).map(h=>h+"時").join(",");
      }
    }
    autoBreakdown.push({ key: "allDay", label: "24時間稼働", score: s5, max: 12, detail: d5 });

    // 6. High volume
    const accAgeDays = acc.createdAt ? Math.max((nowMs - new Date(acc.createdAt).getTime()) / 86400000, 1) : 365;
    const tweetsPerDay = (acc.tweetCount || 0) / accAgeDays;
    let s6 = 0, d6 = "日平均 " + (Math.round(tweetsPerDay * 10) / 10) + "件 / 観測 " + ap.length + "件";
    if (tweetsPerDay >= 25 || ap.length >= 5) {
      s6 = 18; autoReasons.push("高頻度投稿");
    }
    autoBreakdown.push({ key: "highVol", label: "高頻度投稿", score: s6, max: 18, detail: d6 });

    // 7. Simultaneous posting group
    let s7 = 0, d7 = "同時刻一致なし";
    if (simultaneousUsers.has(k)) {
      s7 = 15; d7 = "5分以内・同一複合タグの他垢あり";
      autoReasons.push("同時刻投稿一致");
    }
    autoBreakdown.push({ key: "simul", label: "同時刻投稿一致", score: s7, max: 15, detail: d7 });

    autoScore = Math.min(100, s1 + s2 + s3 + s4 + s5 + s6 + s7);

    // Check DM solicitation spam exclusion
    const fullText = (acc.description || "") + " " + ap.map(p => p.text || "").join(" ");
    const isDmSolicit = DM_SOLICIT_RE.test(fullText);
    if (isDmSolicit) {
      dmSolicitExclusions.push({
        username: acc.username,
        name: acc.name || acc.username,
        followersCount: acc.followersCount || 0,
        reason: "商業/勧誘系DM・誘導ワード検出",
      });
    }

    const regionDet = detectRegionForText((acc.location || "") + " " + (acc.description || "") + " " + ap.map(p => p.text || "").join(" "));
    const accUrls = [...(acc.bioUrls || []), acc.url || "", ...ap.flatMap(p => p.expandedUrls || [])];
    const accPostText = ap.map(p => p.text || "").join(" ");
    const accFunnels = classifyNkFunnels({
      text: accPostText,
      urls: accUrls,
      bio: acc.description || "",
      name: acc.name || "",
    });
    const genre = classifyNkGenre({
      text: accPostText,
      urls: accUrls,
      bio: acc.description || "",
      name: acc.name || "",
      tactics: accTactics,
      funnels: accFunnels,
      inRing: ringAccountKeys.has(k),
      postCount: ap.length,
      repostsMade: repostsByReposter.get(k) || 0,
    });
    const chara = classifyNkChara({
      text: accPostText,
      bio: acc.description || "",
      name: acc.name || "",
    });
    const stage = classifyNkStage({
      funnels: accFunnels,
      funnel,
      tactics: accTactics,
      urls: accUrls,
    });
    const tagFreq = new Map();
    for (const p of ap) for (const h of p.hashtags || []) tagFreq.set(h, (tagFreq.get(h) || 0) + 1);
    const accTopTags = [...tagFreq.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([t]) => t);

    return {
      ...acc,
      status,
      funnel,
      funnels: accFunnels,
      genre,
      chara,
      stage,
      topTags: accTopTags,
      tactics: accTactics,
      primaryTactic: accTactics[0],
      resolvedLinks: accRes.resolvedLinks,
      realDestinations: accRes.realDestinations,
      realDomains: accRes.realDomains,
      affKeys: accRes.affKeys,
      isTikTokLite: accRes.isTikTokLite || ap.some(p => p.isTikTokLite),
      tiktokLiteVia: accRes.tiktokLiteVia || ap.find(p => p.tiktokLiteVia)?.tiktokLiteVia || undefined,
      tiktokLiteUrl: accRes.tiktokLiteUrl || ap.find(p => p.tiktokLiteUrl)?.tiktokLiteUrl || undefined,
      autoScore,
      autoFlagged: autoScore >= 40,
      autoReasons,
      autoBreakdown,
      postCountObserved: ap.length,
      totalImpressions: totalImp,
      medianImpressions: Math.round(medImp),
      totalLikes,
      totalRetweets: totalRts,
      maxImpPerFollower: Math.round(maxImpPerFollower * 100) / 100,
      medianImpPerFollower: Math.round(medImpPerFollower * 100) / 100,
      medianVelocity: Math.round(medVel * 10) / 10,
      accountAgeDays: Math.round(accAgeDays),
      tweetsPerDay: Math.round(tweetsPerDay * 10) / 10,
      region: regionDet?.region || null,
      prefecture: regionDet?.prefecture || null,
      urlFingerprints: extractUrlFingerprints(acc, ap),
      isDmSolicit,
    };
  });

  const enrichedAccMap = new Map(enrichedAccounts.map(a => [a.username.toLowerCase(), a]));

  // Back-fill account taxonomy & deterministic insights onto posts
  for (const p of posts) {
    const ea = enrichedAccMap.get((p.authorUsername || "").toLowerCase());
    p.authorGenre = ea?.genre || "未分類";
    p.authorChara = ea?.chara || "不明";
    p.authorStage = ea?.stage || "インプ稼ぎ段階";
    p.authorStatus = ea?.status || "active";
    if (!p.region && ea?.region) p.region = ea.region;
    if (!p.prefecture && ea?.prefecture) p.prefecture = ea.prefecture;
    p.funnels = [...new Set([...(p.funnels || []), ...(ea?.funnels || [])])];
    p.insights = buildPostInsights(p, ea);
  }

  // Dedicated account lists
  const organicGrowthAccounts = enrichedAccounts
    .filter(a => a.postCountObserved >= 1 && a.totalRetweets === 0 && a.totalImpressions >= 50 && !a.isDmSolicit)
    .sort((a, b) => b.maxImpPerFollower - a.maxImpPerFollower || b.totalImpressions - a.totalImpressions)
    .slice(0, 30)
    .map(a => ({
      username: a.username, name: a.name, followersCount: a.followersCount,
      totalImpressions: a.totalImpressions, maxImpPerFollower: a.maxImpPerFollower,
      funnel: a.funnel, status: a.status,
    }));

  const newFastAccounts = enrichedAccounts
    .filter(a => (a.accountAgeDays <= 90 || (a.tweetCount || 0) <= 150) && a.postCountObserved >= 1 && (a.totalImpressions >= 50 || a.followersCount >= 50) && !a.isDmSolicit)
    .sort((a, b) => b.maxImpPerFollower - a.maxImpPerFollower || b.followersCount - a.followersCount)
    .slice(0, 30)
    .map(a => ({
      username: a.username, name: a.name, accountAgeDays: a.accountAgeDays,
      followersCount: a.followersCount, tweetCount: a.tweetCount,
      totalImpressions: a.totalImpressions, maxImpPerFollower: a.maxImpPerFollower,
      funnel: a.funnel,
    }));

  // 3. Tag analytics & composite score (0-100)
  const rawTags = (rawData.tags || []).map(t => ({ ...t }));
  const monitoredTagSet = new Set(rawTags.map(t => t.name.toLowerCase()));

  const tagMetrics = rawTags.map(t => {
    const tLower = t.name.toLowerCase();
    const tp = posts.filter(p =>
      (p.hashtags || []).some(h => h.toLowerCase() === tLower) ||
      (p.sourceTag || "").toLowerCase() === tLower
    );
    const nonRt = tp.filter(p => !p.isRepost);
    const lowFol = nonRt.filter(p => (p.authorFollowers || 0) <= 1000);
    const lowFollowerPush = Math.round(median(lowFol.map(p => p.impPerFollower)) * 100) / 100;
    const peerSizeGrowth = Math.round(median(nonRt.map(p => p.impPerFollower)) * 100) / 100;
    const initialVelocity = Math.round(median(nonRt.map(p => p.impressionsPerHour)) * 10) / 10;
    const uniqueAuthors = new Set(tp.map(p => (p.authorUsername || "").toLowerCase()));
    const volume = t.counts7d || tp.length;
    const crowding = uniqueAuthors.size > 0 ? Math.round((tp.length / uniqueAuthors.size + Math.log10(Math.max(volume, 1))) * 100) / 100 : 0;

    let riskyAuthors = 0;
    for (const u of uniqueAuthors) {
      const a = enrichedAccMap.get(u);
      if (a && a.status !== "生存") riskyAuthors++;
    }
    const deathRisk = uniqueAuthors.size > 0 ? Math.round((riskyAuthors / uniqueAuthors.size) * 1000) / 10 : 0;

    // Lifecycle from dailyCounts (7d)
    const dc = Array.isArray(t.dailyCounts) ? t.dailyCounts : [];
    let trend3d = 0;
    if (dc.length >= 6) {
      const earlier = dc.slice(0, 3).reduce((a, b) => a + b, 0);
      const recent = dc.slice(3, 6).reduce((a, b) => a + b, 0);
      trend3d = earlier > 0 ? Math.round(((recent - earlier) / earlier) * 100) : 0;
    }
    let lifecycle = "上昇中";
    if (volume < 800 && trend3d >= 5) lifecycle = "新興";
    else if (trend3d >= 10) lifecycle = "上昇中";
    else if (trend3d <= -10) lifecycle = "下降";
    else if (volume >= 3000) lifecycle = "ピーク";
    else lifecycle = "上昇中";

    // Recommended JST hours
    const hourBuckets = new Map();
    for (const p of nonRt) {
      const b = Math.floor(p.hourJst / 3) * 3; // 3-hour blocks
      if (!hourBuckets.has(b)) hourBuckets.set(b, []);
      hourBuckets.get(b).push(p.impressionsPerHour + p.impPerFollower * 2);
    }
    const recHours = [...hourBuckets.entries()]
      .map(([b, vals]) => ({ label: b + "-" + ((b + 3) % 24) + "時", score: median(vals), count: vals.length }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 2)
      .map(x => x.label);

    // Co-occurring combo tags
    const coMap = new Map();
    for (const p of tp) {
      for (const h of p.hashtags || []) {
        if (h.toLowerCase() === tLower) continue;
        if (!coMap.has(h)) coMap.set(h, { tag: h, count: 0, imps: [] });
        const item = coMap.get(h);
        item.count++;
        item.imps.push(p.impressions || 0);
      }
    }
    const comboTags = [...coMap.values()]
      .sort((a, b) => b.count - a.count || median(b.imps) - median(a.imps))
      .slice(0, 4)
      .map(x => ({ tag: x.tag, count: x.count, medianImp: Math.round(median(x.imps)) }));

    const copyTagSet = [t.name, ...comboTags.slice(0, 2).map(c => c.tag)].join(" ");

    return {
      ...t,
      observedPosts: tp.length,
      uniqueAuthors: uniqueAuthors.size,
      medianImpressions: Math.round(median(nonRt.map(p => p.impressions || 0))),
      lowFollowerPush,
      peerSizeGrowth,
      initialVelocity,
      crowding,
      deathRisk,
      trend3d,
      lifecycle,
      recommendedHours: recHours.length ? recHours : ["21-0時", "0-3時"],
      comboTags,
      copyTagSet,
    };
  });

  // Percentile-rank weighted composite score:
  // lowFollowerPush (+30), volume (+20), peerSizeGrowth (+20), initialVelocity (+15), crowding (-10), deathRisk (-5)
  const pLow = percentileRanks(tagMetrics.map(t => t.lowFollowerPush));
  const pVol = percentileRanks(tagMetrics.map(t => t.counts7d || t.observedPosts));
  const pPeer = percentileRanks(tagMetrics.map(t => t.peerSizeGrowth));
  const pVel = percentileRanks(tagMetrics.map(t => t.initialVelocity));
  const pCrowd = percentileRanks(tagMetrics.map(t => t.crowding));
  const pDeath = percentileRanks(tagMetrics.map(t => t.deathRisk));

  const rawComposites = tagMetrics.map((_, i) =>
    pLow[i] * 0.30 +
    pVol[i] * 0.20 +
    pPeer[i] * 0.20 +
    pVel[i] * 0.15 -
    pCrowd[i] * 0.10 -
    pDeath[i] * 0.05
  );
  const minC = rawComposites.length ? Math.min(...rawComposites) : 0;
  const maxC = rawComposites.length ? Math.max(...rawComposites) : 100;
  const spanC = Math.max(maxC - minC, 1);

  const enrichedTags = tagMetrics.map((t, i) => {
    const score = Math.round(Math.max(5, Math.min(99, ((rawComposites[i] - minC) / spanC) * 85 + 10)));
    return {
      ...t,
      score,
      scoreBreakdown: {
        lowFollowerPush: Math.round(pLow[i]),
        volume: Math.round(pVol[i]),
        peerSizeGrowth: Math.round(pPeer[i]),
        initialVelocity: Math.round(pVel[i]),
        crowding: Math.round(pCrowd[i]),
        deathRisk: Math.round(pDeath[i]),
      },
    };
  }).sort((a, b) => b.score - a.score);

  // Auto-promoted non-monitored tags (>= 5 posts, >= 3 accounts, >= 1.5x baseline)
  const nonMonMap = new Map();
  for (const p of posts) {
    for (const h of p.hashtags || []) {
      const hl = h.toLowerCase();
      if (monitoredTagSet.has(hl)) continue;
      if (!nonMonMap.has(hl)) nonMonMap.set(hl, { name: h, posts: [], authors: new Set() });
      const entry = nonMonMap.get(hl);
      entry.posts.push(p);
      entry.authors.add((p.authorUsername || "").toLowerCase());
    }
  }
  const promotedTags = [...nonMonMap.values()]
    .map(e => {
      const medRatio = median(e.posts.map(p => p.impPerFollower));
      const lift = Math.round((medRatio / baselineImpPerFollower) * 100) / 100;
      return {
        name: e.name,
        posts: e.posts.length,
        accounts: e.authors.size,
        medianImpressions: Math.round(median(e.posts.map(p => p.impressions || 0))),
        medianImpPerFollower: Math.round(medRatio * 100) / 100,
        liftVsBaseline: lift,
        meetsStrictCriteria: e.posts.length >= 5 && e.authors.size >= 3 && lift >= 1.5,
      };
    })
    .filter(e => e.posts >= 5 && e.accounts >= 3)
    .sort((a, b) => (b.meetsStrictCriteria ? 1 : 0) - (a.meetsStrictCriteria ? 1 : 0) || b.liftVsBaseline - a.liftVsBaseline || b.posts - a.posts)
    .slice(0, 25);

  // 4. Region analytics (#region)
  const regionSummaries = JAPAN_REGIONS.map(r => {
    const rPosts = posts.filter(p => p.region === r.region);
    const rAccs = new Set(rPosts.map(p => (p.authorUsername || "").toLowerCase()));
    const prefStats = r.prefs.map(pref => {
      const pp = rPosts.filter(p => p.prefecture === pref.name);
      const pa = new Set(pp.map(p => (p.authorUsername || "").toLowerCase()));
      return {
        prefecture: pref.name,
        posts: pp.length,
        accounts: pa.size,
        totalImpressions: pp.reduce((s, p) => s + (p.impressions || 0), 0),
        medianImpressions: Math.round(median(pp.map(p => p.impressions || 0))),
      };
    }).filter(x => x.posts > 0).sort((a, b) => b.posts - a.posts);

    const coTags = new Map();
    for (const p of rPosts) {
      for (const h of p.hashtags || []) {
        coTags.set(h, (coTags.get(h) || 0) + 1);
      }
    }
    const topTags = [...coTags.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([tag, count]) => ({ tag, count }));

    const regionalCandidates = [...rAccs]
      .map(u => enrichedAccMap.get(u))
      .filter(a => a && !a.isDmSolicit)
      .sort((a, b) => b.maxImpPerFollower - a.maxImpPerFollower || b.totalImpressions - a.totalImpressions)
      .slice(0, 5)
      .map(a => ({
        username: a.username, name: a.name, followersCount: a.followersCount,
        totalImpressions: a.totalImpressions, maxImpPerFollower: a.maxImpPerFollower,
        prefecture: a.prefecture || r.region, funnel: a.funnel,
      }));

    return {
      region: r.region,
      posts: rPosts.length,
      accounts: rAccs.size,
      totalImpressions: rPosts.reduce((s, p) => s + (p.impressions || 0), 0),
      medianImpressions: Math.round(median(rPosts.map(p => p.impressions || 0))),
      prefectures: prefStats,
      topTags,
      regionalCandidates,
    };
  });

  // 5. Connections (#groups): Diffusion groups & Same-operator suspicion pairs
  const postAuthorMap = new Map(posts.map(p => [p.xPostId, p.authorUsername]));
  const reposterMap = new Map();
  for (const r of reposts) {
    const ru = (r.reposterUsername || "").toLowerCase();
    if (!ru) continue;
    const target = r.targetUsername || postAuthorMap.get(r.xPostId) || "unknown";
    if (!reposterMap.has(ru)) {
      reposterMap.set(ru, {
        reposterUsername: r.reposterUsername,
        reposterFollowers: r.reposterFollowers ?? 0,
        reposterFollowing: r.reposterFollowing ?? 0,
        reposterTweetCount: r.reposterTweetCount ?? 0,
        targets: new Set(),
        postIds: new Set(),
      });
    }
    const g = reposterMap.get(ru);
    g.targets.add(target);
    g.postIds.add(r.xPostId);
  }
  const diffusionGroups = [...reposterMap.values()]
    .map(g => ({
      reposterUsername: g.reposterUsername,
      reposterFollowers: g.reposterFollowers,
      reposterFollowing: g.reposterFollowing,
      reposterTweetCount: g.reposterTweetCount,
      targetCount: g.targets.size,
      repostCount: g.postIds.size,
      targets: [...g.targets],
      type: g.targets.size >= 2 ? "複数垢拡散" : (g.reposterFollowers <= 50 && g.reposterTweetCount >= 100 ? "拡散専用疑い" : "単発リポスト"),
    }))
    .sort((a, b) => b.targetCount - a.targetCount || b.repostCount - a.repostCount || b.reposterFollowers - a.reposterFollowers);

  // Same-operator suspicion pairs (0-100)
  const pairScores = new Map();
  function addPairSignal(u1, u2, pts, reason) {
    if (!u1 || !u2 || u1 === u2) return;
    const [a, b] = u1 < u2 ? [u1, u2] : [u2, u1];
    const key = a + "::" + b;
    if (!pairScores.has(key)) pairScores.set(key, { accountA: a, accountB: b, score: 0, reasons: new Set() });
    const p = pairScores.get(key);
    p.score = Math.min(100, p.score + pts);
    p.reasons.add(reason);
  }

  // Signal A: shared mediaKey (+50)
  const mediaOwners = new Map();
  for (const p of posts) {
    if (!p.mediaKey) continue;
    if (!mediaOwners.has(p.mediaKey)) mediaOwners.set(p.mediaKey, new Set());
    mediaOwners.get(p.mediaKey).add(p.authorUsername);
  }
  for (const owners of mediaOwners.values()) {
    const arr = [...owners];
    for (let i = 0; i < arr.length; i++) {
      for (let j = i + 1; j < arr.length; j++) addPairSignal(arr[i], arr[j], 50, "同一メディアキー共有");
    }
  }

  // Signal B: shared URL/LINE fingerprint (+45)
  const urlOwners = new Map();
  for (const a of enrichedAccounts) {
    for (const fp of a.urlFingerprints || []) {
      if (!urlOwners.has(fp)) urlOwners.set(fp, new Set());
      urlOwners.get(fp).add(a.username);
    }
  }
  for (const [fp, owners] of urlOwners.entries()) {
    const arr = [...owners];
    if (arr.length > 12) continue; // skip generic shared domains
    for (let i = 0; i < arr.length; i++) {
      for (let j = i + 1; j < arr.length; j++) addPairSignal(arr[i], arr[j], 45, "同一リンク/LINE共有 (" + fp.slice(0, 28) + ")");
    }
  }

  // Signal C: high text similarity (+35) among accounts with >=10 normalized chars
  const accSigList = enrichedAccounts
    .map(a => {
      const ap = postsByAcc.get(a.username.toLowerCase()) || [];
      const norm = normalizeTextForSim(ap.map(p => p.text).join(" "));
      return { username: a.username, norm, tri: trigrams(norm), tags: new Set(ap.flatMap(p => (p.hashtags || []).map(h => h.toLowerCase()))) };
    })
    .filter(x => x.norm.length >= 12);

  for (let i = 0; i < accSigList.length; i++) {
    for (let j = i + 1; j < accSigList.length; j++) {
      const sim = jaccard(accSigList[i].tri, accSigList[j].tri);
      if (sim >= 0.45) {
        addPairSignal(accSigList[i].username, accSigList[j].username, Math.round(sim * 45), "文面類似 (" + Math.round(sim * 100) + "%)");
      }
    }
  }

  // Signal D: simultaneous identical 3+ tag posting (+25)
  for (const set of accPostTimeBuckets.values()) {
    if (set.size >= 2 && set.size <= 6) {
      const arr = [...set];
      for (let i = 0; i < arr.length; i++) {
        for (let j = i + 1; j < arr.length; j++) {
          const a = enrichedAccMap.get(arr[i])?.username || arr[i];
          const b = enrichedAccMap.get(arr[j])?.username || arr[j];
          addPairSignal(a, b, 25, "同時刻・同一複合タグ投稿");
        }
      }
    }
  }

  const suspicionPairs = [...pairScores.values()]
    .map(p => ({ ...p, reasons: [...p.reasons] }))
    .filter(p => p.score >= 25)
    .sort((a, b) => b.score - a.score)
    .slice(0, 50);

  // 6. Candidates & Exclusions (#cands)
  const candidates = [];
  const candSeen = new Set();
  // From high-performing accounts discovered in tags/regions
  for (const a of enrichedAccounts) {
    if (a.isDmSolicit) continue;
    if (a.maxImpPerFollower >= 4 || a.totalImpressions >= 400 || a.funnel !== "なし") {
      if (candSeen.has(a.username.toLowerCase())) continue;
      candSeen.add(a.username.toLowerCase());
      const source = a.region ? ("地域タグ(" + a.region + ")") : (a.funnel !== "なし" ? ("導線検出(" + a.funnel + ")") : "高倍率バズ発見");
      candidates.push({
        username: a.username,
        name: a.name,
        followersCount: a.followersCount,
        totalImpressions: a.totalImpressions,
        maxImpPerFollower: a.maxImpPerFollower,
        funnel: a.funnel,
        region: a.region,
        source,
        score: Math.min(99, Math.round(a.maxImpPerFollower * 4 + Math.log10(Math.max(a.totalImpressions, 10)) * 12)),
      });
    }
  }
  // From reposters not in accounts
  for (const g of diffusionGroups) {
    if (candSeen.has(g.reposterUsername.toLowerCase())) continue;
    candSeen.add(g.reposterUsername.toLowerCase());
    candidates.push({
      username: g.reposterUsername,
      name: g.reposterUsername,
      followersCount: g.reposterFollowers,
      totalImpressions: 0,
      maxImpPerFollower: 0,
      funnel: "なし",
      region: null,
      source: "リポスト拡散元",
      score: Math.min(80, 20 + g.targetCount * 15 + g.repostCount * 5),
    });
  }
  candidates.sort((a, b) => b.score - a.score);

  // Score change log from tagScoreHistory
  const tagScoreHistory = Array.isArray(rawData.tagScoreHistory) ? rawData.tagScoreHistory : [];
  const scoreChanges = [];
  if (tagScoreHistory.length >= 2) {
    const prevRun = tagScoreHistory[tagScoreHistory.length - 2];
    const currScores = new Map(enrichedTags.map(t => [t.name, t.score]));
    for (const [tag, prevScore] of Object.entries(prevRun.scores || {})) {
      if (!currScores.has(tag)) continue;
      const currScore = currScores.get(tag);
      const delta = currScore - prevScore;
      if (delta !== 0) {
        scoreChanges.push({
          tag,
          prevScore,
          currScore,
          delta,
          fromTs: prevRun.ts,
          toTs: nowIso,
        });
      }
    }
    scoreChanges.sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta));
  }

  // 7. Superior Analytics: Playbooks, 24h Heatmap, Follower-Tier Benchmarks
  const tagCategoryMap = new Map();
  const categoryOrder = [];
  for (const t of enrichedTags) {
    const cat = t.category || "その他";
    tagCategoryMap.set(t.name.toLowerCase(), cat);
    if (!categoryOrder.includes(cat)) categoryOrder.push(cat);
  }

  function cleanBodyForLength(text) {
    const stripped = (text || "")
      .replace(/https?:\/\/\S+/g, "")
      .replace(/[#＃][^\s#＃]+/g, "")
      .replace(/\s+/g, " ")
      .trim();
    if (stripped.length > 0) return stripped;
    return (text || "").replace(/https?:\/\/\S+/g, "").trim();
  }

  function extractOpeningHook(text) {
    const lines = (text || "")
      .replace(/https?:\/\/\S+/g, "")
      .split(/\r?\n/)
      .map(l => l.trim())
      .filter(Boolean);
    for (const line of lines) {
      const noTags = line.replace(/[#＃][^\s#＃]+/g, "").trim();
      if (noTags.length >= 4) {
        return noTags.length > 58 ? noTags.slice(0, 58) + "…" : noTags;
      }
    }
    return "";
  }

  function compute24hArray(postList) {
    return Array.from({ length: 24 }, (_, hour) => {
      const hp = postList.filter(p => p.hourJst === hour);
      return {
        hour,
        count: hp.length,
        medianImpressions: Math.round(median(hp.map(p => p.impressions || 0))),
        medianImpPerFollower: Math.round(median(hp.map(p => p.impPerFollower || 0)) * 100) / 100,
        medianER: Math.round(median(hp.map(p => p.engagementRate || 0)) * 10) / 10,
        avgVelocity: hp.length ? Math.round((hp.reduce((s, p) => s + (p.impressionsPerHour || 0), 0) / hp.length) * 10) / 10 : 0,
      };
    });
  }

  function buildPlaybookForPosts(genreName, gp) {
    const nonRt = gp.filter(p => !p.isRepost);
    const sample = nonRt.length ? nonRt : gp;
    const total = sample.length || 1;
    const accSet = new Set(sample.map(p => (p.authorUsername || "").toLowerCase()));

    // Media vs Text stats
    const mediaDefs = [
      { type: "photo", label: "画像付き", fn: p => p.mediaType === "photo" },
      { type: "video", label: "動画・GIF付き", fn: p => p.mediaType === "video" || p.mediaType === "animated_gif" },
      { type: "text", label: "テキストのみ", fn: p => !p.mediaType },
    ];
    const mediaStats = mediaDefs.map(md => {
      const mp = sample.filter(md.fn);
      return {
        type: md.type,
        label: md.label,
        count: mp.length,
        sharePct: Math.round((mp.length / total) * 1000) / 10,
        medianImpressions: Math.round(median(mp.map(p => p.impressions || 0))),
        medianImpPerFollower: Math.round(median(mp.map(p => p.impPerFollower || 0)) * 100) / 100,
        medianER: Math.round(median(mp.map(p => p.engagementRate || 0)) * 10) / 10,
      };
    });

    // Character-length buckets
    const lenDefs = [
      { bucket: "〜30字", min: 0, max: 30 },
      { bucket: "31〜80字", min: 31, max: 80 },
      { bucket: "81〜140字", min: 81, max: 140 },
      { bucket: "141字〜", min: 141, max: Infinity },
    ];
    const lengthStats = lenDefs.map(ld => {
      const lp = sample.filter(p => {
        const n = cleanBodyForLength(p.text).length;
        return n >= ld.min && n <= ld.max;
      });
      return {
        bucket: ld.bucket,
        count: lp.length,
        sharePct: Math.round((lp.length / total) * 1000) / 10,
        medianImpressions: Math.round(median(lp.map(p => p.impressions || 0))),
        medianImpPerFollower: Math.round(median(lp.map(p => p.impPerFollower || 0)) * 100) / 100,
        medianER: Math.round(median(lp.map(p => p.engagementRate || 0)) * 10) / 10,
      };
    });

    // Top opening hooks (real posts, deduplicated)
    const hookRanked = [...sample]
      .filter(p => (p.impressions || 0) >= 20)
      .sort((a, b) => (b.impPerFollower * 3 + Math.log10(Math.max(b.impressions, 10)) * 15 + (b.impressionsPerHour || 0) * 0.25) - (a.impPerFollower * 3 + Math.log10(Math.max(a.impressions, 10)) * 15 + (a.impressionsPerHour || 0) * 0.25));
    const hookSource = hookRanked.length >= 4 ? hookRanked : [...sample].sort((a, b) => (b.impressions || 0) - (a.impressions || 0));
    const seenHooks = new Set();
    const topHooks = [];
    for (const p of hookSource) {
      const hook = extractOpeningHook(p.text);
      if (!hook) continue;
      const normKey = hook.toLowerCase().replace(/[\s、。！？!?,\.・〜~…]/g, "").slice(0, 16);
      if (seenHooks.has(normKey)) continue;
      seenHooks.add(normKey);
      topHooks.push({
        hook,
        impressions: p.impressions || 0,
        impPerFollower: p.impPerFollower || 0,
        impressionsPerHour: p.impressionsPerHour || 0,
        engagementRate: p.engagementRate || 0,
        authorUsername: p.authorUsername,
        authorFollowers: p.authorFollowers || 0,
        xPostId: p.xPostId,
        mediaType: p.mediaType || "text",
        hourJst: p.hourJst,
      });
      if (topHooks.length >= 8) break;
    }

    // Top winning 2-tag and 3-tag combos
    const combo2Map = new Map();
    const combo3Map = new Map();
    for (const p of sample) {
      const hs = [...new Set((p.hashtags || []).map(h => h.trim()).filter(Boolean))].slice(0, 6);
      if (hs.length < 2) continue;
      hs.sort((a, b) => a.toLowerCase().localeCompare(b.toLowerCase()));
      for (let i = 0; i < hs.length; i++) {
        for (let j = i + 1; j < hs.length; j++) {
          const k2 = hs[i].toLowerCase() + "||" + hs[j].toLowerCase();
          if (!combo2Map.has(k2)) combo2Map.set(k2, { tags: [hs[i], hs[j]], posts: [] });
          combo2Map.get(k2).posts.push(p);
          for (let l = j + 1; l < hs.length; l++) {
            const k3 = k2 + "||" + hs[l].toLowerCase();
            if (!combo3Map.has(k3)) combo3Map.set(k3, { tags: [hs[i], hs[j], hs[l]], posts: [] });
            combo3Map.get(k3).posts.push(p);
          }
        }
      }
    }
    function finalizeCombos(cMap) {
      const all = [...cMap.values()].map(c => ({
        tags: c.tags,
        copyText: c.tags.join(" "),
        count: c.posts.length,
        medianImpressions: Math.round(median(c.posts.map(p => p.impressions || 0))),
        medianImpPerFollower: Math.round(median(c.posts.map(p => p.impPerFollower || 0)) * 100) / 100,
        medianER: Math.round(median(c.posts.map(p => p.engagementRate || 0)) * 10) / 10,
      }));
      const minCount = all.some(c => c.count >= 2) ? 2 : 1;
      return all
        .filter(c => c.count >= minCount)
        .sort((a, b) => (b.medianImpPerFollower * Math.log2(b.count + 1) + Math.log10(Math.max(b.medianImpressions, 10)) * 2) - (a.medianImpPerFollower * Math.log2(a.count + 1) + Math.log10(Math.max(a.medianImpressions, 10)) * 2))
        .slice(0, 6);
    }
    const combos2 = finalizeCombos(combo2Map);
    const combos3 = finalizeCombos(combo3Map);

    // Best hours for this genre
    const h24 = compute24hArray(sample);
    const activeHours = h24.filter(x => x.count >= 2).sort((a, b) => (b.medianImpPerFollower * 2 + Math.log10(Math.max(b.medianImpressions, 10)) * 3) - (a.medianImpPerFollower * 2 + Math.log10(Math.max(a.medianImpressions, 10)) * 3));
    const bestHours = (activeHours.length ? activeHours : h24.filter(x => x.count > 0).sort((a, b) => b.medianImpressions - a.medianImpressions)).slice(0, 3);

    const bestMedia = [...mediaStats].filter(m => m.count >= 2).sort((a, b) => b.medianImpPerFollower - a.medianImpPerFollower || b.medianImpressions - a.medianImpressions)[0] || mediaStats[0];
    const bestLen = [...lengthStats].filter(l => l.count >= 2).sort((a, b) => b.medianImpPerFollower - a.medianImpPerFollower || b.medianImpressions - a.medianImpressions)[0] || lengthStats[0];

    const bestHourLabel = bestHours.length ? bestHours.slice(0, 2).map(h => h.hour + "時台").join(" / ") : "21時台 / 23時台";
    const comboA = combos3[0]?.copyText || combos2[0]?.copyText || (enrichedTags.find(t => t.category === genreName)?.copyTagSet || enrichedTags[0]?.copyTagSet || "");
    const comboB = combos2[0]?.copyText || combos3[1]?.copyText || comboA;
    const comboC = combos3[1]?.copyText || combos2[1]?.copyText || comboA;

    const templates = [
      {
        title: "初速重視・短文フック型（" + bestLen.bucket + "推奨）",
        why: bestMedia.label + "が中央倍率 " + bestMedia.medianImpPerFollower + "x・" + bestLen.bucket + "帯が " + bestLen.medianImpPerFollower + "x で優勢",
        bestHour: bestHourLabel,
        bestMedia: bestMedia.label,
        bestLength: bestLen.bucket,
        copyText: "（一言フック：今の気分・状況）\n\n・（条件/年齢層・地域など）\n・（通話/DM/反応のきっかけ）\n\nいいねかリプくれたら反応します！\n" + comboA,
      },
      {
        title: "少フォロワー高倍率・共感問いかけ型",
        why: "上位タグ組み合わせ（" + (combos2[0]?.medianImpPerFollower || bestMedia.medianImpPerFollower) + "x）と反応導線でERを底上げ",
        bestHour: bestHourLabel,
        bestMedia: bestMedia.label,
        bestLength: "31〜80字",
        copyText: "（共感・問いかけの1行目）\n\n今ひまな人いる？\n（自分の雰囲気・話したいテーマを一言）\n\n気軽にいいね・DMどうぞ◎\n" + comboB,
      },
      {
        title: "保存・プロフィール遷移狙い型（自己紹介つき）",
        why: "複数タグ流入（" + (combos3[1]?.count || combos3[0]?.count || 1) + "件観測）＋箇条書きでプロフ遷移を促進",
        bestHour: bestHourLabel,
        bestMedia: "画像付き / テキスト",
        bestLength: "81〜140字",
        copyText: "（キャッチーな導入1行目）\n\n◎（自分の属性・好きなこと）\n◎（時間帯・よく話す話題）\n◎（こんな人と仲良くなりたい）\n\n気になったらプロフからどうぞ！\n" + comboC,
      },
    ];

    return {
      genre: genreName,
      postCount: sample.length,
      accountCount: accSet.size,
      medianImpressions: Math.round(median(sample.map(p => p.impressions || 0))),
      medianImpPerFollower: Math.round(median(sample.map(p => p.impPerFollower || 0)) * 100) / 100,
      medianER: Math.round(median(sample.map(p => p.engagementRate || 0)) * 10) / 10,
      bestMedia: bestMedia.label,
      bestLength: bestLen.bucket,
      bestHours: bestHours.map(h => h.hour),
      mediaStats,
      lengthStats,
      topHooks,
      combos2,
      combos3,
      templates,
    };
  }

  const postsByGenre = new Map();
  for (const cat of categoryOrder) postsByGenre.set(cat, []);
  for (const p of posts) {
    const matchedCats = new Set();
    for (const h of p.hashtags || []) {
      const cat = tagCategoryMap.get(h.toLowerCase());
      if (cat) matchedCats.add(cat);
    }
    if (p.sourceTag) {
      const cat = tagCategoryMap.get(p.sourceTag.toLowerCase());
      if (cat) matchedCats.add(cat);
    }
    for (const cat of matchedCats) postsByGenre.get(cat).push(p);
  }

  const playbooks = {
    genres: ["全体", ...categoryOrder],
    byGenre: {
      "全体": buildPlaybookForPosts("全体", posts),
      ...Object.fromEntries(categoryOrder.map(cat => [cat, buildPlaybookForPosts(cat, postsByGenre.get(cat) || [])])),
    },
  };

  // 24-Hour JST Posting Heatmap
  const heatmap = {
    overall: compute24hArray(posts),
    byGenre: Object.fromEntries(categoryOrder.map(cat => [cat, compute24hArray(postsByGenre.get(cat) || [])])),
    byTag: enrichedTags.map(t => {
      const tLower = t.name.toLowerCase();
      const tp = posts.filter(p => (p.hashtags || []).some(h => h.toLowerCase() === tLower) || (p.sourceTag || "").toLowerCase() === tLower);
      const h24 = compute24hArray(tp).filter(x => x.count > 0);
      const bestHours = h24
        .sort((a, b) => (b.medianImpPerFollower * 2 + Math.log10(Math.max(b.medianImpressions, 10)) * 3) - (a.medianImpPerFollower * 2 + Math.log10(Math.max(a.medianImpressions, 10)) * 3))
        .slice(0, 4)
        .map(x => ({ hour: x.hour, count: x.count, medianImpPerFollower: x.medianImpPerFollower, medianImpressions: x.medianImpressions }));
      return { tag: t.name, category: t.category, bestHours };
    }),
  };

  // Follower-Tier Benchmark Matrix (4 tiers)
  const tierDefs = [
    { tier: "t1", label: "〜100", min: 0, max: 100 },
    { tier: "t2", label: "101〜500", min: 101, max: 500 },
    { tier: "t3", label: "501〜2,000", min: 501, max: 2000 },
    { tier: "t4", label: "2,001〜", min: 2001, max: Infinity },
  ];
  const tierBenchmarks = tierDefs.map(td => {
    const tAccs = enrichedAccounts.filter(a => (a.followersCount || 0) >= td.min && (a.followersCount || 0) <= td.max);
    const tPosts = posts.filter(p => !p.isRepost && (p.authorFollowers || 0) >= td.min && (p.authorFollowers || 0) <= td.max);
    const mediaP = tPosts.filter(p => p.mediaType === "photo" || p.mediaType === "video" || p.mediaType === "animated_gif");
    const textP = tPosts.filter(p => !p.mediaType);
    const mediaMed = Math.round(median(mediaP.map(p => p.impressions || 0)));
    const textMed = Math.round(median(textP.map(p => p.impressions || 0)));
    const mediaLift = textMed > 0 ? Math.round((mediaMed / textMed) * 100) / 100 : (mediaMed > 0 ? 1 : 0);

    // Top 3 highest-leverage tags for this tier
    const tagMap = new Map();
    for (const p of tPosts) {
      for (const h of p.hashtags || []) {
        const hl = h.toLowerCase();
        if (!tagMap.has(hl)) tagMap.set(hl, { tag: h, posts: [] });
        tagMap.get(hl).posts.push(p);
      }
    }
    const allTierTags = [...tagMap.values()].map(e => ({
      tag: e.tag,
      count: e.posts.length,
      medianImpPerFollower: Math.round(median(e.posts.map(p => p.impPerFollower || 0)) * 100) / 100,
      medianImpressions: Math.round(median(e.posts.map(p => p.impressions || 0))),
    }));
    const minTagPosts = allTierTags.some(x => x.count >= 3) ? 3 : (allTierTags.some(x => x.count >= 2) ? 2 : 1);
    const topTags = allTierTags
      .filter(x => x.count >= minTagPosts)
      .sort((a, b) => (b.medianImpPerFollower * Math.log2(b.count + 1) + Math.log10(Math.max(b.medianImpressions, 10))) - (a.medianImpPerFollower * Math.log2(a.count + 1) + Math.log10(Math.max(a.medianImpressions, 10))))
      .slice(0, 3);

    return {
      tier: td.tier,
      label: td.label,
      accountCount: tAccs.length,
      postCount: tPosts.length,
      medianImpressions: Math.round(median(tPosts.map(p => p.impressions || 0))),
      medianImpPerFollower: Math.round(median(tPosts.map(p => p.impPerFollower || 0)) * 100) / 100,
      medianER: Math.round(median(tPosts.map(p => p.engagementRate || 0)) * 10) / 10,
      mediaCount: mediaP.length,
      textCount: textP.length,
      mediaMedianImp: mediaMed,
      textMedianImp: textMed,
      mediaLift,
      topTags,
    };
  });

  // 8. Multi-Tactic Summary (side-by-side monetization & growth tactics)
  const tacticSummary = TACTIC_DEFINITIONS.map(def => {
    const tPosts = posts.filter(p => (p.tactics || []).includes(def.key));
    const tAccs = enrichedAccounts.filter(a => (a.tactics || []).includes(def.key));
    const domainCounts = new Map();
    for (const p of tPosts) {
      for (const host of p.realDomains || []) {
        if (!host || /^(t\.co|x\.com|twitter\.com)$/.test(host)) continue;
        domainCounts.set(host, (domainCounts.get(host) || 0) + 1);
      }
    }
    const topDomains = [...domainCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([domain, count]) => ({ domain, count }));
    const topPosts = [...tPosts]
      .sort((a, b) => (b.impressions || 0) - (a.impressions || 0))
      .slice(0, 6)
      .map(p => ({
        xPostId: p.xPostId,
        authorUsername: p.authorUsername,
        text: (p.text || "").slice(0, 140),
        impressions: p.impressions || 0,
        likes: p.likes || 0,
        retweets: p.retweets || 0,
        impressionsPerHour: p.impressionsPerHour || 0,
        impPerFollower: p.impPerFollower || 0,
        createdAt: p.createdAt,
        expandedUrls: (p.expandedUrls || []).slice(0, 2),
        tactics: p.tactics || [],
      }));
    const topAccounts = [...tAccs]
      .sort((a, b) => (b.totalImpressions || 0) - (a.totalImpressions || 0))
      .slice(0, 6)
      .map(a => ({
        username: a.username,
        name: a.name,
        followersCount: a.followersCount || 0,
        totalImpressions: a.totalImpressions || 0,
        maxImpPerFollower: a.maxImpPerFollower || 0,
        funnel: a.funnel,
        tactics: a.tactics || [],
        createdAt: a.createdAt || null,
      }));
    const topHooks = [...tPosts]
      .filter(p => (p.impressions || 0) >= 50)
      .sort((a, b) => (b.impressions || 0) - (a.impressions || 0))
      .slice(0, 4)
      .map(p => ({
        hook: ((p.text || "").split(/\r?\n/)[0] || "").replace(/https?:\/\/\S+/g, "").trim().slice(0, 64),
        impressions: p.impressions || 0,
        authorUsername: p.authorUsername,
      }))
      .filter(h => h.hook.length >= 4);

    return {
      tactic: def.key,
      short: def.short,
      color: def.color,
      description: def.desc,
      accountCount: tAccs.length,
      postCount: tPosts.length,
      medianImpressions: Math.round(median(tPosts.map(p => p.impressions || 0))),
      medianVelocity: Math.round(median(tPosts.map(p => p.impressionsPerHour || 0)) * 10) / 10,
      medianImpPerFollower: Math.round(median(tPosts.map(p => p.impPerFollower || 0)) * 100) / 100,
      medianER: Math.round(median(tPosts.map(p => p.engagementRate || 0)) * 10) / 10,
      maxImpressions: tPosts.length ? Math.max(...tPosts.map(p => p.impressions || 0)) : 0,
      topDomains,
      topHooks,
      topAccounts,
      topPosts,
    };
  });


  // 9. Same-Operator Clustering (同じ業者の自動分類)
  const { operatorClusters, accOperatorMap } = buildOperatorClusters(enrichedAccounts, posts, diffusionGroups, reposts);
  for (const a of enrichedAccounts) {
    const op = accOperatorMap.get(a.username.toLowerCase());
    if (op) {
      a.operatorId = op.operatorId;
      a.operatorName = op.operatorName;
    }
    delete a.affKeys; // keep live.json compact
  }
  const beforeTikTokLitePosts = posts.filter(p => p._beforeTikTokLite).length;
  for (const p of posts) {
    const op = accOperatorMap.get((p.authorUsername || "").toLowerCase());
    if (op) {
      p.operatorId = op.operatorId;
      p.operatorName = op.operatorName;
    }
    delete p._beforeTikTokLite;
  }
  const afterTikTokLitePosts = posts.filter(p => (p.tactics || []).includes("TikTok Lite誘導")).length;
  const resolvedDestPostCounts = {};
  for (const p of posts) {
    for (const d of p.realDestinations || []) resolvedDestPostCounts[d] = (resolvedDestPostCounts[d] || 0) + 1;
  }

  // 10. Tag Overlap Pairs (タグ運用の被り — Jaccard overlap on hashtags)
  const accTagSets = [];
  for (const a of enrichedAccounts) {
    const uKey = a.username.toLowerCase();
    const ap = posts.filter(p => (p.authorUsername || "").toLowerCase() === uKey);
    const tSet = new Set();
    for (const p of ap) {
      for (const h of p.hashtags || []) {
        if (h) tSet.add(h.toLowerCase());
      }
    }
    if (tSet.size >= 2) {
      accTagSets.push({ username: a.username, name: a.name || "", followersCount: a.followersCount || 0, totalImpressions: a.totalImpressions || 0, set: tSet });
    }
  }
  const tagOverlapPairs = [];
  const maxTagJaccardByAcc = new Map();
  for (let i = 0; i < accTagSets.length; i++) {
    for (let j = i + 1; j < accTagSets.length; j++) {
      const A = accTagSets[i], B = accTagSets[j];
      let shared = [];
      for (const t of A.set) if (B.set.has(t)) shared.push(t);
      if (shared.length < 2) continue;
      const union = A.set.size + B.set.size - shared.length;
      const jac = union > 0 ? shared.length / union : 0;
      if (jac < 0.35) continue;
      const jacRound = Math.round(jac * 100) / 100;
      tagOverlapPairs.push({
        accountA: A.username,
        accountB: B.username,
        jaccard: jacRound,
        sharedCount: shared.length,
        sharedTags: shared.slice(0, 8),
        countA: A.set.size,
        countB: B.set.size,
        impA: A.totalImpressions,
        impB: B.totalImpressions,
      });
      const kA = A.username.toLowerCase(), kB = B.username.toLowerCase();
      maxTagJaccardByAcc.set(kA, Math.max(maxTagJaccardByAcc.get(kA) || 0, jacRound));
      maxTagJaccardByAcc.set(kB, Math.max(maxTagJaccardByAcc.get(kB) || 0, jacRound));
    }
  }
  tagOverlapPairs.sort((a, b) => b.jaccard - a.jaccard || b.sharedCount - a.sharedCount);
  const topTagOverlapPairs = tagOverlapPairs.slice(0, 60);

  // 11. Combined Group Scores (統合スコア: 業者クラスタ + 拡散網 + 使い回し疑い + タグ被り)
  const diffReposterSet = new Set(diffusionGroups.map(g => (g.reposterUsername || "").toLowerCase()));
  const diffTargetCount = new Map();
  for (const g of diffusionGroups) {
    for (const t of g.targets || []) {
      const tk = t.toLowerCase();
      diffTargetCount.set(tk, (diffTargetCount.get(tk) || 0) + 1);
    }
  }
  const maxPairByAcc = new Map();
  for (const pr of suspicionPairs) {
    const kA = (pr.accountA || "").toLowerCase(), kB = (pr.accountB || "").toLowerCase();
    maxPairByAcc.set(kA, Math.max(maxPairByAcc.get(kA) || 0, pr.score || 0));
    maxPairByAcc.set(kB, Math.max(maxPairByAcc.get(kB) || 0, pr.score || 0));
  }
  const opConfMap = new Map(operatorClusters.map(c => [c.id, c.confidence]));
  const combinedGroupScores = enrichedAccounts.map(a => {
    const k = a.username.toLowerCase();
    const reasons = [];
    let score = 0;
    if (a.operatorId) {
      const conf = opConfMap.get(a.operatorId) || "中";
      score += conf === "高" ? 45 : 30;
      reasons.push("業者クラスタ(" + conf + ")");
    }
    let diffusionRole = "なし";
    if (diffReposterSet.has(k)) {
      score += 25;
      diffusionRole = "拡散元";
      reasons.push("拡散元(RT網)");
    } else if ((diffTargetCount.get(k) || 0) >= 2) {
      score += 20;
      diffusionRole = "被拡散(" + diffTargetCount.get(k) + "垢)";
      reasons.push("複数垢から拡散");
    } else if ((diffTargetCount.get(k) || 0) === 1) {
      score += 10;
      diffusionRole = "被拡散(1垢)";
    }
    const mp = maxPairByAcc.get(k) || 0;
    if (mp > 0) {
      score += Math.round(mp * 0.35);
      reasons.push("同一運営疑い(" + mp + ")");
    }
    const mj = maxTagJaccardByAcc.get(k) || 0;
    if (mj >= 0.35) {
      score += Math.round(mj * 20);
      reasons.push("タグ被り(" + Math.round(mj * 100) + "%)");
    }
    return {
      username: a.username,
      name: a.name || "",
      followersCount: a.followersCount || 0,
      totalImpressions: a.totalImpressions || 0,
      postCount: a.postCount || 0,
      operatorId: a.operatorId || null,
      operatorName: a.operatorName || null,
      diffusionRole,
      maxPairScore: mp,
      maxTagJaccard: mj,
      combinedScore: Math.min(100, score),
      reasons,
    };
  }).filter(x => x.combinedScore >= 15)
    .sort((a, b) => b.combinedScore - a.combinedScore || b.totalImpressions - a.totalImpressions)
    .slice(0, 80);

  // 12. Operator Cluster vs Standalone Comparison (比較)
  function summarizeCohort(label, cohortAccs) {
    const uSet = new Set(cohortAccs.map(a => a.username.toLowerCase()));
    const cPosts = posts.filter(p => uSet.has((p.authorUsername || "").toLowerCase()));
    const imps = cPosts.map(p => p.impressions || 0);
    const ratios = cPosts.map(p => p.impPerFollower || 0).filter(x => x > 0);
    const buzzCount = cPosts.filter(p => p.isLowFollowerBuzz).length;
    const monetizedAccs = cohortAccs.filter(a => (Array.isArray(a.monetizationProof) && a.monetizationProof.length > 0) || (a.realDestinations || []).length > 0 || (a.funnel && a.funnel !== "なし")).length;
    const destMap = new Map();
    for (const p of cPosts) for (const d of p.realDestinations || []) destMap.set(d, (destMap.get(d) || 0) + 1);
    const topDests = [...destMap.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([dest, count]) => ({ dest, count }));
    return {
      label,
      accountCount: cohortAccs.length,
      postCount: cPosts.length,
      totalImpressions: imps.reduce((s, v) => s + v, 0),
      medianImpressions: Math.round(median(imps)),
      avgImpressions: cPosts.length ? Math.round(imps.reduce((s, v) => s + v, 0) / cPosts.length) : 0,
      medianImpPerFollower: Math.round(median(ratios) * 100) / 100,
      lowFollowerBuzzRate: cPosts.length ? Math.round((buzzCount / cPosts.length) * 1000) / 10 : 0,
      monetizationRate: cohortAccs.length ? Math.round((monetizedAccs / cohortAccs.length) * 1000) / 10 : 0,
      topDests,
    };
  }
  const operatorComparison = {
    clustered: summarizeCohort("業者クラスタ所属", enrichedAccounts.filter(a => Boolean(a.operatorId))),
    standalone: summarizeCohort("単独運用アカウント", enrichedAccounts.filter(a => !a.operatorId)),
  };

  const linkResolutionStats = {
    cachedTotalUrls: Object.keys(linkCache).length,
    resolvedExternalUrls: Object.values(linkCache).filter(e => !(e.destTypes || []).includes("X内部")).length,
    postsWithResolvedLinks: posts.filter(p => (p.resolvedLinks || []).length > 0).length,
    accountsWithResolvedLinks: enrichedAccounts.filter(a => (a.resolvedLinks || []).length > 0).length,
    tiktokLitePostsBefore: beforeTikTokLitePosts,
    tiktokLitePostsAfter: afterTikTokLitePosts,
    tiktokLiteAccounts: enrichedAccounts.filter(a => a.isTikTokLite || (a.realDestinations || []).includes("TikTok Lite")).length,
    operatorClusterCount: operatorClusters.length,
    operatorClusteredAccounts: enrichedAccounts.filter(a => a.operatorId).length,
    resolvedDestPostCounts,
  };

  return {
    ...rawData,
    syncedAt: nowIso,
    tags: enrichedTags,
    accounts: enrichedAccounts,
    posts,
    reposts,
    analytics: {
      baselineImpPerFollower: Math.round(baselineImpPerFollower * 100) / 100,
      velocityP75: Math.round(velP75 * 10) / 10,
      followUpPostCount: posts.filter(p => p.velocityMode === "follow").length,
      promotedTags,
      organicGrowthAccounts,
      newFastAccounts,
      regions: regionSummaries,
      diffusionGroups,
      suspicionPairs,
      operatorClusters,
      tagOverlapPairs: topTagOverlapPairs,
      combinedGroupScores,
      operatorComparison,
      linkResolutionStats,
      candidates: candidates.slice(0, 80),
      exclusions: {
        under21: rawData.exclusions?.under21 || [],
        dmSolicit: dmSolicitExclusions,
      },
      scoreChanges,
      regionalTagCount: (rawData.regionalTags || []).length,
      playbooks,
      heatmap,
      tierBenchmarks,
      tacticSummary,
      genreSummary: NK_GENRES.map(g => {
        const gAccs = enrichedAccounts.filter(a => a.genre === g);
        const gPosts = posts.filter(p => p.authorGenre === g);
        return {
          genre: g,
          accountCount: gAccs.length,
          postCount: gPosts.length,
          activeCount: gAccs.filter(a => a.status === "active").length,
          totalImpressions: gPosts.reduce((s, p) => s + (p.impressions || 0), 0),
          medianImpressions: Math.round(median(gPosts.map(p => p.impressions || 0))),
          medianVelocity: Math.round(median(gPosts.map(p => p.impressionsPerHour || 0)) * 10) / 10,
          medianImpPerFollower: Math.round(median(gPosts.map(p => p.impPerFollower || 0)) * 100) / 100,
        };
      }),
      charaSummary: NK_CHARAS.map(c => {
        const cAccs = enrichedAccounts.filter(a => a.chara === c);
        const cPosts = posts.filter(p => p.authorChara === c);
        return {
          chara: c,
          accountCount: cAccs.length,
          postCount: cPosts.length,
          medianImpressions: Math.round(median(cPosts.map(p => p.impressions || 0))),
          medianVelocity: Math.round(median(cPosts.map(p => p.impressionsPerHour || 0)) * 10) / 10,
          medianImpPerFollower: Math.round(median(cPosts.map(p => p.impPerFollower || 0)) * 100) / 100,
          maxImpressions: cPosts.length ? Math.max(...cPosts.map(p => p.impressions || 0)) : 0,
        };
      }),
      funnelTacticSummary: NK_FUNNELS.map(f => {
        const fAccs = enrichedAccounts.filter(a => (a.funnels || []).includes(f));
        const fPosts = posts.filter(p => (p.funnels || []).includes(f));
        return {
          funnel: f,
          accountCount: fAccs.length,
          postCount: fPosts.length,
          medianImpressions: Math.round(median(fPosts.map(p => p.impressions || 0))),
          medianVelocity: Math.round(median(fPosts.map(p => p.impressionsPerHour || 0)) * 10) / 10,
        };
      }),
      nkMeta: {
        genres: NK_GENRES,
        charas: NK_CHARAS,
        stages: NK_STAGES,
        funnels: NK_FUNNELS,
      },
    },
  };
}
