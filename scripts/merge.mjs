// 每日自动合并上游 LibreTV 订阅到本仓库 libretv-sources.json
// 顺序：本地种子（17 源）优先 -> ljfbin2 -> haojun -> erxuw196，按规范化 URL 去重
import { writeFile } from "node:fs/promises";

const UPSTREAMS = [
  { name: "ljfbin2", url: "https://raw.githubusercontent.com/ljfbin2/tv-sources/main/sources.json" },
  { name: "haojun19980728-prog", url: "https://raw.githubusercontent.com/haojun19980728-prog/libretv-source-list/main/libretv-sources.json" },
  { name: "erxuw196", url: "https://raw.githubusercontent.com/erxuw196/libretv-sources/main/libretv-sources.json" },
];

// 本仓库自有种子源（ximishan 接口合集 17 源），任何情况下都保留
const SEED_SOURCES = [
  { name: "紅牛資源", url: "http://hongniuzy2.com/api.php/provide/vod/from/hnm3u8" },
  { name: "量子資源", url: "http://cj.lziapi.com/api.php/provide/vod/from/lzm3u8" },
  { name: "金鹰资源", url: "http://jyzyapi.com/provide/vod/from/jinyingm3u8" },
  { name: "光速资源", url: "http://api.guangsuapi.com/api.php/provide/vod/from/gsm3u8" },
  { name: "U酷", url: "https://api.ukuapi.com/api.php/provide/vod" },
  { name: "艾旦影视", url: "http://lovedan.net/api.php/provide/vod" },
  { name: "360", url: "https://360zy.com/api.php/provide/vod" },
  { name: "豪华", url: "https://hhzyapi.com/api.php/provide/vod" },
  { name: "极速", url: "https://jszyapi.com/api.php/provide/vod" },
  { name: "非凡", url: "http://cj.ffzyapi.com/api.php/provide/vod" },
  { name: "量子", url: "https://cj.lziapi.com/api.php/provide/vod" },
  { name: "红牛", url: "https://www.hongniuzy2.com/api.php/provide/vod" },
  { name: "虎牙", url: "https://www.huyaapi.com/api.php/provide/vod" },
  { name: "飘零", url: "https://p2100.net/api.php/provide/vod" },
  { name: "魔都", url: "https://caiji.moduapi.cc/api.php/provide/vod" },
  { name: "最大", url: "http://zuidazy.me/api.php/provide/vod" },
  { name: "新浪", url: "https://api.xinlangapi.com/xinlangapi.php/provide/vod" },
];

const LIMIT_VOD = 100;   // LibreTV 点播源上限
const LIMIT_LIVE = 50;   // LibreTV 直播源上限

const norm = (u) => String(u).trim().replace(/\/+$/, "").replace(/[?#].*$/, "").replace(/^http:/i, "https:").toLowerCase();

async function fetchJson(url) {
  const res = await fetch(url, {
    headers: { "user-agent": "libretv-source-merge" },
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

const sources = [];
const seenVod = new Set();
const addVod = (list) => {
  for (const s of list || []) {
    if (!s || typeof s.url !== "string" || !/^https?:\/\//i.test(s.url)) continue;
    const k = norm(s.url);
    if (seenVod.has(k)) continue;
    seenVod.add(k);
    sources.push({ name: s.name || new URL(s.url).hostname, url: s.url, ...(s.detail ? { detail: s.detail } : {}), ...(s.isAdult ? { isAdult: true } : {}) });
    if (sources.length >= LIMIT_VOD) return;
  }
};

const liveSources = [];
const seenLive = new Set();
const addLive = (list) => {
  for (const s of list || []) {
    if (!s || typeof s.url !== "string" || !/^https?:\/\//i.test(s.url)) continue;
    const k = norm(s.url);
    if (seenLive.has(k)) continue;
    seenLive.add(k);
    liveSources.push({ name: s.name || new URL(s.url).hostname, url: s.url, ...(s.epg ? { epg: s.epg } : {}) });
    if (liveSources.length >= LIMIT_LIVE) return;
  }
};

addVod(SEED_SOURCES);

for (const up of UPSTREAMS) {
  try {
    const data = await fetchJson(up.url);
    addVod(data.sources);
    addLive(data.liveSources);
    console.log(`[${up.name}] 点播累计 ${sources.length}，直播累计 ${liveSources.length}`);
  } catch (err) {
    console.warn(`[${up.name}] 抓取失败，沿用已有结果: ${err.message}`);
  }
}

const out = {
  name: "yingshi 合并订阅（每日自动更新）",
  version: 2,
  sources,
  ...(liveSources.length ? { liveSources } : {}),
};

await writeFile("libretv-sources.json", JSON.stringify(out, null, 2) + "\n", "utf8");
console.log(`完成：点播 ${sources.length} / ${LIMIT_VOD}，直播 ${liveSources.length} / ${LIMIT_LIVE}`);
