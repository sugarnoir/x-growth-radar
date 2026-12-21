#!/usr/bin/env node
// X Growth Radar — GitHub Pages 用の暗号化サイトを生成する
// 使い方: node build.mjs [データJSONのパス]   (省略時 /workspace/x-growth-radar-live.json)
// パスワード: ./.dashboard-password （または環境変数 DASHBOARD_PASSWORD）
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { computeAnalytics } from "./analytics.mjs";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const dataPath = process.argv[2] || process.env.XGR_DATA || "/workspace/x-growth-radar-live.json";
const pwFile = path.join(ROOT, ".dashboard-password");
const ITER = 600000;

const pw = (process.env.DASHBOARD_PASSWORD || fs.readFileSync(pwFile, "utf8")).trim();
if (!pw) { console.error("パスワードが空です"); process.exit(1); }

const raw = fs.readFileSync(dataPath, "utf8");
let data = JSON.parse(raw);
for (const k of ["tags", "accounts", "posts", "reposts"]) {
  if (!Array.isArray(data[k])) { console.error("データ形式エラー: " + k + " が配列ではありません"); process.exit(1); }
}
if (!data.analytics) {
  data = computeAnalytics(data);
}

const tpl = fs.readFileSync(path.join(ROOT, "src/app.html"), "utf8");
const jsonSafe = JSON.stringify(data).replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
if (!tpl.includes("/*__DATA__*/")) throw new Error("app template placeholder missing");
const appHtml = tpl.replace("/*__DATA__*/", () => jsonSafe);

const gz = zlib.gzipSync(Buffer.from(appHtml, "utf8"), { level: 9 });
const saltFile = path.join(ROOT, ".dashboard-salt");
const pwHash = crypto.createHash("sha256").update(pw, "utf8").digest("hex");
let salt;
try {
  const saved = JSON.parse(fs.readFileSync(saltFile, "utf8"));
  if (saved && saved.pwHash === pwHash && typeof saved.salt === "string") {
    salt = Buffer.from(saved.salt, "base64");
  }
} catch {}
if (!salt || salt.length !== 16) {
  salt = crypto.randomBytes(16);
  fs.writeFileSync(saltFile, JSON.stringify({ pwHash, salt: salt.toString("base64") }) + "\n", { mode: 0o600 });
}
const iv = crypto.randomBytes(12);
const key = crypto.pbkdf2Sync(Buffer.from(pw, "utf8"), salt, ITER, 32, "sha256");
const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
const ct = Buffer.concat([cipher.update(gz), cipher.final(), cipher.getAuthTag()]);

const payload = { v: 1, z: 1, n: ITER, s: salt.toString("base64"), i: iv.toString("base64"), c: ct.toString("base64"),
  builtAt: new Date().toISOString() };

const lock = fs.readFileSync(path.join(ROOT, "src/lock.html"), "utf8");
const out = lock.replace("/*__PAYLOAD__*/null", () => JSON.stringify(payload));
fs.writeFileSync(path.join(ROOT, "index.html"), out);
fs.writeFileSync(path.join(ROOT, ".nojekyll"), "");
fs.writeFileSync(path.join(ROOT, "robots.txt"), "User-agent: *\nDisallow: /\n");

// 平文が漏れていないかの簡易チェック
const plainNeedles = [];
for (const a of data.accounts.slice(0, 20)) plainNeedles.push(a.username);
for (const p of data.posts.slice(0, 20)) plainNeedles.push(p.xPostId);
for (const n of plainNeedles) if (n && out.includes(n)) { console.error("平文データが出力に含まれています: " + n); process.exit(2); }
if (out.includes(pw)) { console.error("パスワードが出力に含まれています"); process.exit(2); }

console.log(JSON.stringify({ ok: true, data: dataPath, syncedAt: data.syncedAt, tags: data.tags.length,
  regionalTags: (data.regionalTags || []).length, accounts: data.accounts.length, posts: data.posts.length,
  reposts: data.reposts.length, iterations: ITER, indexBytes: Buffer.byteLength(out) }));
