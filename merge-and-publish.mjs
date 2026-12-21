#!/usr/bin/env node
// X Growth Radar — 履歴統合・スコア再計算・公開スクリプト
// 使い方:
//   node merge-and-publish.mjs --seed-batches               (初回: live.json + raw-batch-a/b から history.json を構築)
//   node merge-and-publish.mjs --merge <delta.json>         (通常/2時間追従: 新規JSONを history.json にマージ)
//   node merge-and-publish.mjs --recompute                  (既存 history.json からスコア再計算のみ)
// オプション: --no-push (ビルド・公開せず live.json のみ出力)
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { computeAnalytics, MINOR_RE } from "./analytics.mjs";
import { runResolveLinks } from "./resolve-links.mjs";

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

function isMinor(s) {
  return Boolean(s && MINOR_RE.test(s));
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

function mergeIntoHistory(hist, delta, runKind = "sync") {
  const ts = delta.ts || delta.syncedAt || new Date().toISOString();

  // Merge tags (core monitored)
  const tagMap = new Map((hist.tags || []).map(t => [t.name.toLowerCase(), t]));
  for (const t of delta.tags || []) {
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

  // Merge regionalTags
  const rTagMap = new Map((hist.regionalTags || []).map(t => [t.name.toLowerCase(), t]));
  for (const rt of delta.regionalTags || []) {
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

  // Merge accounts (filter out minors)
  const accMap = new Map((hist.accounts || []).map(a => [a.username.toLowerCase(), a]));
  for (const a of [...(delta.accounts || []), ...(delta.regionalAccounts || [])]) {
    if (!a || !a.username) continue;
    if (isMinor(a.description) || isMinor(a.name)) {
      exMap.set(a.username.toLowerCase(), { username: a.username, reason: "21歳未満/未成年疑い", tag: "", detectedAt: ts });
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

  // Merge posts with snapshot history
  const postMap = new Map((hist.posts || []).map(p => [p.xPostId, p]));
  for (const p of [...(delta.posts || []), ...(delta.regionalPosts || [])]) {
    if (!p || !p.xPostId) continue;
    if (exMap.has((p.authorUsername || "").toLowerCase()) || isMinor(p.text)) {
      if (p.authorUsername) exMap.set(p.authorUsername.toLowerCase(), { username: p.authorUsername, reason: "21歳未満/未成年疑い", tag: p.sourceTag || "", detectedAt: ts });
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
    // Keep up to 24 snapshots per post
    const trimmedSnaps = mergedSnaps.slice(-24);

    postMap.set(p.xPostId, {
      ...(prev || {}),
      ...p,
      hashtags: [...new Set([...(prev?.hashtags || []), ...(p.hashtags || [])])],
      expandedUrls: [...new Set([...(prev?.expandedUrls || []), ...(p.expandedUrls || [])])],
      mediaKey: p.mediaKey || prev?.mediaKey || null,
      mediaType: p.mediaType || prev?.mediaType || null,
      region: p.region || prev?.region || null,
      prefecture: p.prefecture || prev?.prefecture || null,
      snapshots: trimmedSnaps,
    });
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

  // Keep posts from last 14 days (or up to 5000 posts)
  const cutoff = Date.now() - 21 * 86400000;
  hist.posts = [...postMap.values()]
    .filter(p => !exMap.has((p.authorUsername || "").toLowerCase()))
    .filter(p => new Date(p.createdAt || ts).getTime() >= cutoff)
    .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
    .slice(0, 5000);

  // Merge reposts (dedup by xPostId + reposterUsername)
  const rpMap = new Map((hist.reposts || []).map(r => [r.xPostId + "::" + (r.reposterUsername || "").toLowerCase(), r]));
  for (const r of delta.reposts || []) {
    if (!r || !r.xPostId || !r.reposterUsername) continue;
    if (exMap.has(r.reposterUsername.toLowerCase())) continue;
    rpMap.set(r.xPostId + "::" + r.reposterUsername.toLowerCase(), r);
  }
  hist.reposts = [...rpMap.values()];

  hist.exclusions = { under21: [...exMap.values()] };
  hist.syncedAt = ts;
  hist.runs = [...(hist.runs || []), { ts, kind: runKind, posts: hist.posts.length, accounts: hist.accounts.length, tags: hist.tags.length }].slice(-60);
  return hist;
}

let hist = seedBatches ? { version: 2, syncedAt: new Date().toISOString(), tags: [], regionalTags: [], accounts: [], posts: [], reposts: [], exclusions: { under21: [] }, tagScoreHistory: [], runs: [] } : loadHistory();

if (seedBatches) {
  // 1. Seed from existing live.json (09:35 JST run) and record its baseline tag scores
  if (fs.existsSync(LIVE_PATH)) {
    const baseLive = JSON.parse(fs.readFileSync(LIVE_PATH, "utf8"));
    hist = mergeIntoHistory(hist, baseLive, "morning-baseline");
    const baseComputed = computeAnalytics(hist);
    const baseScores = Object.fromEntries(baseComputed.tags.map(t => [t.name, t.score]));
    hist.tagScoreHistory = [{ ts: baseLive.syncedAt, scores: baseScores }];
  }
  // 2. Merge Batch A and Batch B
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

// Resolve any newly collected external URLs (skips URLs cached within 7 days)
fs.writeFileSync(HISTORY_PATH, JSON.stringify(hist, null, 2));
if (!skipLinks) {
  try {
    await runResolveLinks();
  } catch (err) {
    console.warn("[merge-and-publish] resolve-links warning:", err?.message || err);
  }
}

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
  coreTags: finalOutput.tags.length,
  regionalTags: (finalOutput.regionalTags || []).length,
  accounts: finalOutput.accounts.length,
  posts: finalOutput.posts.length,
  followUpPosts: finalOutput.analytics.followUpPostCount,
  reposts: finalOutput.reposts.length,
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
