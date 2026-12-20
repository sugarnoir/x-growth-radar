import fs from "node:fs";
import zlib from "node:zlib";
const url = process.argv[2];
const pwFile = "/workspace/x-growth-radar-pages/.dashboard-password";
const pw = fs.readFileSync(pwFile, "utf8").trim();
let html;
if (/^https?:/.test(url)) { const r = await fetch(url + (url.includes("?") ? "&" : "?") + "t=" + Date.now(), { cache: "no-store" }); console.log("HTTP", r.status); html = await r.text(); }
else html = fs.readFileSync(url, "utf8");
const m = /var P=(\{.*?\});\n/s.exec(html);
const P = JSON.parse(m[1]);
const b = (s) => new Uint8Array(Buffer.from(s, "base64"));
async function decrypt(pass) {
  const km = await crypto.subtle.importKey("raw", new TextEncoder().encode(pass), "PBKDF2", false, ["deriveKey"]);
  const key = await crypto.subtle.deriveKey({ name: "PBKDF2", salt: b(P.s), iterations: P.n, hash: "SHA-256" }, km, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
  const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: b(P.i) }, key, b(P.c));
  const raw = P.z ? zlib.gunzipSync(Buffer.from(pt)) : Buffer.from(pt);
  return raw.toString("utf8");
}
console.log("kdf PBKDF2-SHA256 iterations", P.n, "cipher AES-GCM-256");
const app = await decrypt(pw);
const dm = /<script id="xgr-data" type="application\/json">(.*?)<\/script>/s.exec(app);
const d = JSON.parse(dm[1]);
console.log("correct password: decrypted OK", JSON.stringify({ syncedAt: d.syncedAt, tags: d.tags.length, accounts: d.accounts.length, posts: d.posts.length, reposts: d.reposts.length }));
let wrong = false;
try { await decrypt(pw + "x"); } catch (e) { wrong = e.name === "OperationError"; }
console.log("wrong password rejected:", wrong);
const leak = d.accounts.some(a => html.includes(a.username)) || d.posts.some(p => html.includes(p.xPostId)) || html.includes(pw);
console.log("plaintext leak in public html:", leak);
if (process.argv[3]) fs.writeFileSync(process.argv[3], app);
