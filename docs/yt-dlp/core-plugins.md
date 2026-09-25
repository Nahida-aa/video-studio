# YoutubeDL 主流程、规范化、插件系统

## 1. extract_info 调用链 (YoutubeDL.py)

```
extract_info(url)                         (:1675)
  ├─ 遍历 self._ies 找第一个 suitable(url)   (:1704)
  ├─ download_archive 查重                   (:1713)
  └─ __extract_info                          (:1860, 装饰器 _handle_extraction_exceptions)
       ├─ ie.extract(url)  → 原始 dict       (:1865)
       ├─ 兼容旧版 list 返回 → {_type:'compat_list'}  (:1875)
       ├─ add_default_extra_info 补 webpage_url/extractor/extractor_key (:1883-1906)
       └─ process_ie_result (按 _type 分发)   (:1908)
            ├─ video           → process_video_result  → 下载 (:1943)
            ├─ url             → 递归 extract_info      (:1962)
            ├─ url_transparent → 提取后合并外层字段     (:1969)
            ├─ playlist        → __process_playlist     (:2000)
            └─ compat_list     → 逐条处理
```

`process_video_result` (:2835) 内部: 校验/修复字段 → 章节补洞 → `_fill_common_fields`
(由 timestamp 推日期、生成 fulltitle/duration_string) → 字幕/缩略图归一 →
formats 规范化 (去 DRM/坏格式、排序、format_id 去冲突) → `--format` 选格式 →
`process_info` 下载; 多格式走 FFmpegMergerPP 合并。

## 2. 信息字典规范化: "引擎只吐原始 dict, 核心层分阶段补全"

这是 yt-dlp 最值得学的设计之一:

- `add_extra_info` 用 **`setdefault`** 只添缺失键 (不覆盖引擎的原值) (:1670-1673)。
- 字段类型强制修复 :: 非法类型强转并告警; 缺 `display_id` 用 `id` 顶替 (:2849-2899)。
- 默认值填充 `_fill_common_fields` (:2766): fulltitle/duration_string/日期/live_status。
- 格式拆分 `_get_formats` (:3975): 有 `formats` 列表用它, 否则把单 `url` 的 dict 自身
  当成 `[info_dict]`; 逐条补 acodec/resolution/动态范围/filesize_approx/headers。
- 播放列表字段注入: `_playlist_infodict` 生成 playlist_* 元数据, 用
  `collections.ChainMap` 浅合并到每条 entry (:2050-2078)。

> 直接结论: 引擎**不需要**产出自洽的完整字典, 只要承诺最小字段
> (`id/url|formats/title`), 剩下的补全是核心层一把抓的。我们的
> `engine::meta_id`/`group_from_meta` + `BaseInfo::from_meta` 就是这个方向
> 但还只是最简形态。

## 3. progress_hooks: 下载器 ↔ UI 解耦

- 注册: `params['progress_hooks']` → `add_progress_hook` 进 `self._progress_hooks`。
- 调用: 每次下载 `dl()` 把 hooks 批量注入选中下载器实例 (:3308-3310);
  `fd._hook_progress(status, info_dict)` (:downloader/common.py:488)。
  **status 是同一个可变 dict(不拷贝), 逐个回调** (`downloading/error/finished`,
  带 filename/total_bytes/speed)。
- 下载器构造时还自注册终端进度渲染; PostProcessor 也有独立 hook。

> 现在的我们: `on_progress: Option<Arc<dyn Fn(f32)>>` + indicatif 二选一,
> 已经是对齐 yt-dlp 的思路, 但 hooks 是**列表**而非单个回调, 且状态是
> 共享可变 dict — 将来 GUI/CLI/统计都要进度时按这个演进。

## 4. 插件系统 (plugins.py, 247 行)

- **加载来源** `default_plugin_paths` (:81): 用户/系统配置目录 `plugins/` 与
  `yt-dlp-plugins/`、可执行文件旁、PYTHONPATH; 支持 .zip/.egg/.whl。
- **命名空间隔离**: `PluginFinder` (MetaPathFinder) 接管 `yt_dlp_plugins.<name>`
  (对应我们的场景即 `yt-dlp-Plugins` 生态习惯)。
- **注册**: `get_regular_classes` (:182) 按"后缀 IE/PP + 非下划线 + 在 __all__ +
  无 PLUGIN_NAME"筛选已加载模块导出, 然后 **`merge_dicts` 前插, 插件优先于内置**
  (:229-232)。
- **冲突/覆写**: 同名后导入者覆盖; `YTDLP_NO_PLUGINS` 环境变量可整体禁用;
  **override 热替换**在 `__init_subclass__` (`common.py:4122-4137`): 插件 IE 继承
  内置类 (`plugin_name=`), `IE_NAME` 变成"内置+插件名", `cls.__wrapped__` 保留
  原实现, 同名插件不重复注册。

> 对我们: engine/ 目前是编译期静态注册 (`EngineRouter::builtin()` 写死两个引擎)。
> 学这层的价值是中长期的 —— 若要做本地插件 (比如按站点目录放置 .so/脚本),
> 借鉴 entry-point / 命名空间 / merge_dicts 前插覆盖 三件套。

## 5. 重试与风控

- 统一重试原语 `RetryManager` (utils): **迭代器协议** —
  `for retry in RetryManager: try: ... except: retry.error = err`,
  超限时回调处理、打印 `Retrying (n/retries)` 并按 `retry_sleep_functions` sleep。
- extractor 侧默认 `extractor_retries=3`, 风控严的站设 10 (tiktok)。
- **整段重试**: 提取器抛 `ReExtractInfo` → 捕获后重跑整个 `__extract_info`
  (:1733-1739); `wait_for_video` 就是定时 ReExtract 的实现。
- 下载器侧同样 RetryManager, fragment 级单独重试; 请求间 sleep 限速。

## 6. CLI → params 映射

`options.py` 用 optparse 组织 ~2000 行选项; 真正转 params 是 `__init__.py` 里
**手写显式 dict** (`ydl_opts`, 带类型校验与 outtmpl 语法校验) — 不是反射 argv,
便于命令行与 Python API 走同一契约, 也便于演化和新增选项。

## 要点小结

1. 引擎最小契约 + 核心层 setdefault 补全 + 强制类型修复, 是"极多引擎"
   能长期不崩的核心。
2. 进度 hook 是共享可变 status dict 的观察者模式, UI/统计/下载三方解耦。
3. RetryManager 把重试/回退/限速收敛成可配置组件, 引擎与下载器共用。
4. 插件: 命名空间 + merge 前插覆盖 + 继承热替换, 插件优先于内置且单点隔离。
5. CLI 与 API 共用一份显式参数映射, 新增引擎参数不影响主流程。