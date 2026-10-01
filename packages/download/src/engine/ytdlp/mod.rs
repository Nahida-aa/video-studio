//! 基于系统 `yt-dlp` 二进制的下载引擎: YouTube / Bilibili / TikTok / 其他站点兜底。
//!
//! - [`YtDlpEngine`]: 引擎外壳, 组装 yt-dlp 进程参数并实现 `DownloadEngine`。
//! - [`proc`]: 进程交互工具层 (spawn 二进制、解析进度、定位产物) — 原 `crate::ytdlp`。

mod proc;

use std::path::{Path, PathBuf};

use anyhow::anyhow;

use super::DownloadEngine;
use crate::source::{VideoSource, classify_source};
use crate::DownloadOpts;

/// yt-dlp 引擎: 覆盖已知三平台 + 其他站点兜底 (babybus 除外, 它有自己的引擎)。
pub struct YtDlpEngine;

impl DownloadEngine for YtDlpEngine {
    fn handles(&self, source: VideoSource) -> bool {
        source != VideoSource::Babybus
    }

    /// `yt-dlp --dump-json` 抓单条元信息。
    fn fetch_meta(&self, opts: &DownloadOpts) -> anyhow::Result<serde_json::Value> {
        let mut args: Vec<String> = vec!["--dump-json".into()];
        let mut opts = opts.clone();
        apply_default_cookies(&mut opts);
        args.extend(common_args(&opts));
        let run = proc::run_meta(&args)?;

        // 单视频一行 JSON; 播放列表可能多行, 取第一条可解析的
        run.stdout
            .lines()
            .find_map(|l| serde_json::from_str::<serde_json::Value>(l.trim()).ok())
            .ok_or_else(|| anyhow!("yt-dlp --dump-json 输出无法解析"))
    }

    /// 下载视频到 `dir` (产物名由 meta 决定: 有标题用 `%(title)s`, 无标题用 `%(id)s`)。
    fn download(
        &self,
        opts: &DownloadOpts,
        dir: &Path,
        meta: Option<&serde_json::Value>,
    ) -> anyhow::Result<PathBuf> {
        let mut opts = opts.clone();
        apply_default_cookies(&mut opts);

        let mut args = download_args(&opts, dir, meta);
        args.extend(common_args(&opts));

        let on_progress: Option<&dyn Fn(f32)> = opts
            .on_progress
            .as_ref()
            .map(|cb| cb.as_ref() as &dyn Fn(f32));
        let snapshot = snapshot_dir(dir);
        let run = proc::run_download(&args, on_progress)?;

        proc::find_output_path(&run)
            .filter(|p| p.is_file())
            .or_else(|| proc::find_new_video_file(&snapshot, dir))
            .map(|p| std::path::absolute(&p).unwrap_or(p))
            .ok_or_else(|| anyhow!("下载完成但未找到产物文件 (目录: {})", dir.display()))
    }
}

/// 下载阶段专属参数 (fetch_meta 的 `--dump-json` 不需要): 输出模板 + 覆盖语义。
fn download_args(opts: &DownloadOpts, dir: &Path, meta: Option<&serde_json::Value>) -> Vec<String> {
    // 产物名优先标题 (yt-dlp 自行清洗文件名); 无标题 (Video 模式 / 元信息
    // 失败) 用 %(id)s —— 文件名即 ID, 保证 recover_flat_layout 能回填
    let title = meta.and_then(|m| m.get("title")).and_then(|v| v.as_str());
    let template = if super::sanitize_title(title).is_some() {
        "%(title)s.%(ext)s"
    } else {
        "%(id)s.%(ext)s"
    };
    let mut args: Vec<String> = vec![
        // 官方推荐格式: 最佳视频+最佳音频合并, 无分离流时退单文件
        "-f".into(),
        "bv*+ba/b".into(),
        // 不指定 --merge-output-format: 保留 yt-dlp 原生容器选择 (mkv/webm/mp4),
        // 避免额外 remux; 扩展名由平台产物决定
        "-o".into(),
        dir.join(template).to_string_lossy().into(),
    ];
    // 默认 (overwrite=false) 不加旗标: yt-dlp 本就跳过完整存在的产物
    // ("has already been downloaded", 引擎靠该输出行回填产物路径)
    if opts.overwrite {
        args.push("--force-overwrites".into());
    }
    args
}

/// 把默认 cookie 探测定进 opts 并打印提示 (逻辑从驱动层收进来, 只对 yt-dlp 有意义)。
///
/// 显式指定 > 环境变量已由调用方处理 > 默认路径探测 (`data/cookies/<平台>.txt`)。
fn apply_default_cookies(opts: &mut DownloadOpts) {
    if opts.cookies.is_some() {
        return;
    }
    let source = classify_source(&opts.url).unwrap_or(VideoSource::Other);
    let Some(p) = default_cookies(source) else {
        if source == VideoSource::Youtube {
            eprintln!(
                "[cookies] 未找到 data/cookies/youtube.txt; YouTube 风控时需要浏览器导出的 Netscape cookie"
            );
        }
        return;
    };
    eprintln!("[cookies] 使用默认 {}", p.display());
    opts.cookies = Some(p);
}

/// 各次 yt-dlp 调用共享的参数 (播放列表 / cookie / 代理 + URL 收尾)。
fn common_args(opts: &DownloadOpts) -> Vec<String> {
    let mut args = Vec::new();
    // 播放列表语义: 显式指定 > URL 自带参数 > 单视频 (--no-playlist)
    match opts
        .playlist_items
        .as_ref()
        .or(playlist_index_from_url(&opts.url).as_ref())
    {
        Some(items) => {
            args.push("--playlist-items".into());
            args.push(items.clone());
        }
        None => args.push("--no-playlist".into()),
    }
    if let Some(cookies) = &opts.cookies {
        args.push("--cookies".into());
        args.push(cookies.to_string_lossy().into());
    }
    if let Some(proxy) = &opts.proxy {
        args.push("--proxy".into());
        args.push(proxy.clone());
    }
    args.push(opts.url.clone());
    args
}

/// 默认 cookie 文件 (镜像 LocalDub `youtube_cookie_path`): 相对当前目录的
/// `data/cookies/<平台>.txt`, 存在即用。三平台同规则。
fn default_cookies(source: VideoSource) -> Option<PathBuf> {
    let p = PathBuf::from("data/cookies").join(format!("{source}.txt"));
    p.is_file().then_some(p)
}

/// 从 URL query 提取播放列表序号: YouTube `list=<n>` / Bilibili `p=<n>`。
fn playlist_index_from_url(url: &str) -> Option<String> {
    let without_scheme = url
        .trim_start_matches("https://")
        .trim_start_matches("http://");
    let query = without_scheme.split_once('?')?.1.split('&');
    for kv in query {
        if let Some((k, v)) = kv.split_once('=')
            && matches!(k, "list" | "p")
            && !v.is_empty()
            && v.bytes().all(|b| b.is_ascii_digit())
        {
            return Some(v.to_string());
        }
    }
    None
}

fn snapshot_dir(dir: &Path) -> Vec<PathBuf> {
    std::fs::read_dir(dir)
        .map(|rd| rd.filter_map(|e| e.ok()).map(|e| e.path()).collect())
        .unwrap_or_default()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn playlist_index_detection() {
        // 纯数字序号才透传 (--playlist-items 需要序号, YouTube list= 是播放列表 ID 不满足)
        assert_eq!(
            playlist_index_from_url("https://www.bilibili.com/video/BV1xx?p=3"),
            Some("3".to_string())
        );
        assert_eq!(
            playlist_index_from_url("https://x.com/watch?v=a&list=PL123abc"),
            None
        );
        assert_eq!(playlist_index_from_url("https://youtu.be/abc"), None);
    }

    #[test]
    fn handles_everything_except_babybus() {
        let e = YtDlpEngine;
        for s in [
            VideoSource::Youtube,
            VideoSource::Bilibili,
            VideoSource::Tiktok,
            VideoSource::Other,
        ] {
            assert!(e.handles(s));
        }
        assert!(!e.handles(VideoSource::Babybus));
    }

    #[test]
    fn download_args_overwrite_flag() {
        let build = |overwrite: bool| {
            download_args(
                &DownloadOpts {
                    overwrite,
                    ..Default::default()
                },
                Path::new("out"),
                None,
            )
        };
        assert!(!build(false).iter().any(|a| a == "--force-overwrites"));
        assert!(build(true).iter().any(|a| a == "--force-overwrites"));
    }

    #[test]
    fn download_args_template_by_title() {
        let build = |meta: Option<serde_json::Value>| {
            download_args(&DownloadOpts::default(), Path::new("out"), meta.as_ref())
        };
        let template_of = |args: &[String]| {
            args.windows(2)
                .find(|w| w[0] == "-o")
                .map(|w| w[1].rsplit('/').next().unwrap().to_string())
        };
        assert_eq!(
            template_of(&build(Some(serde_json::json!({"title": "动物派对"})))).as_deref(),
            Some("%(title)s.%(ext)s")
        );
        // 无 title / title 为 null / 清洗后为空 → ID 模板兜底 (recover 依赖)
        assert_eq!(template_of(&build(None)).as_deref(), Some("%(id)s.%(ext)s"));
        assert_eq!(
            template_of(&build(Some(serde_json::json!({"title": null})))).as_deref(),
            Some("%(id)s.%(ext)s")
        );
        assert_eq!(
            template_of(&build(Some(serde_json::json!({"title": "  "})))).as_deref(),
            Some("%(id)s.%(ext)s")
        );
    }
}