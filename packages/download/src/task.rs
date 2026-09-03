//! 下载执行: yt-dlp 参数组装与视频落盘。

use std::path::{Path, PathBuf};

use anyhow::anyhow;

use crate::source::VideoSource;
use crate::{DownloadOpts, ytdlp};

/// 执行视频下载到 `dir`, 返回产物路径。
pub(crate) fn download_video(opts: &DownloadOpts, dir: &Path) -> anyhow::Result<PathBuf> {
    let mut args: Vec<String> = vec![
        // 官方推荐格式: 最佳视频+最佳音频合并, 无分离流时退单文件
        "-f".into(),
        "bv*+ba/b".into(),
        // 不指定 --merge-output-format: 保留 yt-dlp 原生容器选择 (mkv/webm/mp4),
        // 避免额外 remux; 扩展名由平台产物决定
        "-o".into(),
        dir.join("%(id)s.%(ext)s").to_string_lossy().into(),
    ];
    args.extend(common_args(opts));

    let on_progress: Option<&dyn Fn(f32)> = opts
        .on_progress
        .as_ref()
        .map(|cb| cb.as_ref() as &dyn Fn(f32));
    let snapshot = snapshot_dir(dir);
    let run = ytdlp::run_download(&args, on_progress)?;

    ytdlp::find_output_path(&run)
        .filter(|p| p.is_file())
        .or_else(|| ytdlp::find_new_video_file(&snapshot, dir))
        .map(|p| std::path::absolute(&p).unwrap_or(p))
        .ok_or_else(|| anyhow!("下载完成但未找到产物文件 (目录: {})", dir.display()))
}

/// 各次 yt-dlp 调用共享的参数 (播放列表 / cookie / 代理 + URL 收尾)。
pub(crate) fn common_args(opts: &DownloadOpts) -> Vec<String> {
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

/// 默认 cookie 探测 (镜像 LocalDub `youtube_cookie_path`): 相对当前目录的
/// `data/cookies/<平台>.txt`, 存在即用。三平台同规则。
pub(crate) fn default_cookies(source: VideoSource) -> Option<PathBuf> {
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
}
