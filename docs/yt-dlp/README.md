# yt-dlp 架构研究笔记

> 对应本地仓库: `/home/aa/repos/auto_ls/learn_ls/yt-dlp` (tag `2026.08.19`, 941 个 extractor)。
> 研究目的: 我们 (video-studio) 已自研下载引擎 (宝宝巴士 SSR 直链) 并引入引擎抽象,
> 未来会接入更多站点。此文档分析 yt-dlp 这个 2000+ 站点、持续维护 15+ 年的成熟项目,
> 提炼可复用的架构思想。

## 总体分层

yt-dlp 把"从 URL 到视频文件"拆成四层, 各层之间有稳定协议解耦:

```text
                 URL
                  │
   ┌──────────────▼──────────────────────────────┐
   │  Extractor 层  (yt_dlp/extractor/)            │
   │  每站点一个 InfoExtractor 子类                │
   │  输出: 统一信息字典 info_dict (协议)           │
   └──────────────┬──────────────────────────────┘
                  │ info_dict {id,title,formats|url,...}
   ┌──────────────▼──────────────────────────────┐
   │  YoutubeDL 核心  (YoutubeDL.py)              │
   │  规范化/补字段/过滤 → format spec 选格式       │
   │  → 分派下载器 + 串 PostProcessor 链           │
   └───────┬─────────────────────┬───────────────┘
           │                     │
   ┌───────▼──────────┐  ┌───────▼───────────────┐
   │ Downloader 层     │  │ PostProcessor 层      │
   │ (downloader/)     │  │ (postprocessor/)      │
   │ http/hls/dash/... │  │ ffmpeg合并/缩略图/...  │
   └───────────────────┘  └───────────────────────┘
```

横切一层: `networking/` 给全链路提供**可插拔的 HTTP 后端抽象** (requests/urllib/curl_cffi),
extractor、downloader、postprocessor 都不是直接 `requests.get()`, 而是走统一 RequestDirector。

## 与 video-studio 现状对照

| 维度 | yt-dlp | video-studio 现状 (packages/download) |
|---|---|---|
| 站点适配 | 941 个 `InfoExtractor` 子类, 正则 `_VALID_URL` 声明式匹配 | `engine/` 下 `DownloadEngine` trait, 按 `VideoSource` 硬路由 |
| 元数据协议 | 统一 info_dict + 字段阶段化补全 | 各引擎吐 `serde_json::Value`, base_info 统一提炼 |
| HTTP | 可插拔后端 + 统一异常 + 指纹模拟 | 每引擎自己 `ureq::get(...)`, 无能力协商/统一异常/重试 |
| 下载 | 协议→下载器解耦 + 断点续传 + 分片并发 | 引擎各自 `download`；babybus 流式；yt-dlp 外包二进制 |
| 后处理 | PostProcessor 链 (`run` → `(删除列表, 新info)`) | 无对应抽象 (concat/audio 提取在 tools 里) |
| 插件 | entry-point + 插件目录加载第三方 IE/PP | 无 |
| 扩展成本 | 新增站点 ≈ 只写一个文件一个类 | 新增站点 = 新引擎 + 路由表 + 处理 url |

## 子文档

- [extractor.md](./extractor.md) — extractor 系统: 声明式注册、URL 匹配、信息字典、generic 回退
- [networking.md](./networking.md) — 请求管线: RequestDirector / Handler / 后端适配 / 指纹
- [downloader-pp.md](./downloader-pp.md) — 下载器选择、断点续传、分片、PostProcessor 链、格式选择
- [core-plugins.md](./core-plugins.md) — YoutubeDL 主流程、信息字典规范化、进度 hook、插件系统、重试
- [takeaways.md](./takeaways.md) — 对 video-studio engine 的借鉴清单 (逐条映射到现有代码)