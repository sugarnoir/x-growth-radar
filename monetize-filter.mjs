import { applyPersistentExclusions } from "./persistent-exclusions.mjs";
// X Growth Radar — 「ちゃんとマネタイズしてるアカウントだけ」恒久フィルタ
// 判定材料: link-cache.json に解決済みの実遷移先（プロフ bioUrls / account.url / 各投稿の expandedUrls・本文URL・resolvedLinks）
//          ＋ リンク無しでも確認できるマネタイズ行動（PayPay乞食・有料垢/動画販売/下着販売 等）
// 使い方: merge-and-publish.mjs が resolve-links 実行後に enforceMonetizingOnly(hist, linkCache) を呼ぶ。

export function normalizeUrlForCache(raw) {
  if (!raw || typeof raw !== "string") return "";
  const cleaned = raw.trim().replace(/[.,;:!?。、）】」』'"<>]+$/, "");
  if (!/^https?:\/\//i.test(cleaned)) return "";
  try { const u = new URL(cleaned); u.hash = ""; return u.toString(); } catch { return ""; }
}

const URL_RE = /https?:\/\/[^\s\u3000"'<>()）\]】」』]+/g;
const X_HOST_RE = /^(?:www\.)?(?:x\.com|twitter\.com|t\.co|pic\.twitter\.com|pic\.x\.com|mobile\.twitter\.com)$/i;

// リンク解決で付与される確定マネタイズ分類
const STRONG_DESTS = ["TikTok Lite", "出会い系ASP", "FANZA・DMMアフィ", "MGS動画アフィ", "ファンサイト", "ランダムチャット", "メルレ・チャトレ", "ほしいものリスト"];

// 「その他LP」「リンク集」に分類されていても、実遷移先・リンク集の中身がマネタイズ先であるドメイン
const MONETIZE_DOMAIN_RE = /(?:^[\s\/.]|[\s\/.])(?:lite\.tiktok\.com|linkmisty\.com|myfans\.jp|candfans\.jp|fantia\.jp|onlyfans\.com|fansly\.com|patreon\.com|fans-video\.com|porvide\.com|fanbox\.cc|pls\.fans|adult\.contents\.fc2\.com|dmm\.co\.jp|dmm\.com|fanza|mgstage|pcmax|happymail|wakuwakumail|jmail|mintj\.com|deaiappnews\.com|matching-jp\.com|linematchapp\.com|livestartnow\.com|mode-extra\.com|prime-ever\.com|hyadain\.com|appollo\.jp|fam-ad\.com|twostrangers\.(?:social|so|pages\.dev)|futari-chat|darekato\.pengu|kosokoso-chat|jimotalk|lnk-to\.com|sns-card\.com|setlog\.cc|momentary\.link|bereal\.buzz|amaiamiam\.com|sparkasp\.jp|b-link\.co|fapxx\.net|share-link\.me|tips\.jp|brain-market|codoc\.jp|paypay\.me|kyash\.co|little-wishes|giftee\.(?:com|co)|ofuse\.me|skeb\.jp)(?:[\s\/:?#]|$)/i;

// LP タイトルで確認できるマネタイズ LP（匿名ビデオ通話・ランダムチャット等）
const MONETIZE_TITLE_RE = /(?:ランダムチャット|ランチャ|匿名チャット|匿名通話|だれかとチャット|ビデオ通話|見せあい|見せ合い|TikTok\s*Lite|FANZA|MGS動画|myfans|CandFans|Fantia|OnlyFans|出会い系|ハッピーメール|PCMAX|メルレ|チャトレ|メールレディ|チャットレディ|おなライブ|ほしい物リスト|ほしいものリスト)/i;

// アダルト／出会い系 ASP の計測ドメイン・パラメータ（楽天/Amazon物販アフィ・adjust等の一般計測は含めない）
const AFF_HOST_RE = /(?:px\.a8\.net|accesstrade\.ne\.jp|afi-b\.com|rentracks|felmat\.net|fam-ad\.com|sparkasp\.jp|appollo\.jp|b-link\.co)/i;
const AFF_PARAM_RE = /[?&#](?:af_id|aff_id|afl|acd|adcode|a8mat)=/i;

// LINE誘導を採用する界隈（裏垢・大人系）の手掛かり
const NICHE_RE = /(?:裏垢|裏アカ|うらあか|ネカマ|セフレ|オフパコ|オナ|えち|エチ|エロ|セクシー|人妻|熟女|メルレ|チャトレ|出会い|通話|見せ合|下着|おっぱい|まんこ|M男|ドM|ドS|エッチ|🔞|セックス|nsfw|ファンクラブ|ファンサイト|myfans|fantia|candfans|ほしい物|欲しいもの|paypay|貢)/i;
// 企業・番組・投資・店舗公式などの LINE（ターゲット外）
const OFFNICHE_LINE_RE = /(?:store\.line\.me|stickershop|themeshop|social-plugins\.line\.me|lpro-chat\.com|tainew\.com|oshireq\.com)/i;
const OFFNICHE_ACCOUNT_RE = /(?:FX|ドル円|為替|エントリー|投資|資産\d|トレーダー|ニュース|速報|公式サイト|番組|オーディション|推しリク|求人|採用|軽貨物|不動産|営業代行|まとめブログ|情報まとめ)/i;

// リンク無しでも確認できるマネタイズ
const PAYPAY_BEG_RE = /(?:paypay\s*(?:乞食|ください|下さい|欲しい|ほしい)|ＰａｙＰａｙ\s*(?:乞食|ください)|アマギフ\s*(?:ください|欲しい|乞食))/i;
const PAID_SALES_RE = /(?:有料垢|ゆーりょー垢|ゆうりょう垢|有料アカウント|(?:動画|写真|画像|下着|パンティ|ぱんつ|私物)販売|(?:下着|パンツ|パンティ|私物)売り(?:ます|子)|使用済み(?:下着|パンツ)|販売してます)/i;
const BUYER_RE = /(?:買います|買取|買い取り|購入します|買取します)/i;
const PAID_SERVICE_RE = /\d[\d,]*\s*円で[^\n]{0,20}(?:してあげる|見せ|調教|ビデオ|通話|動画)/;
const REFERRAL_RE = /(?:紹介コード|招待コード)/;
const RANCHA_LINK_TEXT_RE = /(?:(?:ランダムチャット|ランチャ)[^\n]{0,30}(?:アプリ|サイト|見つけ|共有|作りました)|(?:匿名|ランダム)チャットで見せ合い)/i;

function entryStrings(e) {
  return [e.finalUrl, ...(e.chain || []), ...(e.outboundDomains || []), ...((e.outboundSample || []).map(o => o && o.url)), e.finalDomain].filter(Boolean).join(" ");
}

function isXInternal(e) {
  const d = e.destTypes || [];
  return d.length === 1 && d[0] === "X内部";
}

// 1リンクの実遷移先を判定。マネタイズなら理由ラベル、LINE誘導なら "LINE誘導"、それ以外は null
export function classifyEntry(e) {
  if (!e || isXInternal(e)) return null;
  const d = e.destTypes || [];
  const s = entryStrings(e);
  const title = e.title || "";
  if (e.isTikTokLite || d.includes("TikTok Lite")) return "TikTok Lite";
  for (const x of STRONG_DESTS) if (d.includes(x)) return x;
  if (/note\.com\/[^\/\s]+\/membership/i.test(s)) return "有料コンテンツ";
  if (MONETIZE_DOMAIN_RE.test(" " + s)) return "マネタイズLP";
  if ((d.includes("その他LP") || d.includes("リンク集")) && MONETIZE_TITLE_RE.test(title)) return "マネタイズLP";
  if (AFF_HOST_RE.test(s) || AFF_PARAM_RE.test(s)) return "アフィリンク";
  if (d.includes("LINE誘導")) return "LINE誘導";
  return null;
}

export function collectAccountUrls(acc, accPosts) {
  const urls = new Set();
  const add = (u) => { const n = normalizeUrlForCache(u); if (n) urls.add(n); };
  for (const u of acc?.bioUrls || []) add(u);
  add(acc?.url);
  for (const m of (acc?.description || "").match(URL_RE) || []) add(m);
  for (const l of acc?.resolvedLinks || []) add(l.sourceUrl);
  for (const p of accPosts || []) {
    for (const u of p.expandedUrls || []) add(u);
    for (const m of (p.text || "").match(URL_RE) || []) add(m);
    for (const l of p.resolvedLinks || []) add(l.sourceUrl);
  }
  return [...urls];
}

/**
 * アカウントが実際にマネタイズしているかを、解決済みリンク先とテキスト根拠で判定する。
 * @returns {{ok: boolean, reasons: string[]}}
 */
export function isMonetizingAccount(acc, accPosts, linkCache) {
  const cache = linkCache || {};
  const urls = collectAccountUrls(acc, accPosts);
  const bio = (acc?.name || "") + "\n" + (acc?.description || "");
  const text = [bio, ...(accPosts || []).flatMap(p => [p.text || "", (p.hashtags || []).join(" ")])].join("\n");
  const reasons = [];
  let sawLine = false;
  let hasExternalLink = false;
  const lineEntries = [];
  for (const u of urls) {
    let host = ""; try { host = new URL(u).hostname; } catch {}
    const e = cache[u];
    if (!X_HOST_RE.test(host) || (e && !isXInternal(e))) hasExternalLink = true;
    const r = classifyEntry(e);
    if (r === "LINE誘導") { sawLine = true; lineEntries.push(e); continue; }
    if (r) { reasons.push(r); continue; }
    if (!e && !X_HOST_RE.test(host)) {
      if (/lite\.tiktok\.com/i.test(u)) reasons.push("TikTok Lite");
      else if (MONETIZE_DOMAIN_RE.test(" " + u + " ")) reasons.push("マネタイズLP");
      else if (/amazon\.(?:co\.jp|jp)\/(?:hz\/wishlist|gp\/registry)/i.test(u)) reasons.push("ほしいものリスト");
    }
  }
  if (sawLine && !reasons.length) {
    const lineStr = lineEntries.map(e => entryStrings(e) + " " + (e.title || "")).join(" ");
    if (NICHE_RE.test(text) && !OFFNICHE_LINE_RE.test(lineStr) && !OFFNICHE_ACCOUNT_RE.test(bio)) reasons.push("LINE誘導");
  }
  if (!reasons.length) {
    if (PAYPAY_BEG_RE.test(text)) reasons.push("PayPay乞食");
    else if (PAID_SALES_RE.test(text) && !OFFNICHE_ACCOUNT_RE.test(bio) && (!BUYER_RE.test(text) || /メニュー/.test(text))) reasons.push("有料販売");
    else if (PAID_SERVICE_RE.test(text)) reasons.push("有料販売");
    else if (REFERRAL_RE.test(text) && /(?:メルレ|チャトレ|ライブ|アプリ)/.test(text)) reasons.push("メルレ・チャトレ");
    else if (hasExternalLink && RANCHA_LINK_TEXT_RE.test(text)) reasons.push("ランダムチャット");
  }
  // アフィリンクのみの根拠で、アカウント自体がターゲット外（FX・ビジネス等）なら除外
  if (reasons.length && reasons.every(r => r === "アフィリンク") && OFFNICHE_ACCOUNT_RE.test(bio)) {
    return { ok: false, reasons: [] };
  }
  return { ok: reasons.length > 0, reasons: [...new Set(reasons)] };
}

/**
 * マネタイズしていないアカウントと、その投稿・孤立したリポストを履歴から除去する。
 * 拡散専用（投稿なしのリポスト役）は、マネタイズ確認済みアカウントの投稿を実際に RT している場合のみ残す。
 */
export function enforceMonetizingOnly(hist, linkCache) {
  applyPersistentExclusions(hist, linkCache || {}, { persist:true });
  const stats = {
    removedNonMonetizingAccounts: 0,
    removedNonMonetizingPosts: 0,
    keptDiffusionAccounts: 0,
    removedOrphanPosts: 0,
    keptAccounts: 0,
    keptPosts: 0,
  };
  const postsBy = new Map();
  for (const p of hist.posts || []) {
    const k = (p.authorUsername || "").toLowerCase();
    if (!postsBy.has(k)) postsBy.set(k, []);
    postsBy.get(k).push(p);
  }
  const accMap = new Map((hist.accounts || []).map(a => [(a.username || "").toLowerCase(), a]));
  const monetizing = new Set();
  const proof = new Map();
  for (const [k, a] of accMap) {
    const r = isMonetizingAccount(a, postsBy.get(k) || [], linkCache);
    if (r.ok) { monetizing.add(k); proof.set(k, r.reasons); }
  }

  // 投稿の作者アカウント情報が無い投稿: 投稿自体のリンクで判定（根拠が無ければ除外）
  // 作者のアカウント情報が無い投稿は、プロフ導線を検証できないため除外する
  const orphanAuthorsKeep = new Set();

  const beforePosts = (hist.posts || []).length;
  hist.posts = (hist.posts || []).filter(p => {
    const k = (p.authorUsername || "").toLowerCase();
    if (monetizing.has(k) || orphanAuthorsKeep.has(k)) return true;
    if (!accMap.has(k)) stats.removedOrphanPosts++;
    return false;
  });
  stats.removedNonMonetizingPosts = beforePosts - hist.posts.length;

  const keptPostIds = new Set(hist.posts.map(p => p.xPostId));
  const postById = new Map(hist.posts.map(p => [p.xPostId, p]));
  hist.reposts = (hist.reposts || []).filter(r => keptPostIds.has(r.xPostId));

  // 拡散専用: 残った（マネタイズ垢の）投稿を RT しているアカウントのみ残す
  const diffusionKeep = new Set();
  for (const r of hist.reposts) {
    const rk = (r.reposterUsername || "").toLowerCase();
    const target = postById.get(r.xPostId);
    if (!target) continue;
    if (monetizing.has((target.authorUsername || "").toLowerCase())) diffusionKeep.add(rk);
  }

  const beforeAcc = (hist.accounts || []).length;
  const kept = [];
  for (const a of hist.accounts || []) {
    const k = (a.username || "").toLowerCase();
    if (monetizing.has(k)) {
      a.monetizationProof = proof.get(k);
      kept.push(a);
    } else if (!(postsBy.get(k) || []).length && diffusionKeep.has(k)) {
      a.monetizationProof = ["拡散専用(マネタイズ垢の投稿をRT)"];
      kept.push(a);
      stats.keptDiffusionAccounts++;
    }
  }
  hist.accounts = kept;
  stats.removedNonMonetizingAccounts = beforeAcc - kept.length;

  const keptAccSet = new Set(hist.accounts.map(a => (a.username || "").toLowerCase()));
  hist.reposts = hist.reposts.filter(r => {
    const rk = (r.reposterUsername || "").toLowerCase();
    return keptAccSet.has(rk) || !accMap.has(rk);
  });

  stats.keptAccounts = hist.accounts.length;
  stats.keptPosts = hist.posts.length;
  hist.monetizationFilter = { lastRunAt: new Date().toISOString(), ...stats };
  return stats;
}
