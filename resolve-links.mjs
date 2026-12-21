#!/usr/bin/env node
// X Growth Radar — Deep Link Resolver (redirects, meta refresh, JS redirects, link-in-bio outbound links, TikTok Lite & affiliate fingerprinting)
// Usage: node resolve-links.mjs [--force] [--limit N]
import fs from "node:fs";
import path from "node:path";

const DATA_DIR = "/workspace/x-growth-radar-data";
const HISTORY_PATH = path.join(DATA_DIR, "history.json");
const CACHE_PATH = path.join(DATA_DIR, "link-cache.json");

const args = process.argv.slice(2);
const FORCE = args.includes("--force");
const RECLASSIFY = args.includes("--reclassify");
const REFRESH_LPS = args.includes("--refresh-lps");
const limitIdx = args.indexOf("--limit");
const LIMIT = limitIdx >= 0 ? Number(args[limitIdx + 1]) || 0 : 0;

const CONCURRENCY = 16;
const HOP_TIMEOUT_MS = 7000;
const OUTBOUND_TIMEOUT_MS = 4500;
const MAX_HOPS = 8;
const MAX_BYTES = 512 * 1024;
const CACHE_TTL_MS = 7 * 86400 * 1000;

const MOBILE_UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1";

const SKIP_SOURCE_RE = /^https?:\/\/(?:(?:www\.|mobile\.)?(?:x|twitter)\.com\/|pic\.(?:x|twitter)\.com\/)/i;
const X_INTERNAL_RE = /^https?:\/\/(?:(?:www\.|mobile\.)?(?:x|twitter)\.com\/|pic\.(?:x|twitter)\.com\/)/i;
const URL_IN_TEXT_RE = /https?:\/\/[^\s\u3000"'<>()）\]】」』]+/g;

const GENERIC_DOMAINS = new Set([
  "t.co", "bit.ly", "tinyurl.com", "x.gd", "is.gd", "ow.ly", "buff.ly", "goo.gl", "rebrand.ly", "shorturl.at", "rb.gy", "cutt.ly", "s.id", "qr.ae",
  "amzn.to", "amzn.asia", "amazon.co.jp", "www.amazon.co.jp", "amazon.jp", "www.amazon.jp", "amazon.com",
  "x.com", "www.x.com", "mobile.x.com", "twitter.com", "www.twitter.com", "mobile.twitter.com", "pic.twitter.com", "pic.x.com",
  "youtube.com", "www.youtube.com", "m.youtube.com", "youtu.be",
  "instagram.com", "www.instagram.com",
  "tiktok.com", "www.tiktok.com", "m.tiktok.com", "lite.tiktok.com", "vt.tiktok.com", "vm.tiktok.com",
  "line.me", "lin.ee", "liff.line.me", "page.line.me", "openchat.line.me",
  "lit.link", "linktr.ee", "profcard.info", "potofu.me", "bento.me", "bio.site", "carrd.co", "lnk.bio", "instabio.cc", "knoow.jp", "html.co.jp", "pomu.me", "linktree.com", "taplink.cc", "beacons.ai",
  "note.com", "marshmallow-qa.com", "peing.net", "mond.how", "odaibako.net", "wavebox.me",
  "pixiv.net", "www.pixiv.net", "twitch.tv", "www.twitch.tv", "twitcasting.tv", "nico.ms", "nicovideo.jp",
  "forms.gle", "docs.google.com", "drive.google.com", "google.com", "www.google.com", "play.google.com", "apps.apple.com", "itunes.apple.com", "apple.com",
  "dmm.co.jp", "www.dmm.co.jp", "al.dmm.co.jp", "video.dmm.co.jp", "book.dmm.co.jp", "dmm.com", "www.dmm.com",
  "mgstage.com", "www.mgstage.com", "aff.mgstage.com",
  "myfans.jp", "candfans.jp", "fantia.jp", "onlyfans.com", "fansly.com", "patreon.com", "booth.pm", "fanbox.cc", "skeb.jp", "dlsite.com", "www.dlsite.com",
  "discord.gg", "discord.com", "t.me", "telegram.me", "threads.net", "bsky.app", "facebook.com", "www.facebook.com", "reddit.com",
  "github.com", "gist.github.com", "qiita.com", "zenn.dev",
  "fc2.com", "video.fc2.com", "adult.contents.fc2.com", "live.fc2.com",
  "ameblo.jp", "blog.jp", "livedoor.jp", "hatenablog.com", "hatenablog.jp", "fc2.net",
  "yahoo.co.jp", "rakuten.co.jp", "a.r10.to", "hb.afl.rakuten.co.jp", "mercari.com", "jp.mercari.com",
  "giftee.com", "giftee.co", "spotify.com", "open.spotify.com", "music.apple.com", "soundcloud.com",
  "px.a8.net", "a8.net", "h.accesstrade.net", "accesstrade.net", "t.afi-b.com", "afi-b.com", "rentracks.jp", "www.rentracks.jp", "felmat.net", "fam-ad.com", "smart-c.jp", "adcrops.net", "j-a-net.jp", "zucks.co.jp", "circuit-x.jp",
  "pcmax.jp", "happymail.co.jp", "550909.com", "mintj.com", "194964.com", "wakuwakumail.com",
  "yay.space", "randomchat.jp", "saitousan.net",
  "wikipedia.org", "ja.wikipedia.org", "prtimes.jp", "nhk.or.jp", "nikkei.com",
  "cloudflare.com", "w3.org", "schema.org", "fonts.googleapis.com", "fonts.gstatic.com", "cdn.jsdelivr.net", "unpkg.com",
  "app.adjust.com", "app.appsflyer.com", "snssdk473824.onelink.me", "app-va.tiktokv.com", "threads.com", "taittsuu.com", "blog.livedoor.com", "blog.livedoor.jp", "m.twitch.tv", "pls.fans", "hoot.ne.jp", "appollo.jp", "download-campaign.com", "blogger.com", "feedly.com", "thebase.com", "pinterest.com", "jp.pinterest.com", "accounts.google.com", "services.amazon.co.jp",
]);

const HUB_DOMAINS = new Set([
  "lit.link", "linktr.ee", "profcard.info", "potofu.me", "bento.me", "bio.site", "carrd.co",
  "lnk.bio", "instabio.cc", "knoow.jp", "html.co.jp", "pomu.me", "taplink.cc", "beacons.ai",
]);

const SNS_DOMAINS = new Set([
  "m.youtube.com", "m.twitch.tv", "note.com", "threads.com", "taittsuu.com",
  "instagram.com", "www.instagram.com", "youtube.com", "www.youtube.com", "youtu.be",
  "twitch.tv", "www.twitch.tv", "pixiv.net", "www.pixiv.net", "threads.net", "bsky.app",
  "discord.gg", "discord.com", "marshmallow-qa.com", "peing.net", "mond.how", "wavebox.me",
  "twitcasting.tv", "spotify.com", "open.spotify.com", "facebook.com", "www.facebook.com",
]);

const ASSET_EXT_RE = /\.(?:png|jpe?g|gif|webp|svg|ico|css|js|woff2?|ttf|eot|mp4|webm|mp3|pdf|zip)(?:\?|$)/i;

export function normalizeUrl(raw) {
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

function getHost(urlStr) {
  try { return new URL(urlStr).hostname.toLowerCase(); } catch { return ""; }
}

function baseHost(host) {
  return (host || "").replace(/^www\./, "").toLowerCase();
}

function decodeHtmlEntities(s) {
  if (!s) return "";
  return s
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCharCode(Number(d)));
}

async function fetchHop(url, timeoutMs = HOP_TIMEOUT_MS) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      method: "GET",
      redirect: "manual",
      signal: ctrl.signal,
      headers: {
        "User-Agent": MOBILE_UA,
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "ja,en-US;q=0.9,en;q=0.8",
      },
    });
    const status = res.status;
    const location = res.headers.get("location");
    const contentType = (res.headers.get("content-type") || "").toLowerCase();

    if (status >= 300 && status < 400 && location) {
      try { await res.body?.cancel(); } catch {}
      let nextUrl = "";
      try { nextUrl = new URL(location, url).toString(); } catch {}
      return { status, location: nextUrl, contentType, body: "" };
    }

    if (!contentType.includes("text/") && !contentType.includes("html") && !contentType.includes("xml") && !contentType.includes("json")) {
      try { await res.body?.cancel(); } catch {}
      return { status, location: "", contentType, body: "" };
    }

    const reader = res.body?.getReader();
    if (!reader) return { status, location: "", contentType, body: "" };
    const chunks = [];
    let total = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      total += value.byteLength;
      if (total >= MAX_BYTES) {
        try { await reader.cancel(); } catch {}
        break;
      }
    }
    const buf = Buffer.concat(chunks);
    return { status, location: "", contentType, body: buf.toString("utf8") };
  } catch (err) {
    return { status: 0, location: "", contentType: "", body: "", error: err?.name === "AbortError" ? "timeout" : String(err?.code || err?.message || err).slice(0, 80) };
  } finally {
    clearTimeout(timer);
  }
}

function extractClientRedirect(html, currentUrl) {
  if (!html) return "";
  const metaRe = /<meta[^>]+http-equiv=["']?refresh["']?[^>]+content=["']?\s*\d*\s*;\s*url=([^"'>\s]+)["']?/i;
  const metaRe2 = /<meta[^>]+content=["']?\s*\d*\s*;\s*url=([^"'>\s]+)["']?[^>]+http-equiv=["']?refresh["']?/i;
  const m = metaRe.exec(html) || metaRe2.exec(html);
  if (m && m[1]) {
    const target = decodeHtmlEntities(m[1].trim().replace(/^['"]|['"]$/g, ""));
    try {
      const abs = new URL(target, currentUrl).toString();
      if (abs !== currentUrl) return abs;
    } catch {}
  }

  // Hidden redirect input (e.g. ticffer.org: <input type="hidden" id="redirect_to_url" value="https://..." />)
  const hiddenM =
    /<input[^>]+(?:id|name)=["'][^"']*redirect[^"']*["'][^>]+value=["'](https?:\/\/[^"']+)["']/i.exec(html) ||
    /<input[^>]+value=["'](https?:\/\/[^"']+)["'][^>]+(?:id|name)=["'][^"']*redirect[^"']*["']/i.exec(html);
  if (hiddenM && hiddenM[1]) {
    const target = decodeHtmlEntities(hiddenM[1].trim());
    if (target !== currentUrl && !ASSET_EXT_RE.test(target)) {
      try { return new URL(target, currentUrl).toString(); } catch {}
    }
  }

  // linkmisty.com click-through CTA (?lm_go=1)
  try {
    const cu = new URL(currentUrl);
    const ch = baseHost(cu.hostname);
    if (ch === "linkmisty.com" && !cu.searchParams.has("lm_go") && /lm_go=1/i.test(html)) {
      cu.searchParams.set("lm_go", "1");
      return cu.toString();
    }
  } catch {}

  if (html.length < 65000) {
    // JS query-param self-redirect (e.g. share-link.me: u.searchParams.set("hjs","1");location.replace(u.toString()))
    const spM = /searchParams\.set\(\s*["']([a-zA-Z0-9_-]{1,24})["']\s*,\s*["']([a-zA-Z0-9_-]{1,24})["']\s*\)[\s\S]{0,160}location\.(?:replace|assign|href)/i.exec(html);
    if (spM) {
      try {
        const cu = new URL(currentUrl);
        if (cu.searchParams.get(spM[1]) !== spM[2]) {
          cu.searchParams.set(spM[1], spM[2]);
          return cu.toString();
        }
      } catch {}
    }

    const jsPatterns = [
      /(?:window\.|top\.|self\.|document\.)?location\.replace\(\s*["'](https?:\/\/[^"'\s]+)["']\s*\)/i,
      /(?:window\.|top\.|self\.|document\.)?location(?:\.href)?\s*=\s*["'](https?:\/\/[^"'\s]+)["']/i,
      /location\.assign\(\s*["'](https?:\/\/[^"'\s]+)["']\s*\)/i,
    ];
    for (const re of jsPatterns) {
      const jm = re.exec(html);
      if (jm && jm[1]) {
        const target = jm[1].replace(/\\\//g, "/");
        if (target !== currentUrl && !ASSET_EXT_RE.test(target)) {
          try { return new URL(target, currentUrl).toString(); } catch {}
        }
      }
    }
  }
  return "";
}

function parseHtmlMetaAndLinks(html, baseUrl) {
  if (!html) return { title: "", ogTitle: "", ogDesc: "", canonical: "", outboundLinks: [], textSnippet: "" };
  const titleM = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html);
  const title = decodeHtmlEntities((titleM?.[1] || "").replace(/\s+/g, " ").trim()).slice(0, 180);

  const metaContent = (prop) => {
    const r1 = new RegExp("<meta[^>]+(?:property|name)=[\"']" + prop + "[\"'][^>]+content=[\"']([^\"']+)[\"']", "i");
    const r2 = new RegExp("<meta[^>]+content=[\"']([^\"']+)[\"'][^>]+(?:property|name)=[\"']" + prop + "[\"']", "i");
    const m = r1.exec(html) || r2.exec(html);
    return decodeHtmlEntities((m?.[1] || "").replace(/\s+/g, " ").trim()).slice(0, 220);
  };

  const ogTitle = metaContent("og:title");
  const ogDesc = metaContent("og:description") || metaContent("description");
  const canonM = /<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']+)["']/i.exec(html);
  const canonical = canonM?.[1] ? decodeHtmlEntities(canonM[1].trim()) : "";

  const baseH = baseHost(getHost(baseUrl));
  const linkSet = new Set();

  const addCandidate = (raw) => {
    if (!raw) return;
    const dec = decodeHtmlEntities(raw.replace(/\\\//g, "/").replace(/\\u002F/gi, "/").trim());
    if (!/^https?:\/\//i.test(dec)) return;
    if (ASSET_EXT_RE.test(dec)) return;
    try {
      const u = new URL(dec);
      const h = baseHost(u.hostname);
      if (!h || h === baseH) return;
      if (["w3.org", "schema.org", "ogp.me", "googleapis.com", "gstatic.com", "cloudflare.com", "googletagmanager.com", "google-analytics.com", "doubleclick.net", "facebook.net", "apple.com", "sentry.io", "newrelic.com", "jsdelivr.net", "unpkg.com"].some(d => h === d || h.endsWith("." + d))) return;
      if (X_INTERNAL_RE.test(dec)) return;
      u.hash = "";
      linkSet.add(u.toString());
    } catch {}
  };

  const aRe = /<a[^>]+href=["'](https?:\/\/[^"'#\s]+)["']/gi;
  let am;
  while ((am = aRe.exec(html)) !== null) addCandidate(am[1]);

  const nextM = /<script[^>]+id=["']__NEXT_DATA__["'][^>]*>([\s\S]*?)<\/script>/i.exec(html);
  if (nextM && nextM[1]) {
    const jsonUrlRe = /https?:\\?\/\\?\/[^"'\s\\<>]+/g;
    let jm;
    while ((jm = jsonUrlRe.exec(nextM[1])) !== null) addCandidate(jm[0]);
  }
  // data-url / data-href / onclick redirect URLs
  const attrUrlRe = /(?:data-(?:url|href|link|redirect)|onclick)=["'][^"']*?(https?:\/\/[^"'\s<>()]+)["']/gi;
  let atm;
  while ((atm = attrUrlRe.exec(html)) !== null) addCandidate(atm[1]);

  if (HUB_DOMAINS.has(baseH) || linkSet.size < 4 || html.includes("__next_f") || html.includes("__NUXT__")) {
    const unescaped = html.replace(/\\"/g, '"').replace(/\\\//g, "/").replace(/\\u002F/gi, "/");
    const jsonPropRe = /"(?:url|href|link|targetUrl|redirectUrl|destination|urlLink|externalUrl|buttonUrl)"\s*:\s*"(https?:\/\/[^"'\s<>]+)"/gi;
    let pm;
    while ((pm = jsonPropRe.exec(unescaped)) !== null) addCandidate(pm[1]);
  }

  const stripped = html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 6000);

  return { title, ogTitle, ogDesc, canonical, outboundLinks: [...linkSet].slice(0, 30), textSnippet: stripped };
}

function isRegularTikTokContentUrl(u) {
  if (!u || typeof u !== "string") return false;
  if (/tiktok\.com\/ug\/incentive\//i.test(u)) return false;
  return /^https?:\/\/(?:www\.|m\.)?tiktok\.com\/@[^/?#]+(?:\/(?:video|live|photo)(?:\/|\?|$)|\/?(?:\?|$))/i.test(u) ||
    /^https?:\/\/(?:www\.|m\.)?tiktok\.com\/share\/(?:live|video)\//i.test(u);
}

function isStrictTikTokLiteUrl(u) {
  if (!u || typeof u !== "string") return false;
  if (isRegularTikTokContentUrl(u)) return false;
  if (/tiktok\.com\/ug\/incentive\//i.test(u)) return true;
  if (/snssdk473824\.onelink\.me/i.test(u)) return true;
  if (/com\.zhiliaoapp\.musically\.go/i.test(u)) return true;
  if (/apps\.apple\.com\/[^"'\s]*(?:id1485282297|id1661547119|tiktok-lite)/i.test(u)) return true;
  if (/^https?:\/\/lite\.tiktok\.com(?:\/|$)/i.test(u)) return true;
  return false;
}

function hasNonTikTokIntermediary(chain = []) {
  return (chain || []).some(u => {
    const h = baseHost(getHost(u));
    return h && h !== "t.co" && !h.endsWith("tiktok.com") && !h.endsWith("tiktokv.com");
  });
}

function detectTikTokLite({ chain = [], finalUrl = "", outboundLinks = [], resolvedOutbounds = [] }) {
  // Never flag a regular TikTok video/live/profile share as a TikTok Lite invite funnel
  if (isRegularTikTokContentUrl(finalUrl)) {
    return { isTikTokLite: false, tiktokLiteUrl: "", tiktokLiteVia: "" };
  }

  const finalH = baseHost(getHost(finalUrl));
  const isHub = HUB_DOMAINS.has(finalH);

  // 1. Direct or redirect chain to TikTok Lite
  if (isStrictTikTokLiteUrl(finalUrl)) {
    const via = hasNonTikTokIntermediary(chain) ? "redirect" : "direct";
    return { isTikTokLite: true, tiktokLiteUrl: finalUrl, tiktokLiteVia: via };
  }
  const chainMatch = (chain || []).find(u => isStrictTikTokLiteUrl(u));
  if (chainMatch) {
    const via = hasNonTikTokIntermediary(chain) ? "redirect" : "direct";
    return { isTikTokLite: true, tiktokLiteUrl: chainMatch, tiktokLiteVia: via };
  }

  // 2. Outbound links resolved from an LP or link-in-bio page
  const resolvedSourceMap = new Map();
  for (const o of resolvedOutbounds || []) {
    if (o.sourceUrl) resolvedSourceMap.set(o.sourceUrl, o);
    if (isRegularTikTokContentUrl(o.finalUrl)) continue;
    if (isStrictTikTokLiteUrl(o.finalUrl)) {
      return { isTikTokLite: true, tiktokLiteUrl: o.finalUrl, tiktokLiteVia: isHub ? "bio-link" : "lp-button" };
    }
    const oChainMatch = (o.chain || []).find(u => isStrictTikTokLiteUrl(u));
    if (oChainMatch) {
      return { isTikTokLite: true, tiktokLiteUrl: oChainMatch, tiktokLiteVia: isHub ? "bio-link" : "lp-button" };
    }
  }

  // 3. Unresolved outbound links directly pointing to TikTok Lite
  for (const u of outboundLinks || []) {
    if (!isStrictTikTokLiteUrl(u)) continue;
    const res = resolvedSourceMap.get(u);
    if (res && isRegularTikTokContentUrl(res.finalUrl)) continue;
    return { isTikTokLite: true, tiktokLiteUrl: u, tiktokLiteVia: isHub ? "bio-link" : "lp-button" };
  }

  return { isTikTokLite: false, tiktokLiteUrl: "", tiktokLiteVia: "" };
}

function classifyDestinations({ chain, finalUrl, title, ogTitle, ogDesc, textSnippet, outboundLinks, resolvedOutbounds }) {
  const allUrls = [
    ...(chain || []),
    finalUrl || "",
    ...(outboundLinks || []),
    ...(resolvedOutbounds || []).flatMap(o => [o.sourceUrl, o.finalUrl, ...(o.chain || [])]),
  ].filter(Boolean);

  const allUrlsLower = allUrls.join(" ").toLowerCase();
  const metaText = [title, ogTitle, ogDesc, ...(resolvedOutbounds || []).map(o => o.title || "")].filter(Boolean).join(" ");
  const fullText = [metaText, (textSnippet || "").slice(0, 3000)].join(" ");

  const dests = new Set();

  if (finalUrl && X_INTERNAL_RE.test(finalUrl) && outboundLinks.length === 0) {
    return { destTypes: ["X内部"], isTikTokLite: false };
  }

  const { isTikTokLite, tiktokLiteUrl, tiktokLiteVia } = detectTikTokLite({
    chain,
    finalUrl,
    outboundLinks,
    resolvedOutbounds,
  });
  if (isTikTokLite) dests.add("TikTok Lite");

  if (
    /randomchat|yay\.space|himachat|saitousan|orca\.jp|chat\.jp\/random|hoot\.ne\.jp|twostrangers\.social|futari-chat|jimotalk/i.test(allUrlsLower) ||
    /(?:ランダムチャット|ランチャ|ひまチャット|斎藤さん|オルカ|ひまトーク|ランダム通話|匿名チャット|知らない誰かと)/i.test(metaText + " " + (textSnippet || "").slice(0, 1500))
  ) dests.add("ランダムチャット");

  if (/mgstage\.com|mgs_affiliate|aff\.mgstage\.com/i.test(allUrlsLower) || /MGS動画|mgstage/i.test(metaText)) {
    dests.add("MGS動画アフィ");
  }

  if (/al\.dmm\.co\.jp|dmm\.co\.jp|fanza|video\.dmm\.co\.jp|book\.dmm\.co\.jp/i.test(allUrlsLower) || /FANZA|DMM\.R18|DMM動画/i.test(metaText)) {
    dests.add("FANZA・DMMアフィ");
  }

  if (
    /pcmax|happymail|550909\.com|mintj\.com|jmail|194964\.com|ikukuru|wakuwakumail|px\.a8\.net|a8\.net|accesstrade|afi-b\.com|rentracks|felmat|fam-ad|circuit-x|smart-c|adcrops|j-a-net|zucks|maist|adlantis|adtrack|ad-nex|adnex|appollo\.jp|deaiappnews\.com|matching-jp\.com|linematchapp\.com/i.test(allUrlsLower) ||
    /(?:ハッピーメール|ワクワクメール|PCMAX|イククル|ミントC|Jメール|出会い系|セフレ募集|大人募集|ママ活|パパ活アプリ|スワイプマッチング|えちえちアプリ|人気ビデオ通話アプリ)/i.test(metaText)
  ) dests.add("出会い系ASP");

  if (
    /myfans\.jp|candfans\.jp|fantia\.jp|onlyfans\.com|fansly\.com|patreon\.com|adult\.contents\.fc2\.com|gcolle\.net|pls\.fans/i.test(allUrlsLower) ||
    /(?:myfans|CandFans|Fantia|OnlyFans|ファンクラブ|有料動画|限定公開)/i.test(metaText)
  ) dests.add("ファンサイト");

  if (/line\.me|lin\.ee|liff\.line\.me/i.test(allUrlsLower) || /LINE公式|LINE追加|友だち追加/i.test(metaText)) {
    dests.add("LINE誘導");
  }

  if (
    /vi-vo\.jp|berry-live|chatpia|dxlive|job\.mocom\.mobi|mocom\.mobi|famu\.jp|girlschat|angel-live|madamlive|chatlady|merure/i.test(allUrlsLower) ||
    /(?:メールレディ|チャットレディ|メルレ|チャトレ|モコム|ビーボ|ライブチャット出演|日払い.*チャット|おなライブ|ライブ配信アプリ)/i.test(metaText)
  ) dests.add("メルレ・チャトレ");

  if (/amazon\.(?:co\.jp|jp)\/(?:hz\/wishlist|gp\/registry)|amzn\.asia\/|giftee\.(?:com|co)/i.test(allUrlsLower) || /ほしい物リスト|ほしいものリスト|Amazon Wishlist/i.test(metaText)) {
    dests.add("ほしいものリスト");
  }

  if (dests.size === 0) {
    const finalH = baseHost(getHost(finalUrl));
    if (HUB_DOMAINS.has(finalH)) dests.add("リンク集");
    else if (SNS_DOMAINS.has(finalH) || /tiktok\.com/i.test(finalH)) dests.add("SNS・動画");
    else if (finalH) dests.add("その他LP");
  }

  return { destTypes: [...dests], isTikTokLite, tiktokLiteUrl, tiktokLiteVia };
}

function extractAffKeys({ chain, finalUrl, outboundLinks, resolvedOutbounds }) {
  const keys = new Set();
  const allUrls = [
    ...(chain || []),
    finalUrl || "",
    ...(outboundLinks || []),
    ...(resolvedOutbounds || []).flatMap(o => [o.sourceUrl, o.finalUrl, ...(o.chain || [])]),
  ].filter(Boolean);

  for (const raw of allUrls) {
    let u;
    try { u = new URL(raw); } catch { continue; }
    const h = baseHost(u.hostname);
    const p = u.pathname.replace(/\/+$/, "");

    if (h === "lite.tiktok.com" || h === "vt.tiktok.com" || h === "vm.tiktok.com" || h === "tiktok.com") {
      const uid = u.searchParams.get("user_id");
      if (uid && /^\d{8,}$/.test(uid)) keys.add("tiktok_lite_user:" + uid);
      const ucode = u.searchParams.get("u_code");
      if (ucode && ucode.length >= 6) keys.add("tiktok_lite_ucode:" + ucode);
      if (h !== "tiktok.com" || p.startsWith("/t/")) {
      const m = /^\/t\/([A-Za-z0-9_-]{5,30})/.exec(p) || /^\/([A-Za-z0-9_-]{6,20})$/.exec(p);
      if (m) keys.add("tiktok_lite_code:" + m[1]);
      const inv = u.searchParams.get("invitationCode") || u.searchParams.get("invite_code") || u.searchParams.get("r_code");
      if (inv && inv.length >= 4) keys.add("tiktok_lite_code:" + inv);
      }
    }

    if (h.endsWith("mgstage.com")) {
      const aff = u.searchParams.get("aff") || u.searchParams.get("af") || u.searchParams.get("a_id") || u.searchParams.get("aff_id");
      if (aff) keys.add("mgs_aff:" + aff);
    }

    if (h.endsWith("dmm.co.jp") || h.endsWith("dmm.com")) {
      const af = u.searchParams.get("af_id") || u.searchParams.get("affi_id");
      if (af) keys.add("dmm_aff:" + af);
    }

    if (/a8\.net|accesstrade|afi-b\.com|rentracks|felmat|fam-ad|circuit-x|smart-c|adcrops|j-a-net|zucks|pcmax|happymail|mintj|550909|194964|mocom/i.test(h)) {
      const idParam = u.searchParams.get("a8mat") || u.searchParams.get("sid") || u.searchParams.get("pid") || u.searchParams.get("mid") || u.searchParams.get("aid") || u.searchParams.get("aff_id") || u.searchParams.get("af_id") || u.searchParams.get("site_id") || u.searchParams.get("media_id") || u.searchParams.get("cid") || u.searchParams.get("s") || u.searchParams.get("id");
      if (idParam && idParam.length >= 3) keys.add("asp_id:" + h + ":" + idParam);
    }

    if (HUB_DOMAINS.has(h) || ["myfans.jp", "candfans.jp", "fantia.jp", "lin.ee", "line.me"].includes(h)) {
      if (p && p.length >= 2 && p !== "/ja" && p !== "/en") {
        keys.add("hub:" + h + p.toLowerCase());
      }
    }

    if (h && h.includes(".") && !GENERIC_DOMAINS.has(h) && !/(?:\.twitter\.com|\.x\.com|\.google\.com|\.apple\.com|\.tiktok\.com|\.tiktokv\.com|\.onelink\.me|\.youtube\.com|\.amazon\.co\.jp|\.dmm\.com|\.dmm\.co\.jp|\.fanza\.jp|\.lp-note\.com|\.help-note\.com|\.hatenablog\.com|\.livedoor\.jp|\.blog\.jp|\.blog\.fc2\.com|\.neocities\.org)$/i.test(h)) {
      const isFinal = raw === finalUrl;
      keys.add((isFinal ? "final_host:" : "redir_domain:") + h);
    }
  }
  return [...keys];
}

async function resolveOutboundQuick(url) {
  const chain = [url];
  let cur = url;
  let lastStatus = 0;
  let title = "";
  for (let hop = 0; hop < 4; hop++) {
    const res = await fetchHop(cur, OUTBOUND_TIMEOUT_MS);
    lastStatus = res.status;
    if (res.location && !chain.includes(res.location)) {
      chain.push(res.location);
      cur = res.location;
      if (X_INTERNAL_RE.test(cur)) break;
      continue;
    }
    if (res.body) {
      const clientRedir = extractClientRedirect(res.body, cur);
      if (clientRedir && !chain.includes(clientRedir)) {
        chain.push(clientRedir);
        cur = clientRedir;
        continue;
      }
      const tm = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(res.body);
      title = decodeHtmlEntities((tm?.[1] || "").replace(/\s+/g, " ").trim()).slice(0, 120);
    }
    break;
  }
  return { sourceUrl: url, finalUrl: cur, finalDomain: baseHost(getHost(cur)), status: lastStatus, title, chain };
}

async function resolveSingleUrl(sourceUrl) {
  const chain = [sourceUrl];
  let cur = sourceUrl;
  let lastStatus = 0;
  let lastError = "";
  let finalHtml = "";

  for (let hop = 0; hop < MAX_HOPS; hop++) {
    if (hop > 0 && X_INTERNAL_RE.test(cur)) break;
    const res = await fetchHop(cur, HOP_TIMEOUT_MS);
    lastStatus = res.status;
    if (res.error) {
      lastError = res.error;
      break;
    }
    if (res.location && !chain.includes(res.location)) {
      chain.push(res.location);
      cur = res.location;
      if (X_INTERNAL_RE.test(cur)) break;
      continue;
    }
    if (res.body) {
      const clientRedir = extractClientRedirect(res.body, cur);
      if (clientRedir && !chain.includes(clientRedir)) {
        chain.push(clientRedir);
        cur = clientRedir;
        if (X_INTERNAL_RE.test(cur)) break;
        continue;
      }
      finalHtml = res.body;
    }
    break;
  }

  const finalDomain = baseHost(getHost(cur));
  const parsed = parseHtmlMetaAndLinks(finalHtml, cur);

  const PRIORITY_OUTBOUND_RE = /lite\.tiktok\.com|tiktok\.com\/(?:t\/|ug\/incentive)|snssdk473824|linkmisty|gofile\.|link-short|share-link|bit\.ly|x\.gd|tinyurl|lnk-to|ticffer|lin\.ee|amzn|dmm|mgstage|a8\.net|accesstrade|afi-b|rentracks|felmat|fam-ad|smart-c/i;
  const promisingOutbounds = parsed.outboundLinks.filter(u => {
    if (PRIORITY_OUTBOUND_RE.test(u)) return true;
    const h = baseHost(getHost(u));
    if (!h || SNS_DOMAINS.has(h)) return false;
    return true;
  }).sort((a, b) => (PRIORITY_OUTBOUND_RE.test(b) ? 1 : 0) - (PRIORITY_OUTBOUND_RE.test(a) ? 1 : 0)).slice(0, 8);

  const resolvedOutbounds = [];
  if (promisingOutbounds.length > 0 && !X_INTERNAL_RE.test(cur)) {
    const shouldFollowOutbounds = HUB_DOMAINS.has(finalDomain) || !GENERIC_DOMAINS.has(finalDomain) || promisingOutbounds.some(u => /bit\.ly|x\.gd|tinyurl|lnk-to|linkmisty|tiktok|amzn|dmm|mgstage|a8|accesstrade|afi-b|rentracks|felmat|fam-ad|smart-c|lin\.ee/i.test(u));
    if (shouldFollowOutbounds) {
      const outRes = await Promise.all(promisingOutbounds.map(u => resolveOutboundQuick(u)));
      resolvedOutbounds.push(...outRes);
    }
  }

  const { destTypes, isTikTokLite, tiktokLiteUrl, tiktokLiteVia } = classifyDestinations({
    chain, finalUrl: cur, title: parsed.title, ogTitle: parsed.ogTitle, ogDesc: parsed.ogDesc,
    textSnippet: parsed.textSnippet, outboundLinks: parsed.outboundLinks, resolvedOutbounds,
  });

  const affKeys = extractAffKeys({ chain, finalUrl: cur, outboundLinks: parsed.outboundLinks, resolvedOutbounds });

  const outboundDomains = [...new Set([
    ...parsed.outboundLinks.map(u => baseHost(getHost(u))),
    ...resolvedOutbounds.map(o => o.finalDomain),
  ].filter(Boolean))].slice(0, 15);

  return {
    resolvedAt: new Date().toISOString(),
    status: lastStatus,
    error: lastError || undefined,
    chain,
    finalUrl: cur,
    finalDomain,
    title: parsed.ogTitle || parsed.title || "",
    destTypes,
    outboundDomains,
    outboundSample: resolvedOutbounds.slice(0, 4).map(o => ({ url: o.finalUrl, domain: o.finalDomain, title: o.title })),
    affKeys,
    isTikTokLite,
    tiktokLiteUrl: tiktokLiteUrl || undefined,
    tiktokLiteVia: tiktokLiteVia || undefined,
  };
}

export function collectExternalUrls(hist) {
  const urls = new Set();
  const add = (raw) => {
    const norm = normalizeUrl(raw);
    if (!norm || SKIP_SOURCE_RE.test(norm)) return;
    urls.add(norm);
  };
  for (const p of hist.posts || []) {
    for (const u of p.expandedUrls || []) add(u);
    for (const u of p.urls || []) add(typeof u === "string" ? u : u?.expanded_url || u?.url);
    for (const m of (p.text || "").match(URL_IN_TEXT_RE) || []) add(m);
  }
  for (const a of hist.accounts || []) {
    add(a.url);
    for (const u of a.bioUrls || []) add(u);
    for (const m of (a.description || "").match(URL_IN_TEXT_RE) || []) add(m);
  }
  return [...urls];
}

export async function runResolveLinks({ force = false, limit = 0, reclassify = false, refreshLps = false } = {}) {
  if (reclassify && fs.existsSync(CACHE_PATH)) {
    const cache = JSON.parse(fs.readFileSync(CACHE_PATH, "utf8"));
    const destCounts = {};
    let tt = 0;
    for (const [u, e] of Object.entries(cache)) {
      const outUrls = (e.outboundSample || []).map(o => o.url).filter(Boolean);
      const { destTypes, isTikTokLite, tiktokLiteUrl, tiktokLiteVia } = classifyDestinations({
        chain: e.chain || [u],
        finalUrl: e.finalUrl || u,
        title: e.title || "",
        ogTitle: "",
        ogDesc: "",
        textSnippet: (e.outboundDomains || []).join(" "),
        outboundLinks: outUrls,
        resolvedOutbounds: (e.outboundSample || []).map(o => ({ sourceUrl: o.url, finalUrl: o.url, title: o.title || "", chain: [o.url] })),
      });
      const affKeys = extractAffKeys({
        chain: e.chain || [u],
        finalUrl: e.finalUrl || u,
        outboundLinks: outUrls,
        resolvedOutbounds: (e.outboundSample || []).map(o => ({ sourceUrl: o.url, finalUrl: o.url, chain: [o.url] })),
      });
      e.destTypes = destTypes;
      e.isTikTokLite = isTikTokLite;
      if (tiktokLiteUrl) e.tiktokLiteUrl = tiktokLiteUrl; else delete e.tiktokLiteUrl;
      if (tiktokLiteVia) e.tiktokLiteVia = tiktokLiteVia; else delete e.tiktokLiteVia;
      e.affKeys = affKeys;
      if (isTikTokLite) tt++;
      for (const d of destTypes) destCounts[d] = (destCounts[d] || 0) + 1;
    }
    fs.writeFileSync(CACHE_PATH, JSON.stringify(cache, null, 2));
    console.log("[resolve-links] Reclassified", Object.keys(cache).length, "entries. TikTok Lite:", tt, "destCounts:", JSON.stringify(destCounts));
    return { reclassified: Object.keys(cache).length, tiktokLiteCount: tt, destCounts };
  }
  if (!fs.existsSync(HISTORY_PATH)) throw new Error("history.json not found at " + HISTORY_PATH);
  const hist = JSON.parse(fs.readFileSync(HISTORY_PATH, "utf8"));
  const cache = fs.existsSync(CACHE_PATH) ? JSON.parse(fs.readFileSync(CACHE_PATH, "utf8")) : {};

  const allUrls = collectExternalUrls(hist);
  const now = Date.now();
  const SHORTENER_OR_LP_RE = /linkmisty|share-link|ticffer|gofile\.|link-short|li1\.app|short-net|lit\.link|linktr\.ee|profcard|potofu|carrd|x\.gd|bit\.ly|tinyurl|is\.gd|cutt\.ly|rb\.gy|shorturl|lnk-to|lite\.tiktok\.com|vt\.tiktok\.com|vm\.tiktok\.com/i;
  let toFetch = allUrls.filter(u => {
    if (force) return true;
    const entry = cache[u];
    if (!entry || !entry.resolvedAt) return true;
    if (refreshLps) {
      const dt = entry.destTypes || [];
      if (dt.includes("その他LP") || dt.includes("リンク集") || dt.includes("TikTok Lite") || entry.isTikTokLite) return true;
      if (SHORTENER_OR_LP_RE.test(u) || SHORTENER_OR_LP_RE.test(entry.finalUrl || "")) return true;
      if (!entry.status || entry.status >= 400) return true;
    }
    return (now - new Date(entry.resolvedAt).getTime()) > CACHE_TTL_MS;
  });

  if (limit > 0) toFetch = toFetch.slice(0, limit);
  console.log("[resolve-links] Total unique external URLs:", allUrls.length, "cached fresh:", allUrls.length - toFetch.length, "to resolve:", toFetch.length);

  let done = 0;
  let idx = 0;
  const startMs = Date.now();

  async function worker() {
    while (idx < toFetch.length) {
      const myIdx = idx++;
      const url = toFetch[myIdx];
      cache[url] = await resolveSingleUrl(url);
      done++;
      if (done % 100 === 0 || done === toFetch.length) {
        const sec = ((Date.now() - startMs) / 1000).toFixed(1);
        console.log("[resolve-links] Progress:", done + "/" + toFetch.length, "(" + sec + "s)");
      }
    }
  }

  const workers = Array.from({ length: Math.min(CONCURRENCY, Math.max(1, toFetch.length)) }, () => worker());
  await Promise.all(workers);

  fs.writeFileSync(CACHE_PATH, JSON.stringify(cache, null, 2));

  const destCounts = {};
  let okCount = 0;
  let xInternalCount = 0;
  let tiktokLiteCount = 0;
  for (const u of allUrls) {
    const e = cache[u];
    if (!e) continue;
    if ((e.status >= 200 && e.status < 400) || (e.destTypes || []).includes("X内部")) okCount++;
    if ((e.destTypes || []).includes("X内部")) xInternalCount++;
    if (e.isTikTokLite) tiktokLiteCount++;
    for (const d of e.destTypes || []) destCounts[d] = (destCounts[d] || 0) + 1;
  }

  const summary = {
    totalUrls: allUrls.length,
    resolvedNow: toFetch.length,
    okCount,
    xInternalCount,
    externalNonXCount: allUrls.length - xInternalCount,
    tiktokLiteCount,
    destCounts,
    elapsedSec: Number(((Date.now() - startMs) / 1000).toFixed(1)),
  };
  console.log("[resolve-links] Summary:", JSON.stringify(summary, null, 2));
  return summary;
}

if (import.meta.url === "file://" + process.argv[1]) {
  runResolveLinks({ force: FORCE, limit: LIMIT, reclassify: RECLASSIFY, refreshLps: REFRESH_LPS }).catch(err => {
    console.error(err);
    process.exit(1);
  });
}
