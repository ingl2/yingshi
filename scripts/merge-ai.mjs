// AI短剧 / AI漫剧 专用订阅生成脚本（与主订阅 libretv-sources*.json 完全独立）
// 输出：ai-drama-sources.json（单文件，LibreTV-SourceList v2）
import { writeFileSync } from "node:fs";

// name / api / 该站专属短剧分类 / 排序
const CANDIDATES = [
  { name: "魔都资源(AI漫剧42/短剧38)", api: "https://mdzyapi.com/api.php/provide/vod", cat: "42:AI漫剧 38:短剧", total: 93479, rank: 0 },
  { name: "百度资源(ai短剧54)", api: "https://api.apibdzy.com/api.php/provide/vod", cat: "54:ai短剧", total: 50134, rank: 1 },
  { name: "精品资源(AI短剧42)", api: "https://www.jingpinx.com/api.php/provide/vod", cat: "42:AI短剧", total: 72621, rank: 2, adult: true },
  { name: "JP98资源(AI短剧57)", api: "https://jp98.vip/api.php/provide/vod/", cat: "57:AI短剧", total: 8294, rank: 3, adult: true },
  { name: "黄色仓库(AI短剧43)", api: "https://hsckzy.vip/api.php/provide/vod/", cat: "43:AI短剧 29:AI换脸", total: 72711, rank: 4, adult: true },
  { name: "麒麟短剧(漫剧63)", api: "https://api.wujinapi.me/api.php/provide/vod", cat: "41:短剧 62:擦边短剧 63:漫剧", total: 127579, rank: 5, adult: false },
  { name: "新浪资源(AI漫剧57)", api: "https://api.xinlangapi.com/xinlangapi.php/provide/vod", cat: "24:短剧 56:擦边短剧 57:AI漫剧", total: 121237, rank: 6, adult: false },
  { name: "牛牛资源(短剧漫剧)", api: "https://api.niuniuzy.me/api.php/provide/vod", cat: "54:爽文短剧 73:擦边短剧 75:漫剧", total: 127252, rank: 7, adult: false },
  { name: "优质资源(AI漫剧117)", api: "https://api.yzzy-api.com/inc/apijson.php", cat: "83:短剧大全 95:漫剧 117:AI漫剧", total: 111933, rank: 8, adult: false },
  { name: "U酷影视(短剧32)", api: "https://api.ukuapi88.com/api.php/provide/vod", cat: "32:短剧", total: 62296, rank: 9, adult: false },
  { name: "OK资源网(擦边短剧73)", api: "https://api.okzyw.net/api.php/provide/vod", cat: "73:擦边短剧 75:漫剧", total: 127207, rank: 10, adult: false },
];

async function fetchJson(url, timeout = 20000) {
  const ac = new AbortController();
  const t = setTimeout(() => ac.abort(), timeout);
  try {
    const r = await fetch(url, { signal: ac.signal, headers: { "user-agent": "Mozilla/5.0" } });
    const text = await r.text();
    return JSON.parse(text.replace(/,(\s*[}\]])/g, "$1"));
  } finally { clearTimeout(t); }
}

async function probe(base) {
  try {
    const j = await fetchJson(base + "?ac=detail&pg=1");
    if (!j || j.code !== 1) return { ok: false, reason: "code=" + (j && j.code) };
    const list = Array.isArray(j.list) ? j.list : [];
    if (!list.length) return { ok: false, reason: "list为空" };
    const withPlay = list.filter(x => x.vod_play_url || x.vod_play_from).length;
    return { ok: withPlay > 0, reason: "total=" + j.total + " 首条=" + (list[0].vod_name || "") + " 带播放链=" + withPlay + "/" + list.length };
  } catch (e) { return { ok: false, reason: e.message }; }
}

const out = [];
const seen = new Set();
for (const c of CANDIDATES.sort((a, b) => a.rank - b.rank)) {
  const base = c.api.replace(/\/+$/, "");
  if (seen.has(base)) continue;
  const p = await probe(base);
  console.log("[" + c.name + "] " + (p.ok ? "OK " : "FAIL ") + p.reason);
  if (!p.ok) continue;
  seen.add(base);
  out.push({ name: c.name, url: base, isAdult: !!c.adult, sort: c.rank });
}

const doc = {
  version: 2,
  generatedAt: new Date().toISOString(),
  note: "AI短剧 / AI漫剧 专用数据源，与主订阅分离；分类号：魔都42=AI漫剧 38=短剧，百度54=ai短剧",
  sources: out.map(({ sort, ...rest }) => rest),
  liveSources: [],
};
writeFileSync(new URL("../ai-drama-sources.json", import.meta.url), JSON.stringify(doc, null, 2) + "\n");
console.log("完成：输出 " + out.length + " 个源 -> ai-drama-sources.json");