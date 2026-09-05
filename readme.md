# video-studio

视频下载与处理工具箱。调用系统已安装的 [`yt-dlp`](https://github.com/yt-dlp/yt-dlp) 下载视频，并抓取精简元信息，输出布局对齐 LocalDub 的 `group/task` 目录结构，便于后续导入处理。

提供两种使用方式：命令行（`just run`）与桌面 GUI（`just gui`）。

## 支持平台

| 平台 | 示例链接 | 本地可提取 ID |
| --- | --- | --- |
| YouTube | `youtube.com/watch?v=`、`youtu.be/`、`/shorts/`、`/embed/`、`/live/` | ✅ |
| Bilibili | `bilibili.com/video/BV...`、`b23.tv/`（短链） | 长链 ✅ / 短链 ❌ |
| TikTok | `tiktok.com/@user/video/...`、`vm.tiktok.com`（短链） | 长链 ✅ / 短链 ❌ |
| 其他 http(s) 站点 | 任意链接 | ❌（交给 yt-dlp 兜底，支持上千站点） |

短链本地无法提取 ID 时，由 yt-dlp 解析后命名产物（`%(id)s`）。

## 安装

需要 Rust 工具链与 `yt-dlp` 二进制：

```bash
# yt-dlp 安装参考官方文档, 例如:
pip install -U yt-dlp
# 或下载独立可执行文件放入 PATH

# 编译 CLI
just build          # cargo build -p cli

# 启动 GUI
just gui            # cargo run -p app
```

可通过环境变量 `YTDLP_BIN` 覆盖使用的 `yt-dlp` 可执行文件名。

GUI 额外需要 X11/Wayland 环境（Linux 下依赖 `fontconfig`、`libxkbcommon`），
以及用于选择输出目录的原生文件对话框（[rfd](https://crates.io/crates/rfd)，
桌面环境自带，无需额外安装）。

## 快速开始

```bash
# 下载视频 + 元信息 (默认行为) 到 downloads/
just run "https://youtu.be/xxx"

# 经代理下载 (YouTube 反爬常需)
just run "https://youtu.be/xxx" --proxy http://127.0.0.1:7890

# 仅元信息, 不下载视频
just info "https://youtu.be/xxx"

# 仅视频, 不抓元信息 (无组名目录)
just video "https://youtu.be/xxx"
```

## CLI 用法

```
video-studio download <URL> [选项]

参数:
  <URL>                 视频链接 (youtube.com/youtu.be、bilibili.com/b23.tv、tiktok.com 等)

选项:
  -o, --out <DIR>           输出根目录 [默认: downloads]
  -c, --content <CONTENT>  下载内容: all | video | info [默认: all]
  --cookies <FILE>         Netscape 格式 cookie 文件 (兜底环境变量 VIDEO_STUDIO_COOKIES)
  --proxy <ADDR>           代理地址, 如 http://127.0.0.1:7890 (兜底环境变量 VIDEO_STUDIO_PROXY)
  --playlist-items <N>     合集/分 P 取第几集 (默认取 URL 里 list=/p= 参数, 都没有则单视频)
```

### content 取值

- `all`（默认）：视频文件 + 元信息（`ytdlp_info.json` 全量 + `base_info.json` 精简）。
- `video`：仅视频，不抓元信息，产物平铺在 `<out_dir>/<视频ID>/` 下。
- `info`：仅元信息，不下载视频。

## 输出布局

默认（对齐 LocalDub import 的 `group/task` 结构）：

```
<out_dir>/<组名>/<视频ID>/<视频ID>.<原始扩展名>
<out_dir>/<组名>/<视频ID>/ytdlp_info.json
<out_dir>/<组名>/<视频ID>/base_info.json
```

- **组名**：来自元信息 `uploader` / `playlist_title`（如 `传说级NPC`），缺省时为 `unknown`。
- 层级逐级退化：`--content video` 模式无组名层；短链连本地 ID 都提不出时平铺在 `out_dir` 下由 yt-dlp 命名。
- 视频保留 yt-dlp 原生产物（mp4/mkv/webm 由平台与格式选择决定），不强制合并容器、无转码。
- `base_info.json` 仅保留业务关心字段：`title` / `author` / `description` / `playlist` / `categories`。

## 桌面 GUI

```bash
just gui
```

第一版提供：视频链接输入、输出目录选择（原生文件夹对话框）、下载按钮、实时进度条、
结果展示（来源 / 组名 / 视频 ID / 落盘路径）。

实现要点：

- 基于 [GPUI](https://github.com/zed-industries/zed)（Zed 的 UI 框架），锁在 zed rev
  `d88f6821`，与 `aa-player` 一致。
- UI 组件来自自研库 `ui-gpui`（`packages/ui-gpui`，位于 gpui_learn 仓库），提供
  `InputState`（输入框）与 `Button`；进度条复用 `SliderState` 的只读模式
  （`disabled(true)` + 外部 `set_value`）。
- `download::download()` 是同步阻塞的，GUI 里放在后台线程执行，进度经
  `DownloadOpts::on_progress` 回调 + `futures::channel::mpsc` 送回 UI 线程更新视图。

> **跨仓库依赖**：`ui-gpui` 以 git 依赖引用（对齐 aa-player 的写法）：
> ```toml
> ui-gpui = { git = "https://github.com/Nahida-aa/gpui_learn", rev = "405ade38678d10fa037724d217ca288dc7cde57d" }
> ```
> 升级组件后记得同步更新这里的 rev。

## Cookie 与代理

YouTube 风控基本必需浏览器导出的 Netscape cookie：

- 默认探测 `data/cookies/<平台>.txt`（如 `data/cookies/youtube.txt`），存在即用。
- 或用 `--cookies <FILE>` 显式指定。
- 或用环境变量 `VIDEO_STUDIO_COOKIES` / `VIDEO_STUDIO_PROXY` 提供兜底。

`.env` 中的 `YTDLP_PROXY_PORT` 仅作记录参考，实际代理通过 `--proxy` 或 `VIDEO_STUDIO_PROXY` 传入。

## 工作区结构

| 包 | 说明 |
| --- | --- |
| `packages/cli` | 命令行入口（`clap` 解析参数，调用 `download`）。 |
| `packages/download` | 下载核心库：来源判定、元信息抓取、yt-dlp 参数组装与进度上报。 |
| `packages/app` | 桌面 GUI（GPUI），见「桌面 GUI」一节。 |
| `packages/tools` | 离线视频工具集（`just concat <目录>` 按自然序把目录下视频拼成一个文件；参数一致走 `-c copy` 无损直拼，不一致则统一到最大画布重编码 H.264；缺集默认停止，`--allow-gap` 例外；输出默认 `<目录>/out/<目录名>.mp4`，`-o` 可指定输出目录）。 |
| `packages/core` | 预留占位包，暂未实现。 |

### download 库模块

- `source` — URL 来源判定与平台 ID 提取（极简实现，不引入 `url` crate）。
- `info` — 元信息抓取（`--dump-json`）与派生（精简 `base_info` / 组名）。
- `ytdlp` — spawn 系统 `yt-dlp`，解析 `[download] xx%` 进度，定位产物路径与错误分类。
- `task` — 视频下载执行、共享参数组装、默认 cookie 探测。

### 进度上报

`DownloadOpts::on_progress` 是 `Option<Arc<dyn Fn(f32) + Send + Sync>>`，回传 0..100：

- 为 `None`（CLI）：库内部用 `indicatif` 画终端进度条。
- 为 `Some`（GUI）：用回调上报，并隐去终端进度条。

> **坑（已修）**：yt-dlp 把 `[download]` 进度行写在 **stdout**，只有 ERROR 才进 stderr；
> 早期版本只循环读 stderr，导致进度条与 `on_progress` 从不触发。
> 现在 `run_download` 从 stdout 解析进度，stderr 由单独线程读取（避免管道缓冲区写满死锁）。

## 开发

```bash
just --list          # 查看所有任务

# download 库
cd packages/download
just test            # cargo test -p download
just check           # cargo check -p download
just lint            # cargo clippy -p download --all-targets -- -D warnings
just fmt             # cargo fmt -p download
just verify          # fmt + lint + test

# 全局编译检查
cargo check          # Rust 编译检查
```

## 依赖说明

- 运行时依赖外部 `yt-dlp` 二进制，需自行安装并置于 `PATH`（或经 `YTDLP_BIN` 指定）。
- `Cargo.toml` 中 `[patch.crates-io]` 的 `gpui*` 系列为预留的 GUI 依赖补丁，当前核心下载流程未使用。
