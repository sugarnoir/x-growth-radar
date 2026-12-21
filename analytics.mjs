// X Growth Radar — nk-dash 互換スコア・分析エンジン (pure ESM)

export const MINOR_RE = /(?:高校生|中学生|小学生|高[1-3１-３]|中[1-3１-３]|(?:^|[^a-zA-Z0-9])(?:[LF]?JK[1-3]?|JC[1-3]?|DK[1-3]?|JS|U18|u18|U20|u20)(?:[^a-zA-Z0-9]|$)|(?:1[0-9]|20)\s*(?:歳|才|yo)|(?:1[0-9]|20)歳|未成年|０[6-9]line|0[6-9]line|0[6-9]年(?:生|まれ)|200[6-9]年|201[0-9]年|現役JK|女子高生|男子高生|専門学生1年|大学1年|18↑|19↓|20↓)/i;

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

export function computeAnalytics(rawData) {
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

    const impPerFollower = Math.round((imp / followers) * 100) / 100;
    const engTotal = likes + rts + replies + bookmarks + quotes;
    const engagementRate = imp > 0 ? Math.round((engTotal / imp) * 1000) / 10 : 0;
    const hourJst = jstHour(p.createdAt || nowIso);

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

    return {
      ...p,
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

    // Automation suspicion (0-100 across 7 patterns)
    let autoScore = 0;
    const autoReasons = [];
    if (ap.length >= 2) {
      // 1. Fixed minute/hour
      const mins = ap.map(p => jstMinute(p.createdAt));
      const sameMin = mins.filter(m => Math.abs(m - mins[0]) <= 1).length;
      if (sameMin >= 2 && sameMin === ap.length) { autoScore += 20; autoReasons.push("固定分投稿"); }
      // 2. Constant interval
      if (ap.length >= 3) {
        const gaps = [];
        for (let i = 1; i < ap.length; i++) gaps.push((new Date(ap[i].createdAt) - new Date(ap[i - 1].createdAt)) / 60000);
        const avgGap = gaps.reduce((a, b) => a + b, 0) / gaps.length;
        const maxDev = Math.max(...gaps.map(g => Math.abs(g - avgGap)));
        if (avgGap >= 5 && maxDev <= avgGap * 0.15) { autoScore += 20; autoReasons.push("等間隔投稿"); }
      }
      // 3. Template text
      const norms = ap.map(p => trigrams(normalizeTextForSim(p.text)));
      let highSim = 0;
      for (let i = 1; i < norms.length; i++) if (jaccard(norms[0], norms[i]) >= 0.65) highSim++;
      if (highSim >= 1) { autoScore += 22; autoReasons.push("定型文連投"); }
      // 4. Identical tag set
      const tagSets = ap.map(p => [...(p.hashtags || [])].map(h => h.toLowerCase()).sort().join("|")).filter(Boolean);
      if (tagSets.length >= 2 && new Set(tagSets).size === 1) { autoScore += 18; autoReasons.push("同一タグセット"); }
      // 5. 24h activity
      const hours = ap.map(p => p.hourJst);
      if (hours.some(h => h >= 2 && h <= 5) && hours.some(h => h >= 10 && h <= 17)) { autoScore += 12; autoReasons.push("24時間稼働"); }
    }
    // 6. High volume
    const accAgeDays = acc.createdAt ? Math.max((nowMs - new Date(acc.createdAt).getTime()) / 86400000, 1) : 365;
    const tweetsPerDay = (acc.tweetCount || 0) / accAgeDays;
    if (tweetsPerDay >= 25 || ap.length >= 5) { autoScore += 18; autoReasons.push("高頻度投稿"); }
    // 7. Simultaneous posting group
    if (simultaneousUsers.has(k)) { autoScore += 15; autoReasons.push("同時刻投稿一致"); }
    autoScore = Math.min(100, autoScore);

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

    return {
      ...acc,
      status,
      funnel,
      autoScore,
      autoFlagged: autoScore >= 40,
      autoReasons,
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
      candidates: candidates.slice(0, 80),
      exclusions: {
        under21: rawData.exclusions?.under21 || [],
        dmSolicit: dmSolicitExclusions,
      },
      scoreChanges,
      regionalTagCount: (rawData.regionalTags || []).length,
    },
  };
}
