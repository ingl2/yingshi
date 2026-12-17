// AI短剧 / AI漫剧 专用订阅生成脚本（与主订阅 libretv-sources*.json 完全独立）
// 输出：ai-drama-sources.json（单文件，LibreTV-SourceList v2）
import { writeFileSync } from "node:fs";

// name / api / 该站专属短剧分类 / 排序
const CANDIDATES = [
  { name: "魔都资源(AI漫剧42/短剧38)", api: "https://mdzyapi.com/api.php/provide/vod", cat: "42:AI漫剧 38:短剧", total: 93479, rank: 0 },
  { name: "百度资源(ai短剧54)", api: "https://api.apibdzy.com/api.php/provide/vod", cat: "54:ai短剧", total: 50134, rank: 1 },
  { name: "精品资源(AI短剧42)", api: "https://www.jingpinx.com/api.php/provide/vod", cat: "42:AI短剧", total: 72621, rank: 2, adult: true },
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
  out.push({ name: c.name, api: base, isAdult: !!c.adult, sort: c.rank });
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