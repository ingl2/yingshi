# yingshi · LibreTV 合并订阅

每日自动合并多路上游源清单的 LibreTV 数据源订阅。

## 订阅地址（全部订阅即可拿到完整清单）

LibreTV 单个订阅文件最多 100 个点播源，因此按需拆分为多个文件：

```
# 第 1 部分：点播 100 个 + 直播 38 条
https://raw.githubusercontent.com/ingl2/yingshi/main/libretv-sources.json

# 第 2 部分：点播 100 个
https://raw.githubusercontent.com/ingl2/yingshi/main/libretv-sources-part2.json

# 第 3 部分：点播 100 个
https://raw.githubusercontent.com/ingl2/yingshi/main/libretv-sources-part3.json

# 第 4 部分：点播 100 个
https://raw.githubusercontent.com/ingl2/yingshi/main/libretv-sources-part4.json

# 第 5 部分：点播 80 个
https://raw.githubusercontent.com/ingl2/yingshi/main/libretv-sources-part5.json
```

在 LibreTV 中进入 **设置 → 源管理 → 数据源订阅**，逐个粘贴地址点「订阅」，并把每条订阅的刷新周期设为 **1 天** 即可全自动使用，无需重复导入。源总量超过 100 时脚本会自动输出更多分片（part6、part7…，最多 9 个文件 = 900 源）。

## AI 短剧 / AI 漫剧 专用订阅（独立，不与主订阅混合）

单独一个文件，与上面的主订阅完全分离。只想看 AI 短剧、AI 漫剧、竖屏短剧时订阅这一个即可，不需要和主订阅混在一起。

```
https://raw.githubusercontent.com/ingl2/yingshi/main/ai-drama-sources.json
```

内容（11 个源，均为苹果CMS maccms10 标准接口，已实测列表与详情都返回 `code: 1` 且带播放链）：

| 源名称 | 接口地址 | 站内短剧分类 | 站点总量 | 成人向 |
| --- | --- | --- | --- | --- |
| 魔都资源 | `https://mdzyapi.com/api.php/provide/vod` | `42` = AI漫剧，`38` = 短剧 | 93479 | 否 |
| 百度资源 | `https://api.apibdzy.com/api.php/provide/vod` | `54` = ai短剧 | 50134 | 否 |
| 精品资源 | `https://www.jingpinx.com/api.php/provide/vod` | `42` = AI短剧 | 72621 | 是 |
| JP98资源 | `https://jp98.vip/api.php/provide/vod/` | `57` = AI短剧 | 8294 | 是 |
| 黄色仓库 | `https://hsckzy.vip/api.php/provide/vod/` | `43` = AI短剧，`29` = AI换脸 | 72711 | 是 |
| U酷影视 | `https://api.ukuapi88.com/api.php/provide/vod` | `32` = 短剧 | 62296 | 否 |
| OK资源网 | `https://api.okzyw.net/api.php/provide/vod` | `73` = 擦边短剧，`75` = 漫剧 | 127207 | 否 |
| 麒麟短剧 | `https://api.wujinapi.me/api.php/provide/vod` | `41` = 短剧，`62` = 擦边短剧，`63` = 漫剧 | 127579 | 否 |
| 新浪资源 | `https://api.xinlangapi.com/xinlangapi.php/provide/vod` | `24` = 短剧，`56` = 擦边短剧，`57` = AI漫剧 | 121237 | 否 |
| 牛牛资源 | `https://api.niuniuzy.me/api.php/provide/vod` | `54` = 爽文短剧，`73` = 擦边短剧，`75` = 漫剧 | 127252 | 否 |
| 优质资源 | `https://api.yzzy-api.com/inc/apijson.php` | `83` = 短剧大全，`95` = 漫剧，`117` = AI漫剧 | 111933 | 否 |

使用要点：

- LibreTV 订阅只认接口地址，不认分类号，订阅后是整站内容；AI 漫剧 / 短剧是其中的分类。在 LibreTV 里按分类筛选或直接搜剧名即可定位到这部分内容。
- 想看 AI 漫剧专题时，可直接打开分类页核对内容：`https://mdzyapi.com/list42-62/`（AI漫剧列表）、`https://apidanaizi.com` 的 AI 短剧区。
- 精品资源整站为成人向站点，其 `42` 号分类就是 AI短剧，全站 72621 部、AI短剧分类 4257 部 213 页，该源在订阅里带 `isAdult: true`。LibreTV 若开着「成人内容过滤」开关，这个源会被跳过，需要在客户端自行关闭该开关。
- 该文件由 `scripts/merge-ai.mjs` 生成，随同一条 GitHub Actions 工作流每天 UTC 20:30（北京 04:30）复查一次，接口挂掉会自动从列表里剔除。
- 只有接口地址，没有片源文件，也没有被聚合方的账号信息。


## 当前内容

- 点播源：480 个（五文件合计，按规范化 URL 去重无交叉）
- 直播源：38 条 M3U 播放列表（仅在主文件）
- 格式：LibreTV-SourceList `version: 2`；上游自带的 `isAdult` 标记原样保留（不过滤、不主动推断）

## 上游（21 路，每天随工作流刷新）

按合并顺序（实测/自动更新的靠前占位）：

1. [rss1126/libretv-sources](https://github.com/rss1126/libretv-sources) — 月度逐条实测清单（jsDelivr 固定 sha 地址）
2. [erxuw196/libretv-sources](https://github.com/erxuw196/libretv-sources) — 每日 GitHub Actions 实测淘汰坏源
3. [loloshilele/libretv-sources](https://github.com/loloshilele/libretv-sources) — 每 6 小时测活重建
4. [e915779-rgb/libretv-sources](https://github.com/e915779-rgb/libretv-sources) — 每日探活生成
5. [hafrey1/LunaTV-config](https://github.com/hafrey1/LunaTV-config) — 69 源，带自动同步（`api_site` 格式自动转换）
6. [smallmain/moontv-aggr-config](https://github.com/smallmain/moontv-aggr-config) — 聚合配置 + 每日健康报告（`api_site` 格式）
7. [ljfbin2/tv-sources](https://github.com/ljfbin2/tv-sources) — 标准格式 28 源 + 2 直播
8. [haojun19980728-prog/libretv-source-list](https://github.com/haojun19980728-prog/libretv-source-list) — 人工合并快照
9. [lurenXYN/libretv-sources](https://github.com/lurenXYN/libretv-sources) — 成人向补充（adult.json）
10. [RareTone/libretv-sources](https://github.com/RareTone/libretv-sources) — 自动校验清单
11. erxuw196 历史快照（提交 `56a7173`）— 保留增量
12. [ximishan/LibreTV-api-source](https://github.com/ximishan/LibreTV-api-source) — README 表格自动解析
13. [cms-player/vod-source](https://github.com/cms-player/vod-source) 的 `scorpio.json` — 446 条大清单（⭐276）
14. [cms-player/vod-source](https://github.com/cms-player/vod-source) 的 `source.json` — 精选清单
15. [ZhaoYunxiong/MaccmsResources](https://github.com/ZhaoYunxiong/MaccmsResources) 的 `Site.json` — 19 源
16. [ZhaoYunxiong/MaccmsResources](https://github.com/ZhaoYunxiong/MaccmsResources) 的 `R18.json` — 36 源（含成人内容，全量收录）
17. [poor-admin/poor-admin.github.io](https://github.com/poor-admin/poor-admin.github.io) — 12 源静态补充
18. [shijianus/moontv-source](https://github.com/shijianus/moontv-source) 的 `config.json` — 65 源
19. [shijianus/moontv-source](https://github.com/shijianus/moontv-source) 的 `config-films.json` — 64 源
20. [Biita/LibreTV_SourceList](https://github.com/Biita/LibreTV_SourceList) 的 `libretv_sources.json` — 72 源
21. [Biita/LibreTV_SourceList](https://github.com/Biita/LibreTV_SourceList) 的 `libretv_top7_sources.json` — 7 源

外加本地 17 源种子（ximishan 合集）优先保留，任何情况下不丢。

## 自动更新机制

每天 UTC 20:30（北京时间 04:30）由 GitHub Actions 自动执行（`.github/workflows/update.yml` → `scripts/merge.mjs`）：

- 每个上游带 jsDelivr 备选镜像，主地址失败自动切换；全部失败时沿用上次结果，不会清空订阅
- 按规范化 URL 去重（去尾斜杠、统一 https、去参数），先到先得
- 动态分片输出（每文件 100 源，最多 9 个），分片减少时自动清理多余文件
- 有变化才提交（`github-actions[bot]`），订阅地址始终不变

更新排在 erxuw196（UTC 19:00）之后，第一时间吸收其每天实测淘汰后的新清单。

## 手动触发

Actions 页面 → **Update LibreTV sources** → **Run workflow** 可随时手动刷新。


## 参考入口：没有采集接口（LibreTV 订阅接不进去）

以下站点为网页版 / Spider 源，没有苹果CMS `api.php/provide/vod` 接口，无法写进 LibreTV 订阅，仅作手动查找入口：

| 站名 | 入口 | 说明 |
| --- | --- | --- |
| 黄豆短剧 | `https://www.huangdoudjdrama.com.cn/` | 站源 `huangdoudj.com`，FongMi `type:3` 的 `黄豆短剧.py`（静态 HTML + `/play/` 取 m3u8），无采集接口 |
| 黄果短剧 | `https://huangguoai.com` | FongMi `type:3` 源 `SikROo/huangguo-spider` 的 `huangguo_web_spider.js`（HTML 解析 + 内嵌 JSON），无 `api.php` 接口 |
| 香蕉短剧 | `https://worth.mzudozli.cc/ai-chengren-duanju` | AI成人短剧专区，网页版 |
| 麻豆传媒 AI成人短剧 | `https://nezha234.com` | 麻豆传媒 AI 成人原创短剧，网页版 |
| 天天热瓜 AI成人短剧 | `https://ttrgw.com/category/aichengduanju/` | AI成人短剧频道 |

## 其他可用资源站（带短剧 / AI漫剧分类）

除上面 11 个已进订阅的源外，下列站点同样为 maccms10 接口，实测列表与详情均返回 `code: 1` 且带播放链，但未纳入订阅文件（按需手动添加）：

| 站名 | 接口 | 短剧/AI 分类 |
| --- | --- | --- |
| 猫眼资源 | `https://api.maoyanapi.top/api.php/provide/vod` | 46~53 共 8 个短剧分类（爽文/都市/悬疑/穿越/古装/反转/女频/逆袭） |
| 155资源 | `https://155api.com/api.php/provide/vod` | 5 = AI换脸，成人向 |
