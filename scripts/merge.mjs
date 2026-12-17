// 每日自动合并上游 LibreTV 订阅到本仓库 libretv-sources.json
// 顺序：本地种子（17 源）优先 -> ljfbin2 -> rss1126（实测清单）-> haojun -> erxuw196，按规范化 URL 去重
import { writeFile, unlink } from "node:fs/promises";

// 顺序按质量排：实测/自动同步的靠前占满 100 上限，手动快照(死源多)靠后
// 每个上游可带 alt 备选镜像（jsDelivr），主地址失败时自动切换
const UPSTREAMS = [
  { name: "rss1126", url: "https://cdn.jsdelivr.net/gh/rss1126/libretv-sources@fa4eb6c/libretv-sources.json",
    alt: "https://raw.githubusercontent.com/rss1126/libretv-sources/main/libretv-sources.json" },
  { name: "erxuw196", url: "https://raw.githubusercontent.com/erxuw196/libretv-sources/main/libretv-sources.json",
    alt: "https://cdn.jsdelivr.net/gh/erxuw196/libretv-sources@main/libretv-sources.json" },
  { name: "LunaTV-config", url: "https://raw.githubusercontent.com/hafrey1/LunaTV-config/main/LunaTV-config.json",
    alt: "https://cdn.jsdelivr.net/gh/hafrey1/LunaTV-config@main/LunaTV-config.json" },
  { name: "moontv-aggr", url: "https://raw.githubusercontent.com/smallmain/moontv-aggr-config/328553c0bb12390cd6f9901e410cc670ba564f3e/full.json",
    alt: "https://cdn.jsdelivr.net/gh/smallmain/moontv-aggr-config@328553c0bb12390cd6f9901e410cc670ba564f3e/full.json" },
  { name: "ljfbin2", url: "https://raw.githubusercontent.com/ljfbin2/tv-sources/main/sources.json",
    alt: "https://cdn.jsdelivr.net/gh/ljfbin2/tv-sources@main/sources.json" },
  { name: "haojun19980728-prog", url: "https://raw.githubusercontent.com/haojun19980728-prog/libretv-source-list/main/libretv-sources.json",
    alt: "https://cdn.jsdelivr.net/gh/haojun19980728-prog/libretv-source-list@main/libretv-sources.json" },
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

const LIMIT_VOD = 200;   // 收集上限（LibreTV 单订阅文件上限 100，超出部分写入 part2 订阅）
const LIMIT_VOD_FILE1 = 100; // LibreTV 单个订阅文件的点播上限
const LIMIT_LIVE = 50;   // LibreTV 单订阅直播上限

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
    if (sources.length >= LIMIT_VOD) return;
    const k = norm(s.url);
    if (seenVod.has(k)) continue;
    seenVod.add(k);
    const nm = s.name || new URL(s.url).hostname;
    const adult = s.isAdult === true || ADULT_RE.test(nm);
    sources.push({ name: nm, url: s.url, ...(s.detail ? { detail: s.detail } : {}), ...(adult ? { isAdult: true } : {}) });
  }
};

const liveSources = [];
const seenLive = new Set();
const addLive = (list) => {
  for (const s of list || []) {
    if (!s || typeof s.url !== "string" || !/^https?:\/\//i.test(s.url)) continue;
    if (liveSources.length >= LIMIT_LIVE) return;
    const k = norm(s.url);
    if (seenLive.has(k)) continue;
    seenLive.add(k);
    liveSources.push({ name: s.name || new URL(s.url).hostname, url: s.url, ...(s.epg ? { epg: s.epg } : {}) });
  }
};

// 兼容 moontv/LunaTV 的 api_site 格式：{ cache_time, api_site: { key: { name, api, detail } } }
const ADULT_RE = /🔞|成人|福利|里番|无码|情色|伦理|黄片|色情/i;
const normalizeData = (data) => {
  if (data && typeof data === "object" && !Array.isArray(data) && data.api_site && typeof data.api_site === "object") {
    const sources = Object.values(data.api_site)
      .filter((v) => v && typeof v.api === "string" && /^https?:\/\//i.test(v.api))
      .map((v) => ({ name: v.name || new URL(v.api).hostname, url: v.api, ...(v.detail ? { detail: v.detail } : {}) }));
    return { sources };
  }
  return data;
};

addVod(SEED_SOURCES);

for (const up of UPSTREAMS) {
  const candidates = [up.url, ...(up.alt ? [up.alt] : [])];
  let data = null;
  let lastErr = null;
  for (const url of candidates) {
    try {
      data = await fetchJson(url);
      if (url !== up.url) console.log(`[${up.name}] 主地址失败，已切换备选镜像`);
      break;
    } catch (err) {
      lastErr = err;
    }
  }
  if (data) {
    const nd = normalizeData(data);
    addVod(nd.sources);
    addLive(nd.liveSources);
    console.log(`[${up.name}] 点播累计 ${sources.length}，直播累计 ${liveSources.length}`);
  } else {
    console.warn(`[${up.name}] 主/备地址均失败，沿用已有结果: ${lastErr.message}`);
  }
}

// 分两个订阅文件输出：LibreTV 单文件点播上限 100，第 101 条起写入 part2（订阅两次即可全量导入）
const part1 = sources.slice(0, LIMIT_VOD_FILE1);
const part2 = sources.slice(LIMIT_VOD_FILE1);
const out1 = {
  name: "yingshi 合并订阅（每日自动更新）",
  version: 2,
  sources: part1,
  ...(liveSources.length ? { liveSources } : {}),
};
await writeFile("libretv-sources.json", JSON.stringify(out1, null, 2) + "\n", "utf8");
if (part2.length > 0) {
  const out2 = {
    name: "yingshi 合并订阅 · 补充（每日自动更新）",
    version: 2,
    sources: part2,
  };
  await writeFile("libretv-sources-part2.json", JSON.stringify(out2, null, 2) + "\n", "utf8");
} else {
  await unlink("libretv-sources-part2.json").catch(() => {});
}
console.log(`完成：点播共 ${sources.length}（主文件 ${part1.length} + 补充 ${part2.length}），直播 ${liveSources.length}`);
