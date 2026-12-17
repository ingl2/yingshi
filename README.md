# yingshi · LibreTV 合并订阅

每日自动合并上游源清单的 LibreTV 数据源订阅。

## 订阅地址

```
https://raw.githubusercontent.com/ingl2/yingshi/main/libretv-sources.json
```

在 LibreTV 中进入 **设置 → 源管理 → 数据源订阅**，粘贴上述地址点「订阅」，并把订阅条目的刷新周期设为 **1 天** 即可全自动使用，无需重复导入。

## 当前内容

- 点播源：81 个（Apple CMS 采集接口，上限 100）
- 直播源：31 条 M3U 播放列表（上限 50）
- 格式：LibreTV-SourceList `version: 2`

## 自动更新机制

每天 UTC 20:30（北京时间 04:30）由 GitHub Actions 自动执行（`.github/workflows/update.yml` → `scripts/merge.mjs`）：

1. 抓取三份上游订阅，按规范化 URL 去重合并：
   - [ljfbin2/tv-sources](https://github.com/ljfbin2/tv-sources)（标准格式，28 源 + 2 直播）
   - [haojun19980728-prog/libretv-source-list](https://github.com/haojun19980728-prog/libretv-source-list)（人工合并快照，41 源 + 2 直播）
   - [erxuw196/libretv-sources](https://github.com/erxuw196/libretv-sources)（每日实测自动更新，66 源 + 30 直播）
2. 本地 17 源种子（ximishan 接口合集）优先保留，任何情况下不丢
3. 任一上游抓取失败时沿用上次结果，不会清空订阅
4. 有变化才提交（`github-actions[bot]`），订阅地址始终不变

更新排在 erxuw196（UTC 19:00）之后，第一时间吸收其每天实测淘汰后的新清单。

## 手动触发

Actions 页面 → **Update LibreTV sources** → **Run workflow** 可随时手动刷新。
