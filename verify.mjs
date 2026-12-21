import fs from "node:fs";
// X Growth Radar — パスワードなし公開サイトの検証
// 使い方: node verify.mjs <URL または index.html のパス>
const url = process.argv[2] || "https://sugarnoir.github.io/x-growth-radar/";
let html, ok = true;
const fail = (msg) => { ok = false; console.log("FAIL:", msg); };
if (/^https?:/.test(url)) {
  const r = await fetch(url + (url.includes("?") ? "&" : "?") + "t=" + Date.now(), { cache: "no-store" });
  console.log("HTTP", r.status);
  if (r.status !== 200) fail("HTTP status " + r.status);
  html = await r.text();
} else html = fs.readFileSync(url, "utf8");

const pwForm = /type="password"|id="pw"|id="lock-btn"|var P=\{"v":1|__PAYLOAD__|PBKDF2|🔒 ロック/.test(html);
console.log("password form / lock UI present:", pwForm);
if (pwForm) fail("password form or lock UI found");

const noindex = /<meta name="robots" content="noindex,nofollow,noarchive">/.test(html);
const noref = /<meta name="referrer" content="no-referrer">/.test(html);
console.log("noindex meta:", noindex, "/ no-referrer meta:", noref);
if (!noindex) fail("noindex meta missing");
if (!noref) fail("no-referrer meta missing");

const dm = /<script id="xgr-data" type="application\/json">(.*?)<\/script>/s.exec(html);
if (!dm) { fail("embedded JSON data not found"); }
else {
  let d;
  try { d = JSON.parse(dm[1]); } catch (e) { fail("embedded JSON parse error: " + e.message); }
  if (d) {
    const missing = ["syncedAt", "tags", "accounts", "posts", "reposts"].filter(k => d[k] === undefined || d[k] === null);
    for (const k of ["tags", "accounts", "posts", "reposts"]) if (d[k] !== undefined && !Array.isArray(d[k])) missing.push(k + " (not array)");
    if (missing.length) fail("data fields missing: " + missing.join(", "));
    else console.log("embedded data OK", JSON.stringify({ syncedAt: d.syncedAt, tags: d.tags.length, accounts: d.accounts.length, posts: d.posts.length, reposts: d.reposts.length }));
  }
}
console.log(ok ? "VERIFY OK (password-free)" : "VERIFY FAILED");
process.exit(ok ? 0 : 1);
