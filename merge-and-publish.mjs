#!/usr/bin/env node
// X Growth Radar — 履歴統合・品質フィルタ・スコア再計算・公開スクリプト
// 使い方:
//   node merge-and-publish.mjs --seed-batches               (初回: live.json + raw-batch-a/b から history.json を構築)
//   node merge-and-publish.mjs --merge <delta.json>         (通常/2時間追従: 新規JSONを history.json にマージ)
//   node merge-and-publish.mjs --recompute                  (既存 history.json からフィルタ適用＆スコア再計算)
// オプション: --no-push (ビルド・公開せず live.json のみ出力) / --skip-links
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { computeAnalytics, MINOR_RE } from "./analytics.mjs";
import { runResolveLinks } from "./resolve-links.mjs";
import { enforceMonetizingOnly } from "./monetize-filter.mjs";
import { applyPersistentExclusions } from "./persistent-exclusions.mjs";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = "/workspace/x-growth-radar-data";
const HISTORY_PATH = path.join(DATA_DIR, "history.json");
const LIVE_PATH = "/workspace/x-growth-radar-live.json";

fs.mkdirSync(DATA_DIR, { recursive: true });

const args = process.argv.slice(2);
const noPush = args.includes("--no-push");
const skipLinks = args.includes("--skip-links");
const seedBatches = args.includes("--seed-batches");
const recomputeOnly = args.includes("--recompute");
const mergeIdx = args.indexOf("--merge");
const mergePath = mergeIdx >= 0 ? args[mergeIdx + 1] : null;

// === Permanent Quality Filters ===
// 1. Under-21 / Minor exclusion (intact)
export function isMinor(s) {
  return Boolean(s && MINOR_RE.test(s));
}

// 2. Strict 裏垢男子 / Male-Side Exclusion (preserves female-persona / ネカマ / ニューハーフ / 男の娘・女装)
export const FEMALE_PERSONA_RE = /(?:裏垢女子|裏アカ女子|ネカマ|ニューハーフ|男の娘|女装|お姉さん|人妻|熟女|♀|メルレ|チャトレ|メールレディ|チャットレディ|ギャル|地雷系女子|病み垢女子|メンヘラ女子|マン凸|まん凸|巨乳|爆乳|貧乳|ちっぱい|おっぱい|女子大生|ナース|主婦|ママ垢|シンママ|シングルマザー|彼氏募集|おまんこ|まんこ)/i;

export const MALE_SIDE_RE = /(?:裏垢男子|裏アカ男子|裏垢男|裏アカ男|病み垢男子|病みアカ男子|男垢|イケメン裏垢|筋肉裏垢|パパ活男子|セフレ募集男|チン凸送ります|ちん凸送ります|チン凸します|ちん凸します|チン添え|ちん添え|射精動画|女の子以外送らん|女性限定で送|♂|男性です|男です|(?:20|30|40|50)代\s*(?:男|男性|♂)|ゲイ垢|バイ男子|既婚男|社会人男|大学生男|彼女募集中|彼女募集)/i;

export const MALE_TAG_RE = /(?:#裏垢男子|#裏アカ男子|#裏垢男|#裏アカ男|#男垢|#イケメン裏垢|#筋肉裏垢|#病み垢男子|#病みアカ男子|#チン凸|#ちん凸|#彼女募集中|#彼女募集)/i;

const MALE_POST_EXPLICIT_RE = /(?:#裏垢男子(?![と])|#裏アカ男子(?![と])|#裏垢男(?![子])|#男垢|#イケメン裏垢|#筋肉裏垢|#病み垢男子|#病みアカ男子|チン凸送ります|ちん凸送ります|チン凸します|ちん凸します|チン添え|ちん添え|射精動画|おちんちん|ちんぽ|チンポ|肉棒|デカチン|太め.{0,4}ちん|出してる動画|びゅびゅ.{0,6}出し|ザーメン|(?:俺|僕)の(?:ちん|チン|息子))/i;

export function isMaleSideTag(tagName) {
  return Boolean(tagName && MALE_TAG_RE.test(tagName));
}

export function isFemalePersonaAccount(a) {
  if (!a) return false;
  return FEMALE_PERSONA_RE.test(`${a.name || ""} ${a.description || ""}`);
}

export function isMaleSideAccount(a) {
  if (!a) return false;
  const txt = `${a.name || ""} ${a.description || ""}`;
  if (/(?:裏垢男子|裏アカ男子|病み垢男子|病みアカ男子|男垢|イケメン裏垢|筋肉裏垢|パパ活男子|セフレ募集男|チン凸送ります|ちん凸送ります|射精動画)/i.test(txt)) {
    return true;
  }
  if (MALE_SIDE_RE.test(txt) && !FEMALE_PERSONA_RE.test(txt)) {
    return true;
  }
  return false;
}

export function isMaleSidePost(p, a) {
  if (isMaleSideAccount(a)) return true;
  const full = `${p.text || ""} ${(p.hashtags || []).join(" ")} ${p.sourceTag || ""}`;
  const fp = isFemalePersonaAccount(a) || /(?:#裏垢女子|#裏アカ女子|#マン凸|#まん凸)/i.test(full);
  if (MALE_POST_EXPLICIT_RE.test(full)) {
    if (/(?:#裏垢男子(?![と])|#裏アカ男子(?![と])|#男垢|#病み垢男子|射精動画|チン添え|ちん添え|チン凸送ります|ちん凸送ります|出してる動画|びゅびゅ)/i.test(full)) {
      return true;
    }
    if (!fp) return true;
  }
  if (/(?:#裏垢男子と繋がりたい|#裏垢男子とつながりたい|#裏アカ男子と繋がりたい|#病み垢男子と繋がりたい)/i.test(full) && !fp) {
    return true;
  }
  if (/(?:#ちん凸|#チン凸)/i.test(full) && !fp) return true;
  if (/(?:#ちん凸|#チン凸)/i.test(full) && /(?:送る|送ります|見たい|見て欲し|見てほし|出してる|射精|お姉さんに)/i.test(full)) {
    return true;
  }
  return false;
}

// 3. Genuine Growth Filter (「ちゃんと伸びてるやつだけ」)
export function isGrowingPost(p, a) {
  const imp = Number(p?.impressions || 0);
  const likes = Number(p?.likes || 0);
  const bms = Number(p?.bookmarks || 0);
  const rts = Number(p?.retweets || 0);
  const fol = Number(a?.followersCount || 0);
  const impPerFollower = fol > 0 ? imp / fol : (imp >= 500 ? 10 : 0);
  if (imp >= 1000) return true;
  if (imp >= 500 && (likes >= 15 || bms >= 5 || rts >= 5 || impPerFollower >= 5)) return true;
  return false;
}

// 4. Off-topic Business / Political / Disaster / TV News Exclusion
export const OFF_TOPIC_NEWS_RE = /(?:報道制作部|放送局|災害火災|消防車|出動情報|交通情報|ホリエモン|REAL VALUE|新経済エンタメ|溝口勇児|起業家記録|オンラインスクール|生徒数\d+名|ニュース速報|政治ニュース|時事ニュース|株価速報|自治体公式|市役所公式|県庁公式|気象庁|地震速報|緊急地震速報|政党公式|衆議院議員|参議院議員)/i;

export const ON_TOPIC_DOMAIN_RE = /(?:裏垢女子|裏アカ女子|ネカマ|ニューハーフ|男の娘|女装|お姉さん|人妻|熟女|メルレ|チャトレ|メールレディ|チャットレディ|自撮り界隈|地雷系女子|病み垢|メンヘラ|TikTok\s*Lite|lite\.tiktok\.com|tiktok\.com\/t\/|ランダムチャット|ランチャ|lnk-to\.com|hoot\.ne\.jp|twostrangers|mgstage\.com|al\.dmm\.co\.jp|myfans\.jp|candfans\.jp|fantia\.jp|linkmisty\.com|setlog\.cc|echi\.casa|momentary\.link|livestartnow\.com|b-short\.link|fans-video\.com|ほしい物リスト|欲しいものリスト|PayPay乞食|貢いで|アマギフ|ハッピーメール|ワクワクメール|PCMAX|アダアフィ|抜ける動画)/i;

export function isOffTopicAccount(a) {
  if (!a) return false;
  const txt = `${a.username || ""} ${a.name || ""} ${a.description || ""} ${(a.bioUrls || []).join(" ")}`;
  if (!OFF_TOPIC_NEWS_RE.test(txt)) return false;
  if (FEMALE_PERSONA_RE.test(txt) || ON_TOPIC_DOMAIN_RE.test(txt)) return false;
  return true;
}

export function isOffTopicPost(p, a) {
  if (isOffTopicAccount(a)) return true;
  const txt = `${p?.text || ""} ${(p?.expandedUrls || []).join(" ")}`;
  if (!OFF_TOPIC_NEWS_RE.test(txt)) return false;
  if (FEMALE_PERSONA_RE.test(txt) || ON_TOPIC_DOMAIN_RE.test(txt)) return false;
  return true;
}


function loadHistory() {
  if (fs.existsSync(HISTORY_PATH)) {
    return JSON.parse(fs.readFileSync(HISTORY_PATH, "utf8"));
  }
  return {
    version: 2,
    syncedAt: new Date().toISOString(),
    tags: [],
    regionalTags: [],
    accounts: [],
    posts: [],
    reposts: [],
    exclusions: { under21: [] },
    tagScoreHistory: [],
    runs: [],
  };
}

function enforcePermanentFilters(hist) {
  const stats = {
    removedMaleTags: 0,
    removedMaleAccounts: 0,
    removedMalePosts: 0,
    removedLowImpPosts: 0,
    removedOffTopicAccounts: 0,
    removedOffTopicPosts: 0,
    prunedZeroPostAccounts: 0,
  };

  // 1. Remove male-side monitored tags
  const beforeTags = (hist.tags || []).length;
  hist.tags = (hist.tags || []).filter(t => !isMaleSideTag(t?.name));
  stats.removedMaleTags += beforeTags - hist.tags.length;

  const beforeRTags = (hist.regionalTags || []).length;
  hist.regionalTags = (hist.regionalTags || []).filter(t => !isMaleSideTag(t?.name));
  stats.removedMaleTags += beforeRTags - hist.regionalTags.length;

  // 2. Build account map & remove male-side / minor accounts
  const rawAccMap = new Map((hist.accounts || []).map(a => [a.username.toLowerCase(), a]));
  const maleAccSet = new Set();
  const offTopicAccSet = new Set();
  const minorAccSet = new Set();
  if (!hist.exclusions || typeof hist.exclusions !== "object") hist.exclusions = { under21: [] };
  if (!Array.isArray(hist.exclusions.under21)) hist.exclusions.under21 = [];
  const exMap = new Map(hist.exclusions.under21.map(e => [String(e.username || "").toLowerCase(), e]));
  const markMinor = (username, tag) => {
    if (!username) return;
    const key = username.toLowerCase();
    minorAccSet.add(key);
    if (!exMap.has(key)) {
      exMap.set(key, { username, reason: "21歳未満/未成年疑い", tag: tag || "", detectedAt: new Date().toISOString() });
    }
  };
  for (const [k, a] of rawAccMap.entries()) {
    if (exMap.has(k) || isMinor(a.description) || isMinor(a.name)) {
      markMinor(a.username, "");
      rawAccMap.delete(k);
      continue;
    }
    if (isMaleSideAccount(a)) {
      maleAccSet.add(k);
      rawAccMap.delete(k);
      stats.removedMaleAccounts++;
    } else if (isOffTopicAccount(a)) {
      offTopicAccSet.add(k);
      rawAccMap.delete(k);
      stats.removedOffTopicAccounts++;
    }
  }

  // 3. Filter posts: remove male-side posts AND low-impression dead noise
  const keptPosts = [];
  for (const p of hist.posts || []) {
    const uKey = (p.authorUsername || "").toLowerCase();
    const acc = rawAccMap.get(uKey);
    if (minorAccSet.has(uKey) || exMap.has(uKey) || isMinor(p.text)) {
      markMinor(p.authorUsername, p.sourceTag || "");
      continue;
    }
    if (maleAccSet.has(uKey) || isMaleSidePost(p, acc)) {
      stats.removedMalePosts++;
      continue;
    }
    if (offTopicAccSet.has(uKey) || isOffTopicPost(p, acc)) {
      stats.removedOffTopicPosts++;
      continue;
    }
    if (!isGrowingPost(p, acc)) {
      stats.removedLowImpPosts++;
      continue;
    }
    // Strip male-side bait tags from post.hashtags if any survived on a female-persona post
    if (Array.isArray(p.hashtags)) {
      p.hashtags = p.hashtags.filter(h => !isMaleSideTag(h));
    }
    keptPosts.push(p);
  }
  hist.posts = keptPosts;

  // 4. Filter reposts to kept posts & non-male accounts
  const keptPostIds = new Set(hist.posts.map(p => p.xPostId));
  hist.reposts = (hist.reposts || []).filter(r => {
    const rk = (r.reposterUsername || "").toLowerCase();
    return keptPostIds.has(r.xPostId) && !maleAccSet.has(rk) && !minorAccSet.has(rk) && !exMap.has(rk);
  });

  // 5. Drop accounts with 0 qualifying posts (unless active RT-ring member for a qualifying post)
  const activePostAuthors = new Set(hist.posts.map(p => (p.authorUsername || "").toLowerCase()));
  const activeRingMembers = new Set(hist.reposts.map(r => (r.reposterUsername || "").toLowerCase()));
  const finalAccounts = [];
  for (const [k, a] of rawAccMap.entries()) {
    if (activePostAuthors.has(k) || activeRingMembers.has(k)) {
      finalAccounts.push(a);
    } else {
      stats.prunedZeroPostAccounts++;
    }
  }
  hist.accounts = finalAccounts.filter(a => !minorAccSet.has((a.username || "").toLowerCase()) && !exMap.has((a.username || "").toLowerCase()));
  hist.exclusions.under21 = [...exMap.values()];
  stats.removedMinorAccounts = minorAccSet.size;
  return stats;
}

function mergeIntoHistory(hist, delta, runKind = "sync") {
  const ts = delta.ts || delta.syncedAt || new Date().toISOString();

  // Merge tags (core monitored, exclude male-side tags)
  const tagMap = new Map((hist.tags || []).filter(t => !isMaleSideTag(t?.name)).map(t => [t.name.toLowerCase(), t]));
  for (const t of delta.tags || []) {
    if (!t || !t.name || isMaleSideTag(t.name)) continue;
    const k = t.name.toLowerCase();
    const prev = tagMap.get(k);
    tagMap.set(k, {
      ...(prev || {}),
      ...t,
      counts7d: t.counts7d || prev?.counts7d || 0,
      dailyCounts: (t.dailyCounts && t.dailyCounts.length) ? t.dailyCounts : (prev?.dailyCounts || []),
    });
  }
  hist.tags = [...tagMap.values()];

  // Merge regionalTags (exclude male-side tags)
  const rTagMap = new Map((hist.regionalTags || []).filter(t => !isMaleSideTag(t?.name)).map(t => [t.name.toLowerCase(), t]));
  for (const rt of delta.regionalTags || []) {
    if (!rt || !rt.name || isMaleSideTag(rt.name)) continue;
    rTagMap.set(rt.name.toLowerCase(), { ...(rTagMap.get(rt.name.toLowerCase()) || {}), ...rt });
  }
  hist.regionalTags = [...rTagMap.values()];

  // Merge under-21 exclusions (dedup by username, never store their posts)
  const exMap = new Map(((hist.exclusions && hist.exclusions.under21) || []).map(e => [e.username.toLowerCase(), e]));
  for (const e of [...(delta.excludedMinors || []), ...(delta.regionalExcluded || []), ...((delta.exclusions && delta.exclusions.under21) || [])]) {
    if (!e || !e.username) continue;
    exMap.set(e.username.toLowerCase(), {
      username: e.username,
      reason: e.reason || "21歳未満/未成年疑い",
      tag: e.tag || "",
      detectedAt: e.detectedAt || ts,
    });
  }

  // Merge accounts (filter out minors & male-side)
  const accMap = new Map((hist.accounts || []).map(a => [a.username.toLowerCase(), a]));
  for (const a of [...(delta.accounts || []), ...(delta.regionalAccounts || [])]) {
    if (!a || !a.username) continue;
    if (isMinor(a.description) || isMinor(a.name)) {
      exMap.set(a.username.toLowerCase(), { username: a.username, reason: "21歳未満/未成年疑い", tag: "", detectedAt: ts });
      accMap.delete(a.username.toLowerCase());
      continue;
    }
    if (isMaleSideAccount(a) || isOffTopicAccount(a)) {
      accMap.delete(a.username.toLowerCase());
      continue;
    }
    const k = a.username.toLowerCase();
    const prev = accMap.get(k);
    accMap.set(k, {
      ...(prev || {}),
      ...a,
      bioUrls: [...new Set([...(prev?.bioUrls || []), ...(a.bioUrls || [])])],
    });
  }
  hist.accounts = [...accMap.values()].filter(a => !exMap.has(a.username.toLowerCase()));

  // Merge posts with snapshot history (filter out minors, male-side & low-imp)
  const postMap = new Map((hist.posts || []).map(p => [p.xPostId, p]));
  for (const p of [...(delta.posts || []), ...(delta.regionalPosts || [])]) {
    if (!p || !p.xPostId) continue;
    const uKey = (p.authorUsername || "").toLowerCase();
    if (exMap.has(uKey) || isMinor(p.text)) {
      if (p.authorUsername) exMap.set(uKey, { username: p.authorUsername, reason: "21歳未満/未成年疑い", tag: p.sourceTag || "", detectedAt: ts });
      postMap.delete(p.xPostId);
      continue;
    }
    const acc = accMap.get(uKey);
    if (isMaleSidePost(p, acc) || isOffTopicPost(p, acc)) {
      postMap.delete(p.xPostId);
      continue;
    }
    const prev = postMap.get(p.xPostId);
    const snap = p.snapshot || {
      ts,
      impressions: p.impressions ?? 0,
      likes: p.likes ?? 0,
      retweets: p.retweets ?? 0,
      replies: p.replies ?? 0,
      bookmarks: p.bookmarks ?? 0,
      quotes: p.quotes ?? 0,
    };
    const prevSnaps = prev?.snapshots || (prev ? [{
      ts: prev.observedAt || hist.syncedAt || ts,
      impressions: prev.impressions ?? 0,
      likes: prev.likes ?? 0,
      retweets: prev.retweets ?? 0,
      replies: prev.replies ?? 0,
      bookmarks: prev.bookmarks ?? 0,
      quotes: prev.quotes ?? 0,
    }] : []);
    const mergedSnaps = [...prevSnaps];
    if (!mergedSnaps.some(s => Math.abs(new Date(s.ts) - new Date(snap.ts)) < 60000)) mergedSnaps.push(snap);
    const trimmedSnaps = mergedSnaps.slice(-24);

    const mergedPost = {
      ...(prev || {}),
      ...p,
      hashtags: [...new Set([...(prev?.hashtags || []), ...(p.hashtags || [])])].filter(h => !isMaleSideTag(h)),
      expandedUrls: [...new Set([...(prev?.expandedUrls || []), ...(p.expandedUrls || [])])],
      mediaKey: p.mediaKey || prev?.mediaKey || null,
      mediaType: p.mediaType || prev?.mediaType || null,
      region: p.region || prev?.region || null,
      prefecture: p.prefecture || prev?.prefecture || null,
      snapshots: trimmedSnaps,
    };
    if (!isGrowingPost(mergedPost, acc)) {
      postMap.delete(p.xPostId);
      continue;
    }
    postMap.set(p.xPostId, mergedPost);
  }

  // Apply followUpSnapshots (2-hour velocity follow-up)
  if (delta.followUpSnapshots) {
    const fTs = delta.followUpTs || ts;
    for (const [postId, snap] of Object.entries(delta.followUpSnapshots)) {
      const p = postMap.get(postId);
      if (!p) continue;
      const snaps = Array.isArray(p.snapshots) ? [...p.snapshots] : [{
        ts: p.observedAt || hist.syncedAt || p.createdAt,
        impressions: p.impressions ?? 0,
        likes: p.likes ?? 0,
        retweets: p.retweets ?? 0,
        replies: p.replies ?? 0,
        bookmarks: p.bookmarks ?? 0,
        quotes: p.quotes ?? 0,
      }];
      if (!snaps.some(s => Math.abs(new Date(s.ts) - new Date(snap.ts || fTs)) < 60000)) {
        snaps.push({
          ts: snap.ts || fTs,
          impressions: snap.impressions ?? p.impressions ?? 0,
          likes: snap.likes ?? p.likes ?? 0,
          retweets: snap.retweets ?? p.retweets ?? 0,
          replies: snap.replies ?? p.replies ?? 0,
          bookmarks: snap.bookmarks ?? p.bookmarks ?? 0,
          quotes: snap.quotes ?? p.quotes ?? 0,
        });
      }
      p.impressions = snap.impressions ?? p.impressions;
      p.likes = snap.likes ?? p.likes;
      p.retweets = snap.retweets ?? p.retweets;
      p.replies = snap.replies ?? p.replies;
      p.bookmarks = snap.bookmarks ?? p.bookmarks;
      p.quotes = snap.quotes ?? p.quotes;
      if (snap.mediaKey && !p.mediaKey) p.mediaKey = snap.mediaKey;
      if (snap.mediaType && !p.mediaType) p.mediaType = snap.mediaType;
      p.snapshots = snaps.slice(-24);
    }
  }

  // Keep posts from last 30 days (or up to 15000 posts)
  const cutoff = Date.now() - 30 * 86400000;
  hist.posts = [...postMap.values()]
    .filter(p => !exMap.has((p.authorUsername || "").toLowerCase()))
    .filter(p => new Date(p.createdAt || ts).getTime() >= cutoff)
    .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
    .slice(0, 15000);

  // Merge reposts (dedup by xPostId + reposterUsername)
  const rpMap = new Map((hist.reposts || []).map(r => [r.xPostId + "::" + (r.reposterUsername || "").toLowerCase(), r]));
  for (const r of delta.reposts || []) {
    if (!r || !r.xPostId || !r.reposterUsername) continue;
    if (exMap.has(r.reposterUsername.toLowerCase())) continue;
    rpMap.set(r.xPostId + "::" + r.reposterUsername.toLowerCase(), r);
  }
  hist.reposts = [...rpMap.values()];

  hist.exclusions = { ...hist.exclusions, under21: [...exMap.values()] };
  hist.syncedAt = ts;
  hist.runs = [...(hist.runs || []), { ts, kind: runKind, posts: hist.posts.length, accounts: hist.accounts.length, tags: hist.tags.length }].slice(-60);
  return hist;
}

// Only execute CLI when run directly
const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));
if (isMain) {
  let hist = seedBatches ? { version: 2, syncedAt: new Date().toISOString(), tags: [], regionalTags: [], accounts: [], posts: [], reposts: [], exclusions: { under21: [] }, tagScoreHistory: [], runs: [] } : loadHistory();

  if (seedBatches) {
    if (fs.existsSync(LIVE_PATH)) {
      const baseLive = JSON.parse(fs.readFileSync(LIVE_PATH, "utf8"));
      hist = mergeIntoHistory(hist, baseLive, "morning-baseline");
      const baseComputed = computeAnalytics(hist);
      const baseScores = Object.fromEntries(baseComputed.tags.map(t => [t.name, t.score]));
      hist.tagScoreHistory = [{ ts: baseLive.syncedAt, scores: baseScores }];
    }
    for (const fn of ["raw-batch-a.json", "raw-batch-b.json"]) {
      const fp = path.join(DATA_DIR, fn);
      if (fs.existsSync(fp)) {
        const b = JSON.parse(fs.readFileSync(fp, "utf8"));
        hist = mergeIntoHistory(hist, b, fn.replace(".json", ""));
      }
    }
  } else if (mergePath) {
    const delta = JSON.parse(fs.readFileSync(mergePath, "utf8"));
    const kind = delta.followUpSnapshots && !(delta.posts && delta.posts.length) ? "velocity-followup" : "sync";
    hist = mergeIntoHistory(hist, delta, kind);
  } else if (!recomputeOnly) {
    console.error("Usage: node merge-and-publish.mjs [--seed-batches | --merge <delta.json> | --recompute] [--no-push]");
    process.exit(1);
  }

  // Apply persistent exclusions before other filters so removed content is recorded.
  let initialCache = {};
  try {
    const cachePath = path.join(DATA_DIR, "link-cache.json");
    if (fs.existsSync(cachePath)) initialCache = JSON.parse(fs.readFileSync(cachePath, "utf8"));
  } catch (err) {
    console.warn("[merge-and-publish] link-cache read warning:", err?.message || err);
  }
  const initialPersistentStats = applyPersistentExclusions(hist, initialCache, { persist: true });

  // Remember accounts removed by the existing safety filters before they are discarded.
  const previouslyStored = hist.persistentExclusions;
  for (const a of hist.accounts || []) {
    const reason = isMaleSideAccount(a) ? "male" : (isMinor(a.description) || isMinor(a.name)) ? "under21" : null;
    if (!reason) continue;
    if (!previouslyStored.accounts.some(e => String(e.username).toLowerCase() === a.username.toLowerCase())) {
      previouslyStored.accounts.push({ username:a.username, ...(a.xUserId ? {xUserId:String(a.xUserId)} : {}), reason });
    }
  }
  const existingFilterPersistentStats = applyPersistentExclusions(hist, initialCache, { persist:true });
  for (const k of Object.keys(initialPersistentStats)) initialPersistentStats[k] += existingFilterPersistentStats[k];

  // Always enforce permanent quality filters on the full history
  const filterStats = enforcePermanentFilters(hist);
  applyPersistentExclusions(hist, initialCache, { persist:true });

  // Resolve any newly collected external URLs (skips URLs cached within 7 days)
  fs.writeFileSync(HISTORY_PATH, JSON.stringify(hist, null, 2));
  if (!skipLinks) {
    try {
      await runResolveLinks();
    } catch (err) {
      console.warn("[merge-and-publish] resolve-links warning:", err?.message || err);
    }
  }

  // Permanent monetization-only filter (「ちゃんとマネタイズしてるアカウントだけ」)
  // resolve-links の後に実行し、最新の link-cache.json で各アカウントのプロフ/投稿リンクの実遷移先を検証する
  let linkCache = {};
  try {
    const cachePath = path.join(DATA_DIR, "link-cache.json");
    if (fs.existsSync(cachePath)) linkCache = JSON.parse(fs.readFileSync(cachePath, "utf8"));
  } catch (err) {
    console.warn("[merge-and-publish] link-cache read warning:", err?.message || err);
  }
  const linkedPersistentStats = applyPersistentExclusions(hist, linkCache, { persist:true });
  const monetStats = enforceMonetizingOnly(hist, linkCache);
  const finalPersistentStats = applyPersistentExclusions(hist, linkCache, { persist:true });
  Object.assign(filterStats, monetStats);
  for (const k of Object.keys(initialPersistentStats)) {
    filterStats[k] = initialPersistentStats[k] + linkedPersistentStats[k] + finalPersistentStats[k];
  }
  fs.writeFileSync(HISTORY_PATH, JSON.stringify(hist, null, 2));

  // Compute full analytics & append latest tag score snapshot
  const computed = computeAnalytics(hist);
  const latestScores = Object.fromEntries(computed.tags.map(t => [t.name, t.score]));
  const scoreHist = Array.isArray(hist.tagScoreHistory) ? [...hist.tagScoreHistory] : [];
  if (!scoreHist.length || scoreHist[scoreHist.length - 1].ts !== computed.syncedAt) {
    scoreHist.push({ ts: computed.syncedAt, scores: latestScores });
  }
  hist.tagScoreHistory = scoreHist.slice(-30);
  const finalOutput = computeAnalytics(hist);

  fs.writeFileSync(HISTORY_PATH, JSON.stringify(hist, null, 2));
  fs.writeFileSync(LIVE_PATH, JSON.stringify(finalOutput));

  console.log(JSON.stringify({
    ok: true,
    syncedAt: finalOutput.syncedAt,
    filterStats,
    coreTags: finalOutput.tags.length,
    regionalTags: (finalOutput.regionalTags || []).length,
    accounts: finalOutput.accounts.length,
    posts: finalOutput.posts.length,
    followUpPosts: finalOutput.analytics.followUpPostCount,
    reposts: finalOutput.reposts.length,
    operatorClusters: (finalOutput.analytics.operatorClusters || []).length,
    promotedTags: finalOutput.analytics.promotedTags.length,
    candidates: finalOutput.analytics.candidates.length,
    under21Excluded: finalOutput.analytics.exclusions.under21.length,
    dmSolicitExcluded: finalOutput.analytics.exclusions.dmSolicit.length,
    diffusionGroups: finalOutput.analytics.diffusionGroups.length,
    suspicionPairs: finalOutput.analytics.suspicionPairs.length,
    scoreChanges: finalOutput.analytics.scoreChanges.length,
  }, null, 2));

  if (!noPush) {
    execFileSync(path.join(ROOT, "publish.sh"), [LIVE_PATH], { stdio: "inherit" });
  }
}
