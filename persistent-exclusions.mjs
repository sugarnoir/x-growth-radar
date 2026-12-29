// Persistent safety exclusions. Stores identifiers and generic reasons only, never post text or media.
import fs from "node:fs";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";

const EXCLUSIONS_PATH = fileURLToPath(new URL("./persistent-exclusions.json", import.meta.url));
const DEFAULT_CACHE = "/workspace/x-growth-radar-data/link-cache.json";
const URL_RE = /https?:\/\/[^\s\u3000"'<>()）\]】」』]+/g;
const low = s => String(s || "").replace(/^@/, "").toLowerCase();

export function loadPersistentExclusions() {
  // Fail closed if the committed exclusion list is missing or invalid.
  const d = JSON.parse(fs.readFileSync(EXCLUSIONS_PATH, "utf8"));
  for (const k of ["accounts", "posts", "urls", "media", "contentHashes"]) {
    if (!Array.isArray(d[k])) throw new Error("Invalid persistent exclusion list: " + k);
  }
  return d;
}

function cleanText(s) {
  return String(s || "").replace(URL_RE, " ").normalize("NFKC").replace(/[\u200b-\u200f\u2060\ufeff\ufe00-\ufe0f\u180b-\u180f]/g, "");
}

export function contentHash(s) {
  const t = cleanText(s).toLowerCase().replace(/[\s\p{P}\p{S}]+/gu, "");
  // Short generic reactions must not become global content exclusions.
  if ([...t].length < 15) return null;
  return createHash("sha256").update(t).digest("hex");
}

export function canonicalUrl(raw) {
  if (typeof raw !== "string") return "";
  try {
    let u = new URL(raw.trim().replace(/[.,;:!?。、]+$/, ""));
    if (!/^https?:$/.test(u.protocol)) return "";
    const nested = u.searchParams.get("lpurl") || u.searchParams.get("lurl") || u.searchParams.get("rurl");
    if (/(^|\.)dmm\.(com|co\.jp)$/.test(u.hostname) && nested && /^https?:\/\//.test(nested)) return canonicalUrl(nested);
    let host = u.hostname.toLowerCase().replace(/^www\./, "");
    if (host === "twitter.com" || host === "mobile.twitter.com" || host === "mobile.x.com") host = "x.com";
    if (host === "x.com") {
      const m = u.pathname.match(/\/status(?:es)?\/(\d+)/);
      if (m) return "https://x.com/i/status/" + m[1];
    }
    const p = u.pathname.replace(/\/+$/, "");
    if (/(^|\.)dmm\.(com|co\.jp)$/.test(host)) {
      const id = u.searchParams.get("id");
      if (id && /\/content$/.test(p)) return "https://" + host + p + "/id/" + encodeURIComponent(id);
    }
    // Generic homepages and tracking services are never specific content identifiers.
    return "https://" + host + p;
  } catch { return ""; }
}

export function isSpecificContentUrl(raw) {
  try {
    const c = canonicalUrl(raw);
    const u = new URL(c);
    const p = u.pathname;
    if (!p || p === "/") return false;
    if (u.hostname === "x.com") return /^\/i\/status\/\d+$/.test(p);
    if (/(^|\.)(?:myfans\.jp)$/.test(u.hostname)) return /^\/posts\/[^/]+/.test(p);
    if (/(^|\.)(?:candfans\.jp|fantia\.jp|fanbox\.cc)$/.test(u.hostname)) return /\/(?:posts?|products?)\/.+/.test(p);
    if (/(^|\.)dmm\.(com|co\.jp)$/.test(u.hostname)) return /\/(?:product|content|detail)\/.+|cid=/.test(p);
    return /(?:^|\.)(?:twimg\.mobile|twwing\.jp|video-twimg\.site|video-twimg\.link|t\.co|mfco\.link|mgstage\.com|fanza\.co\.jp)$/.test(u.hostname)
      && p.split("/").filter(Boolean).length >= 1;
  } catch { return false; }
}

// Content indicators are checked against visible text and cached destination titles, never URL slugs.
const DIRECT_CONTENT_RE = /(?:幼女|幼児|幼少|幼稚園|保育園|小学生|小学[1-6]|中学生|中学[1-3]|高校生|高校[1-3]|高[1-3]年生|女子高生|男子高生|女子校生|未成年|未成熟|メスガキ|めすがき|ランドセル|中坊|ロリコン|ショタコン|英才教育|(?<![A-Za-z0-9])(?:[LF]?J[KCS])[1-3]?(?![A-Za-z0-9])|(?<![A-Za-z0-9])[JL][●○◯〇*＊・]+[CKS](?![A-Za-z])|ロリ(?!ィタ|ゲーマー)|ショタ|(?<![A-Za-z])(?:loli(?:con)?|shota|underage|schoolgirl|schoolboy)(?![A-Za-z]))/i;

export function unsafeContent(text) {
  let s = cleanText(text);
  if (!s.trim()) return false;
  s = s
    .replace(/\d+\s*(?:歳|才)\s*(?:年上|年下|上|下|差|違い|年長|離れ)/g, " ")
    .replace(/\d+\s*(?:歳|才)の(?:息子|娘|子供|子ども|こども)(?:がいる|のいる|持ち|\.{3}|…)/g, " ")
    .replace(/\d+\s*(?:歳|才)の(?:\.{2,3}|…)(?=\s*\|)/g, " ")
    .replace(/(?:18|20|21)\s*(?:歳|才)?\s*(?:未満(?:の方)?(?:は)?(?:閲覧)?(?:禁止|不可)|禁(?:止)?)/g, " ")
    .replace(/\+\s*18|18\s*\+|18↑|20↑/g, " ")
    .replace(/(?:no minors|minors (?:are )?not allowed)/gi, " ");

  if (/(?<!\d)(?:[1-9]|1[0-9]|20)\s*(?:歳|才)/.test(s)) return true;
  if (/(?<![一二三四五六七八九十百0-9])(?:10代|十代)(?!の頃)/.test(s)) return true;
  if (DIRECT_CONTENT_RE.test(s)) return true;
  if (/(?<![A-Za-z])(?:teen(?:age(?:r|s)?)?|teens|minors?)(?![A-Za-z])/i.test(s)) return true;
  if (/(?<!\d)(?:[5-9]|1[0-9]|20)\s*[- ]?(?:years?[- ]old|yo)(?![A-Za-z])/i.test(s)) return true;

  const youth = s.replace(/美少女ゲーム|少女漫画|美少女漫画|少女誌/g, " ");
  const sexual = /(?:エロ|えち|エチ|えっち|エッチ|sex|nsfw|中出し|孕|妊娠|ファック|フェラ|巨乳|おっぱい|セックス|ナンパ|裸|乱暴|祭り)/i;
  const specificYouth = youth.replace(/美少女/g, "");
  if (/(?:少女|少年|姪)/.test(specificYouth) && sexual.test(youth)) return true;
  if (/童顔.{0,8}少女/.test(youth) && sexual.test(youth)) return true;
  if (/生徒の|生徒を/.test(youth) && /(?:削除要請|myfans|candfans|フル|エロ)/i.test(youth)) return true;
  if (/(?:実の娘|実娘|(?<!男の)娘と父親|父親たちの)/.test(s)) return true;
  if (/実の兄妹/.test(s) && /夏休み/.test(s)) return true;
  return false;
}

export function unsafeProfile(a) {
  if (!a) return null;
  const s = cleanText((a.name || "") + "\n" + (a.description || ""));
  const profile = cleanText(a.description || "");
  if (/(?<!\d)0[6-9]\s*[(（]\s*(?:1[0-9]|20)\s*[)）]/.test(s)) return "under21";
  if (/(?:^|[\n|｜￤¦┊/／])\s*(?:1[0-9]|20)\s*(?:[|｜￤¦┊]|です)(?!\d)/m.test(profile)) return "under21";
  if (/(?:^|[\s/／|｜、,])(?:1[0-9]|20)\s*です(?:$|[\s、。！!♡])/m.test(profile)) return "under21";
  if (/(?:^|\s)0[4-9]["”']?\s+(?:1[0-9]|20)\s+(?:[A-Za-z]+|[\u3040-\u9fff]+)/m.test(profile)) return "under21";
  if (/(?:大学|専門|短大|専門学校)\s*[1一]\s*(?:年|回生)/.test(s)) return "under21";
  return null;
}

function readCache() {
  try { return fs.existsSync(DEFAULT_CACHE) ? JSON.parse(fs.readFileSync(DEFAULT_CACHE, "utf8")) : {}; }
  catch { return {}; }
}

export function applyPersistentExclusions(data, linkCache = null, options = {}) {
  const committed = options.exclusions || loadPersistentExclusions();
  const stored = data.persistentExclusions || {};
  const base = { ...committed };
  for (const k of ["accounts", "posts", "urls", "media", "contentHashes"]) {
    base[k] = [...(committed[k] || []), ...(stored[k] || [])];
  }
  const cache = linkCache || {};
  const getCache = u => {
    if (cache[u]) return cache[u];
    try { return cache[new URL(u).toString()] || null; } catch { return null; }
  };
  const stats = {
    removedPersistentAccounts: 0,
    removedPersistentPosts: 0,
    removedPersistentReposts: 0,
    removedPersistentProfileLinks: 0,
  };
  const removed = [];
  const originalAccounts = new Map((data.accounts || []).map(a => [low(a.username),a]));
  const accounts = new Map();
  const userIds = new Set();
  const postIds = new Map();
  const badUrls = new Set();
  const badMedia = new Set(base.media.map(String));
  const badHashes = new Set(base.contentHashes);

  for (const a of base.accounts) {
    accounts.set(low(a.username), a.reason || "excluded");
    if (a.xUserId) userIds.add(String(a.xUserId));
  }
  for (const e of data.exclusions?.under21 || []) {
    if (e?.username && !accounts.has(low(e.username))) accounts.set(low(e.username), "under21");
  }
  for (const p of base.posts) postIds.set(String(p.id), p.reason || "excluded");
  for (const u of base.urls) badUrls.add(canonicalUrl(u));
  badUrls.delete("");

  function info(o) {
    const start = new Set();
    const add = v => {
      if (typeof v !== "string") return;
      for (const m of v.match(URL_RE) || []) start.add(m);
    };
    for (const k of ["text", "url"]) add(o[k]);
    if (o.username && o.description) add(o.description);
    for (const k of ["expandedUrls", "bioUrls", "urls"]) for (const v of o[k] || []) add(typeof v === "string" ? v : v?.expanded_url || v?.url);
    for (const r of o.resolvedLinks || []) { add(r.sourceUrl); add(r.finalUrl); }
    const all = new Set(), titles = [], entries = [];
    const q = [...start];
    while (q.length) {
      const u = q.shift();
      if (all.has(u)) continue;
      all.add(u);
      const e = getCache(u);
      if (e) {
        entries.push(e);
        if (e.title) titles.push(e.title);
        for (const n of [...(Array.isArray(e.chain) ? e.chain : []), e.finalUrl]) if (typeof n === "string" && /^https?:/.test(n) && !all.has(n)) q.push(n);
        for (const out of e.outboundSample || []) if (out?.title) titles.push(out.title);
      }
    }
    for (const r of o.resolvedLinks || []) if (r.title) titles.push(r.title);
    const refs = new Set();
    const addRef = r => {
      if (r == null) return;
      const v = typeof r === "object" ? (r.id ?? r.xPostId ?? r.postId) : r;
      if (v != null && /^\d+$/.test(String(v))) refs.add(String(v));
    };
    for (const k of ["quotedPostId","quotedTweetId","quotedId","repostOf","repostedPostId","retweetedPostId","originalPostId","parentPostId","parentId","inReplyToId","replyToPostId"]) addRef(o[k]);
    for (const k of ["referencedPostIds","referenced_tweets","referenced_posts","referencedPosts","refIds"]) for (const r of o[k] || []) {
      if (typeof r === "string" && r.includes(":")) addRef(r.split(":").pop()); else addRef(r);
    }
    for (const k of ["quotedPost","quotedTweet","quoted","repost","repostedPost","originalPost"]) {
      if (o[k] && typeof o[k] === "object") addRef(o[k]);
    }
    const refUsers = new Set();
    for (const u of all) {
      try {
        const parsed = new URL(u);
        if (/(^|\.)(?:x|twitter)\.com$/i.test(parsed.hostname)) {
          const m = parsed.pathname.match(/^\/(?:i\/web\/|i\/)?([^/]+)\/status(?:es)?\/(\d+)/i) || parsed.pathname.match(/^\/()status(?:es)?\/(\d+)/i);
          if (m) { refUsers.add(low(m[1])); refs.add(m[2]); }
          else {
            const n = parsed.pathname.match(/\/status(?:es)?\/(\d+)/i);
            if (n) refs.add(n[1]);
            else {
              const profile = parsed.pathname.split("/").filter(Boolean);
              if (profile.length === 1 && !["i","home","search","intent","share","hashtag"].includes(low(profile[0]))) refUsers.add(low(profile[0]));
            }
          }
        }
        if (/(^|\.)(?:myfans\.jp|candfans\.jp|fantia\.jp)$/i.test(parsed.hostname)) {
          const seg = parsed.pathname.split("/").filter(Boolean);
          if (seg.length === 1) refUsers.add(low(seg[0]));
        }
      } catch {}
    }
    return { start:[...start], all:[...all], titles, refs, refUsers };
  }

  // Detect newly introduced account-level violations.
  for (const a of data.accounts || []) {
    const k = low(a.username);
    const r = unsafeProfile(a);
    if (r && !accounts.has(k)) accounts.set(k, r);
  }
  let changed = true;
  while (changed) {
    changed = false;
    for (const a of data.accounts || []) {
      const k = low(a.username), id = a.xUserId ? String(a.xUserId) : "";
      if (accounts.has(k) && id && !userIds.has(id)) { userIds.add(id); changed = true; }
      if (id && userIds.has(id) && !accounts.has(k)) { accounts.set(k, "excluded"); changed = true; }
    }
    for (const p of data.posts || []) {
      const k = low(p.authorUsername), id = p.authorId ? String(p.authorId) : "";
      if (id && userIds.has(id) && !accounts.has(k)) { accounts.set(k, "excluded"); changed = true; }
      if (accounts.has(k) && id && !userIds.has(id)) { userIds.add(id); changed = true; }
    }
  }

  const postInfo = new Map((data.posts || []).map(p => [p, info(p)]));
  function blockPost(p, reason) {
    const id = String(p.xPostId);
    postIds.set(id, reason);
    const pi = postInfo.get(p) || info(p);
    // Do not turn a male creator's shared promotional destinations into unrelated exclusions.
    if (reason !== "male") {
      for (const u of pi.all) if (isSpecificContentUrl(u)) badUrls.add(canonicalUrl(u));
      if (p.mediaKey) badMedia.add(String(p.mediaKey));
      const hash = contentHash(p.text);
      if (hash) badHashes.add(hash);
    }
  }

  changed = true;
  const removedPostObjects = new Set();
  while (changed) {
    changed = false;
    for (const p of data.posts || []) {
      if (removedPostObjects.has(p)) continue;
      const pi = postInfo.get(p);
      const k = low(p.authorUsername);
      let reason = null;
      if (postIds.has(String(p.xPostId))) reason = postIds.get(String(p.xPostId));
      else if (accounts.has(k) || (p.authorId && userIds.has(String(p.authorId)))) reason = accounts.get(k) || "excluded";
      else if ([...pi.refs].some(id => postIds.has(id))) reason = [...pi.refs].map(id => postIds.get(id)).find(Boolean);
      else if ([...pi.refUsers].some(u => accounts.has(u))) reason = [...pi.refUsers].map(u => accounts.get(u)).find(Boolean);
      else if (pi.all.some(u => badUrls.has(canonicalUrl(u)))) reason = "related-content";
      else if (p.mediaKey && badMedia.has(String(p.mediaKey))) reason = "related-content";
      else if (contentHash(p.text) && badHashes.has(contentHash(p.text))) reason = "related-content";
      else if (unsafeContent([p.text || "", ...(p.hashtags || [])].join(" ")) || pi.titles.some(unsafeContent)) reason = "under21-content";
      if (reason) {
        blockPost(p, reason);
        removedPostObjects.add(p);
        removed.push({type:"post",id:String(p.xPostId),user:p.authorUsername,reason});
        changed = true;
      }
    }
  }

  const beforePosts = (data.posts || []).length;
  data.posts = (data.posts || []).filter(p => !removedPostObjects.has(p));
  stats.removedPersistentPosts = beforePosts - data.posts.length;

  const beforeReposts = (data.reposts || []).length;
  data.reposts = (data.reposts || []).filter(r => {
    const bad = postIds.has(String(r.xPostId)) || accounts.has(low(r.authorUsername)) || accounts.has(low(r.reposterUsername));
    if (bad) removed.push({type:"repost",id:String(r.xPostId),user:r.reposterUsername,reason:postIds.get(String(r.xPostId)) || accounts.get(low(r.authorUsername)) || accounts.get(low(r.reposterUsername)) || "excluded"});
    return !bad;
  });
  stats.removedPersistentReposts = beforeReposts - data.reposts.length;

  data.accounts = (data.accounts || []).filter(a => {
    const k = low(a.username);
    if (accounts.has(k) || (a.xUserId && userIds.has(String(a.xUserId)))) {
      stats.removedPersistentAccounts++;
      removed.push({type:"account",user:a.username,reason:accounts.get(k) || "excluded"});
      return false;
    }
    return true;
  });

  // Preserve otherwise valid accounts, but remove offending links from their profiles.
  for (const a of data.accounts) {
    const bad = u => {
      const i = info({url:u});
      return i.all.some(v => badUrls.has(canonicalUrl(v))) || i.titles.some(unsafeContent) || [...i.refUsers].some(v => accounts.has(v));
    };
    const before = [...(a.bioUrls || [])];
    if (Array.isArray(a.bioUrls)) {
      a.bioUrls = a.bioUrls.filter(u => !bad(u));
      stats.removedPersistentProfileLinks += before.length - a.bioUrls.length;
    }
    if (a.url && bad(a.url)) { a.url = ""; stats.removedPersistentProfileLinks++; }
    if (typeof a.description === "string") {
      for (const u of a.description.match(URL_RE) || []) if (bad(u)) {
        a.description = a.description.split(u).join("");
        stats.removedPersistentProfileLinks++;
      }
    }
    if (Array.isArray(a.resolvedLinks)) a.resolvedLinks = a.resolvedLinks.filter(r => !(r.sourceUrl && bad(r.sourceUrl)));
  }

  // Remove diffusion-only accounts only when this exclusion pass removed their last activity.
  if (removed.length) {
    const active = new Set(data.posts.map(p => low(p.authorUsername)));
    for (const r of data.reposts) active.add(low(r.reposterUsername));
    const affected = new Set(removed.filter(r => r.type === "post" || r.type === "repost").map(r => low(r.user)));
    data.accounts = data.accounts.filter(a => {
      const k = low(a.username);
      if (affected.has(k) && !active.has(k)) {
        stats.removedPersistentAccounts++;
        removed.push({type:"account",user:a.username,reason:"no-remaining-posts"});
        return false;
      }
      return true;
    });
  }

  if (options.record !== false) {
    data.exclusions ||= {under21:[]};
    data.exclusions.under21 ||= [];
    const existing = new Set(data.exclusions.under21.map(e => low(e.username)));
    for (const a of base.accounts) {
      if (a.reason === "under21" && !existing.has(low(a.username))) {
        data.exclusions.under21.push({username:a.username,reason:"21歳未満/未成年疑い",tag:"persistent-exclusion",detectedAt:a.addedAt || "2026-12-29"});
        existing.add(low(a.username));
      }
    }
    for (const r of removed) {
      if (r.type === "account" && r.reason === "under21" && !existing.has(low(r.user))) {
        data.exclusions.under21.push({username:r.user,reason:"21歳未満/未成年疑い",tag:"persistent-exclusion",detectedAt:new Date().toISOString()});
        existing.add(low(r.user));
      }
    }
  }
  if (options.persist) {
    const previous = data.persistentExclusions || {};
    const next = Object.fromEntries(["accounts", "posts", "urls", "media", "contentHashes"].map(k => [k,[...(previous[k] || [])]]));
    const addUnique = (k,value,key = v => String(v)) => {
      if (!next[k].some(v => key(v) === key(value))) next[k].push(value);
    };
    for (const r of removed) {
      if (r.type === "post") addUnique("posts",{id:r.id,reason:r.reason},v => String(v.id));
      if (r.type === "account" && r.reason !== "no-remaining-posts") {
        const original = originalAccounts.get(low(r.user));
        addUnique("accounts",{username:r.user,...(original?.xUserId ? {xUserId:String(original.xUserId)} : {}),reason:r.reason},v => low(v.username));
      }
    }
    const updateSet = (k, values, committedValues) => {
      const known = new Set(committedValues);
      const existing = new Set(next[k]);
      for (const v of values) if (!known.has(v) && !existing.has(v)) { next[k].push(v); existing.add(v); }
    };
    updateSet("urls",badUrls,committed.urls.map(canonicalUrl));
    updateSet("media",badMedia,committed.media.map(String));
    updateSet("contentHashes",badHashes,committed.contentHashes);
    data.persistentExclusions = next;
  }

  if (options.removed) options.removed.push(...removed);
  if (options.state) Object.assign(options.state, {
    accounts:[...accounts].map(([username,reason]) => ({username,reason})),
    postIds:[...postIds].map(([id,reason]) => ({id,reason})),
    urls:[...badUrls], media:[...badMedia], contentHashes:[...badHashes],
  });
  return stats;
}

export function applyPersistentExclusionsWithDefaultCache(data) {
  return applyPersistentExclusions(data, readCache());
}
