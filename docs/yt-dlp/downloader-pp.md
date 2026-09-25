# 下载器与后处理子系统

## 1. 下载器: 协议 → 下载器解耦

`downloader/` 目录:

| 文件 | 职责 |
|---|---|
| `__init__.py` | **选择器** `get_suitable_downloader` (:4): 按 `info_dict['protocol']` 分派到具体下载器类 |
| `common.py` | 基类 `FileDownloader`: `download()` 统一入口 → 子类 `real_download()`; 断点续传/限速/`.part` 临时文件/进度 hook |
| `http.py` | 普通 HTTP (`HttpFD`): Range 分块、断点续传 |
| `fragment.py` | 分片下载基类 (`FragmentFD`): `.ytdl` 书签文件、AES 解密、并发、合并 |
| `hls.py` / `dash.py` / `ism.py` / `f4m.py` | 解析 m3u8/MPD/平滑流 → 产出 fragment 列表交给 `FragmentFD` |
| `external.py` | 把下载外包给 curl/wget/aria2c/ffmpeg |
| `rtmp.py` / `websocket.py` / 等 | 特殊协议专用 |

**选择器核心** (`__init__.py:40` `PROTOCOL_MAP`): 协议名 → 类; 用户指定
`external_downloader` 则优先考虑外部工具; HLS 有 live/native 特判。
协议由 `determine_protocol()` 从 URL 扩展名推断。主流程 `YoutubeDL.dl()`
永远只面向 `FileDownloader` 一个抽象接口。

> 收获: 我们要是复用 `determine_protocol` + `PROTOCOL_MAP` 的思路, 以后加
> m3u8/mpd 源时只需注册协议, 主流程零改动。

## 2. HTTP 断点续传 (http.py)

- 续传起点 = 读 `.part` 文件大小 (`:59-64`), 拼 `Range: bytes=start-end` 头。
- 验证续传 (`:125-147`): 比对响应 `Content-Range`, 不匹配回落整文件重下;
  416 响应时与本地大小 <100 字节视为已下完。
- 主循环 (`:248-358`): 读块→写盘→限速 (`slow_down`)→自适应块大小 (最大 4MB)→
  进度 hook; 整轮连接用 `RetryManager` 包住, 配合异常控制流分块续传。

## 3. 分片下载 (HLS/DASH, fragment.py)

- HLS (`hls.py:74`): 拉 m3u8 → `can_download()` 检 DRM/AES → 解析出 `fragments`
  列表 (含 `#EXT-X-KEY` 密钥、`#EXT-X-BYTERANGE` 字节范围)。
- `FragmentFD` (`fragment.py:431`): **每个分片用一个"静默版"子 HttpFD** 独立下载到
  `tmp-FragN`, 读回后可选 AES-128 解密再追加到主文件, 删分片; 支持
  `concurrent_fragment_downloads` 线程池并发。
- **断点书签**: `.ytdl` JSON 记录当前 fragment_index, 重启时检测不一致 (如
  fragment_index>0 但主文件为 0) 恢复。

> 收获: "子下载器复用" 的设计 — 一套 HTTP 内核服务于 普通/分片/外部 三种路径;
> 我们的 babybus 流式下载将来加 m3u8 时可以参考。

## 4. 外部下载器 (external.py)

`ExternalFD` 继承 `FragmentFD` 复用合并逻辑; `available()` 探测可执行文件,
`supports/can_download` 声明能力。**子类只需实现 `_make_cmd(tmpfilename, info_dict)`
返回命令行列表** (curl/aria2c/wget), `_call_downloader` 负责执行: 普通场景 Popen;
带 `fragments` 时让外部工具下分片再由 yt-dlp 读回解密合并。

`FFmpegFD` 特殊: 多个 URL `/` 分离流拼成多个 `-i`, DASH 合并用 `-map` 选流,
HLS 指定 `-f mpegts/mp4`, 直接让 ffmpeg 完成下载+封装; cookies/headers 经
`-cookies`/`-headers` 传入。

> 收获: 我们 `ytdlp::run_download` 就是这种外包模式的一个特例, 但单独成了引擎。
> 把它泛化成"外部命令下载器"组件 (available/supports/_make_cmd) 可覆盖
> ffmpeg/aria2c 等更多工具。

## 5. PostProcessor 链

**契约极其简单**: `run(info) -> (files_to_delete: list, new_info)`。
基类默认返回 `([], info)`。每个 PP 的 `run` 被 metaclass 自动包裹
(复制 info、发 started/finished hook)。

**链式执行** (`YoutubeDL.run_all_pps`): 上一个 PP 返回的 info 传给下一个,
并收集 delete 列表统一删临时文件。按 `when` 分桶 (`POSTPROCESS_WHEN`:
pre_process / after_filter / video / before_dl / post_process / after_move /
after_video / playlist), `add_post_processor(pp, when)` 注册到对应桶。

下载完成后再跑 `post_process` 桶 + 动态追加的合并/修复 PP (按协议判定,
如 FFmpegFixup 系列)。`ffmpeg.py` 封装 ffmpeg/ffprobe 探测、版本/特性缓存,
`real_run_ffmpeg` 统一 `-y -loglevel ... -i ... -o` 参数并用 Popen 执行,
`FFmpegMergerPP` 读 `requested_formats` 逐流 `-map -c copy`。

> 收获: 我们 `packages/tools` 里的 concat/extract-audio 是命令式脚本。
> 若要提炼, `run() -> (delete_list, new_info)` 的管道协议能把
> 合并/缩略图/元数据/移动文件 都做成可插拔步骤。

## 6. 格式选择

- 默认规格 `bestvideo*+bestaudio/best` (`_default_format_spec`, YoutubeDL.py:2317)。
- `build_format_selector` (:2341): 用 Python `tokenize` 分词 + 递归解析
  `/`(PICKFIRST) `+`(MERGE) `,` `()`(GROUP) `[]`(过滤), 编译成**惰性生成器函数**。
- 原子 `best/worst/bv/ba/bv*` 按 codec 存在性过滤; `[height>=720]` 是谓词过滤。
- `FormatSorter` (utils): 字段可配置 (`res/tbr/proto/...`), 决定排序。

> 收获: 把"选路策略"写成**声明式 DSL + 编译成函数**, 而不是散落的 if/else —
> 我们以后的"选 m3u8 还是直链"策略可以照此做成配置。

## 要点小结

1. 协议名 ↔ 下载器映射集中在一个选择器, 主流程只面对一个抽象接口。
2. `.part` 临时文件 + Content-Range 校验 + `.ytdl` 书签, 断点续传多层兜底。
3. 分片用一套 HTTP 内核复用, 串/并行可切换。
4. 外部工具组件化: available/supports/_make_cmd, 外包与自研可混合。
5. PP 链契约 `(delete_list, new_info)` 让后处理可插拔、可回退、可清理。