// 每日自动合并上游 LibreTV 订阅，按每文件 100 源动态分片输出（LibreTV 单订阅上限 100）
// 顺序：种子 -> 实测/自动更新源靠前 -> 手动快照靠后，按规范化 URL 去重
import { writeFile, unlink } from "node:fs/promises";

// kind: "json"（默认，LibreTV-SourceList / api_site 格式）| "readme-table"（Markdown 两列表格）
// 每个上游可带 alt 备选镜像，主地址失败时自动切换
const UPSTREAMS = [
  { name: "rss1126", url: "https://cdn.jsdelivr.net/gh/rss1126/libretv-sources@fa4eb6c/libretv-sources.json",
    alt: "https://raw.githubusercontent.com/rss1126/libretv-sources/main/libretv-sources.json" },
  { name: "erxuw196", url: "https://raw.githubusercontent.com/erxuw196/libretv-sources/main/libretv-sources.json",
    alt: "https://cdn.jsdelivr.net/gh/erxuw196/libretv-sources@main/libretv-sources.json" },
  { name: "loloshilele(6小时测活)", url: "https://raw.githubusercontent.com/loloshilele/libretv-sources/main/dist/libretv-sources.json",
    alt: "https://cdn.jsdelivr.net/gh/loloshilele/libretv-sources@main/dist/libretv-sources.json" },
  { name: "e915779(每日探活)", url: "https://raw.githubusercontent.com/e915779-rgb/libretv-sources/main/sources.json",
    alt: "https://cdn.jsdelivr.net/gh/e915779-rgb/libretv-sources@main/sources.json" },
  { name: "LunaTV-config", url: "https://raw.githubusercontent.com/hafrey1/LunaTV-config/main/LunaTV-config.json",
    alt: "https://cdn.jsdelivr.net/gh/hafrey1/LunaTV-config@main/LunaTV-config.json" },
  { name: "moontv-aggr", url: "https://raw.githubusercontent.com/smallmain/moontv-aggr-config/328553c0bb12390cd6f9901e410cc670ba564f3e/full.json",
    alt: "https://cdn.jsdelivr.net/gh/smallmain/moontv-aggr-config@328553c0bb12390cd6f9901e410cc670ba564f3e/full.json" },
  { name: "ljfbin2", url: "https://raw.githubusercontent.com/ljfbin2/tv-sources/main/sources.json",
    alt: "https://cdn.jsdelivr.net/gh/ljfbin2/tv-sources@main/sources.json" },
  { name: "haojun19980728-prog", url: "https://raw.githubusercontent.com/haojun19980728-prog/libretv-source-list/main/libretv-sources.json",
    alt: "https://cdn.jsdelivr.net/gh/haojun19980728-prog/libretv-source-list@main/libretv-sources.json" },
  { name: "lurenXYN-adult", url: "https://raw.githubusercontent.com/lurenXYN/libretv-sources/main/adult.json",
    alt: "https://cdn.jsdelivr.net/gh/lurenXYN/libretv-sources@main/adult.json" },
  { name: "RareTone", url: "https://raretone.github.io/libretv-sources/sources/all.json" },
  { name: "erxuw196@56a7173(历史快照)", url: "https://raw.githubusercontent.com/erxuw196/libretv-sources/56a71739c1d844f17c3987fa75b8d8cce7817ee9/libretv-sources.json" },
  { name: "ximishan(README表格)", kind: "readme-table",
    url: "https://raw.githubusercontent.com/ximishan/LibreTV-api-source/main/README.md",
    alt: "https://cdn.jsdelivr.net/gh/ximishan/LibreTV-api-source@main/README.md" },
  { name: "cms-player-scorpio(446源)", url: "https://raw.githubusercontent.com/cms-player/vod-source/main/public/scorpio.json",
    alt: "https://cdn.jsdelivr.net/gh/cms-player/vod-source@main/public/scorpio.json" },
  { name: "cms-player-source", url: "https://raw.githubusercontent.com/cms-player/vod-source/main/source.json",
    alt: "https://cdn.jsdelivr.net/gh/cms-player/vod-source@main/source.json" },
  { name: "ZhaoYunxiong-Site", url: "https://raw.githubusercontent.com/ZhaoYunxiong/MaccmsResources/main/Site.json" },
  { name: "ZhaoYunxiong-R18", url: "https://raw.githubusercontent.com/ZhaoYunxiong/MaccmsResources/main/R18.json" },
  { name: "poor-admin(静态补充)", url: "https://raw.githubusercontent.com/poor-admin/poor-admin.github.io/main/libretv-sources.json" },
  { name: "shijianus-config", url: "https://raw.githubusercontent.com/shijianus/moontv-source/main/config.json",
    alt: "https://cdn.jsdelivr.net/gh/shijianus/moontv-source@main/config.json" },
  { name: "shijianus-films", url: "https://raw.githubusercontent.com/shijianus/moontv-source/main/config-films.json",
    alt: "https://cdn.jsdelivr.net/gh/shijianus/moontv-source@main/config-films.json" },
  { name: "Biita-libretv_sources", url: "https://raw.githubusercontent.com/Biita/LibreTV_SourceList/main/libretv_sources.json",
    alt: "https://cdn.jsdelivr.net/gh/Biita/LibreTV_SourceList@main/libretv_sources.json" },
  { name: "Biita-top7", url: "https://raw.githubusercontent.com/Biita/LibreTV_SourceList/main/libretv_top7_sources.json",
    alt: "https://cdn.jsdelivr.net/gh/Biita/LibreTV_SourceList@main/libretv_top7_sources.json" },
  { name: "lubin776-cjlist", kind: "cjlist", url: "https://raw.githubusercontent.com/lubin776/tvbox-api-backup/main/cjlist.txt",
    alt: "https://cdn.jsdelivr.net/gh/lubin776/tvbox-api-backup@main/cjlist.txt" },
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

const MAX_FILES = 9;      // 最多输出 9 个订阅文件（用户允许 1~9）
const PER_FILE = 100;     // LibreTV 单个订阅文件的点播上限
const LIMIT_VOD = MAX_FILES * PER_FILE; // 收集上限 900
const LIMIT_LIVE = 50;    // LibreTV 单订阅直播上限（直播只放进主文件）

const norm = (u) => String(u).trim().replace(/\/+$/, "").replace(/[?#].*$/, "").replace(/^http:/i, "https:").toLowerCase();

async function fetchText(url) {
  const res = await fetch(url, {
    headers: { "user-agent": "libretv-source-merge" },
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const text = await res.text();
  if (/^\s*</.test(text)) throw new Error("返回 HTML 而非内容");
  return text;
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
    // 尊重上游自带的 isAdult 标记：上游标了就保留，上游没标不主动推断
    sources.push({ name: nm, url: s.url, ...(s.detail ? { detail: s.detail } : {}), ...(s.isAdult === true ? { isAdult: true } : {}) });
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
const normalizeData = (data) => {
  if (data && typeof data === "object" && !Array.isArray(data) && data.api_site && typeof data.api_site === "object") {
    const list = Object.values(data.api_site)
      .filter((v) => v && typeof v.api === "string" && /^https?:\/\//i.test(v.api))
      .map((v) => ({ name: v.name || new URL(v.api).hostname, url: v.api, ...(v.detail ? { detail: v.detail } : {}) }));
    return { sources: list };
  }
  // 裸数组 [{ name, api|url, detail?, isAdult? }]（如 cms-player 格式）
  if (Array.isArray(data)) {
    const list = data
      .filter((v) => v && typeof v === "object")
      .map((v) => ({
        name: v.name,
        url: typeof v.url === "string" ? v.url : v.api,
        ...(typeof v.detail === "string" ? { detail: v.detail } : {}),
        ...(v.isAdult === true ? { isAdult: true } : {}),
      }))
      .filter((v) => typeof v.url === "string" && /^https?:\/\//i.test(v.url));
    return { sources: list };
  }
  return data;
};

// 解析 Markdown 两列表格：| 名称 | https://... |
const parseReadmeTable = (text) => {
  const out = [];
  for (const line of text.split(/\r?\n/)) {
    const m = line.match(/^\s*\|\s*([^|\n]+?)\s*\|\s*(https?:\/\/[^|\s]+?)\s*\|\s*$/);
    if (!m) continue;
    const name = m[1].trim();
    if (/^[-:\s]+$/.test(name) || /^(接口名称|名称|源名)$/.test(name)) continue;
    out.push({ name, url: m[2].trim() });
  }
  return out;
};

// 解析 TVBox cjlist.txt 格式：名称|别名|type: 1|api: URL
const parseCjList = (text) => {
  const out = [];
  for (const line of text.split(/\r?\n/)) {
    const m = line.match(/^\s*([^|]+?)\s*\|\s*([^|]*)\s*\|\s*type:\s*(\d+)\s*\|\s*api:\s*(\S+)\s*$/);
    if (!m || m[3] !== '1') continue;
    const url = m[4].trim().replace(/\/+$/, '');
    if (!/^https?:\/\//i.test(url)) continue;
    out.push({ name: m[1].trim(), url });
  }
  return out;
};

addVod(SEED_SOURCES);

for (const up of UPSTREAMS) {
  const candidates = [up.url, ...(up.alt ? [up.alt] : [])];
  let text = null;
  let lastErr = null;
  for (const url of candidates) {
    try {
      text = await fetchText(url);
      if (url !== up.url) console.log(`[${up.name}] 主地址失败，已切换备选镜像`);
      break;
    } catch (err) {
      lastErr = err;
    }
  }
  if (text === null) {
    console.warn(`[${up.name}] 主/备地址均失败，沿用已有结果: ${lastErr.message}`);
    continue;
  }
  try {
    let data;
    if (up.kind === "readme-table") {
      data = { sources: parseReadmeTable(text) };
    } else if (up.kind === "cjlist") {
      data = { sources: parseCjList(text) };
    } else {
      // 容错：去掉 JSON 尾随逗号（共享清单常见写法）
      data = normalizeData(JSON.parse(text.replace(/,(\s*[}\]])/g, "$1")));
    }
    const before = sources.length;
    addVod(data.sources);
    addLive(data.liveSources);
    console.log(`[${up.name}] +${sources.length - before}，点播累计 ${sources.length}，直播累计 ${liveSources.length}`);
  } catch (err) {
    console.warn(`[${up.name}] 解析失败，沿用已有结果: ${err.message}`);
  }
}

// 动态分片输出：每文件最多 PER_FILE 个点播源，第 1 个文件带直播，最多 MAX_FILES 个文件
const chunks = [];
for (let i = 0; i < sources.length && chunks.length < MAX_FILES; i += PER_FILE) {
  chunks.push(sources.slice(i, i + PER_FILE));
}
if (chunks.length === 0) chunks.push([]);

for (let i = 0; i < chunks.length; i++) {
  const file = i === 0 ? "libretv-sources.json" : `libretv-sources-part${i + 1}.json`;
  const out = {
    name: i === 0 ? "yingshi 合并订阅（每日自动更新）" : `yingshi 合并订阅 · 第${i + 1}部分（每日自动更新）`,
    version: 2,
    sources: chunks[i],
    ...(i === 0 && liveSources.length ? { liveSources } : {}),
  };
  await writeFile(file, JSON.stringify(out, null, 2) + "\n", "utf8");
}
// 清理分片数减少后多余的旧文件（part2..part9）
for (let n = 2; n <= MAX_FILES; n++) {
  if (n > chunks.length) await unlink(`libretv-sources-part${n}.json`).catch(() => {});
}

const fileNames = chunks.map((_, i) => (i === 0 ? "libretv-sources.json" : `libretv-sources-part${i + 1}.json`));
console.log(`完成：点播共 ${sources.length}，直播 ${liveSources.length}，输出 ${chunks.length} 个文件: ${fileNames.join(", ")}`);
