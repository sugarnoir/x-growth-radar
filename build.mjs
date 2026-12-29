#!/usr/bin/env node
// X Growth Radar — GitHub Pages 用のサイトを生成する（パスワードなし・そのまま表示）
// 使い方: node build.mjs [データJSONのパス]   (省略時 /workspace/x-growth-radar-live.json)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { computeAnalytics } from "./analytics.mjs";
import { applyPersistentExclusions } from "./persistent-exclusions.mjs";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const dataPath = process.argv[2] || process.env.XGR_DATA || "/workspace/x-growth-radar-live.json";

const raw = fs.readFileSync(dataPath, "utf8");
let data = JSON.parse(raw);
for (const k of ["tags", "accounts", "posts", "reposts"]) {
  if (!Array.isArray(data[k])) { console.error("データ形式エラー: " + k + " が配列ではありません"); process.exit(1); }
}
// Prevent publishing stale input that still contains persistently excluded content.
let exclusionCache = {};
const exclusionCachePath = "/workspace/x-growth-radar-data/link-cache.json";
if (fs.existsSync(exclusionCachePath)) exclusionCache = JSON.parse(fs.readFileSync(exclusionCachePath, "utf8"));
const removedForBuild = [];
const probe = structuredClone(data);
applyPersistentExclusions(probe, exclusionCache, { persist:false, record:false, removed:removedForBuild });
if (removedForBuild.length) {
  console.error("公開を中止しました: 除外対象のデータが残っています。merge-and-publish.mjs --recompute を実行してください。");
  process.exit(1);
}
probe.accounts.forEach((a, i) => {
  const before = data.accounts[i];
  if (before && JSON.stringify([before.bioUrls,before.url,before.description,before.resolvedLinks]) !== JSON.stringify([a.bioUrls,a.url,a.description,a.resolvedLinks])) {
    console.error("公開を中止しました: プロフィールに除外対象のリンクが残っています。");
    process.exit(1);
  }
});

if (!data.analytics) {
  data = computeAnalytics(data);
}

const tpl = fs.readFileSync(path.join(ROOT, "src/app.html"), "utf8");
const jsonSafe = JSON.stringify(data).replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
if (!tpl.includes("/*__DATA__*/")) throw new Error("app template placeholder missing");
const appHtml = tpl.replace("/*__DATA__*/", () => jsonSafe);

const out = appHtml;
if (!out.includes('<meta name="robots" content="noindex,nofollow,noarchive">')) throw new Error("noindex meta missing");
if (!out.includes('<meta name="referrer" content="no-referrer">')) throw new Error("referrer meta missing");
if (/id="lock-btn"|type="password"/.test(out)) throw new Error("password/lock UI still present");
fs.writeFileSync(path.join(ROOT, "index.html"), out);
fs.writeFileSync(path.join(ROOT, ".nojekyll"), "");
fs.writeFileSync(path.join(ROOT, "robots.txt"), "User-agent: *\nDisallow: /\n");

console.log(JSON.stringify({ ok: true, data: dataPath, syncedAt: data.syncedAt, tags: data.tags.length,
  regionalTags: (data.regionalTags || []).length, accounts: data.accounts.length, posts: data.posts.length,
  reposts: data.reposts.length, passwordProtected: false, indexBytes: Buffer.byteLength(out) }));
