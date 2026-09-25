//! 自研下载引擎 `aa_dl`: 不依赖 yt-dlp, 直接抓详情页 SSR 内嵌的视频直链下载。
//!
//! 目前只支持宝宝巴士 (首个站点, [`VideoSource::Babybus`]): 官网是 Nuxt SSR,
//! 详情页 HTML 的 `window.__NUXT__` 里直接带上 `videoDetail.standby_url`
//! (mp4 直链) 与 `name`。纯 mp4、无加密, 无需执行 JS 或调私有 API——比走
//! yt-dlp generic 提取器稳得多 (yt-dlp 不支持该站)。后续自研站抽取为引擎内
//! extractor 机制 (见 docs/yt-dlp takeaways.md #5b)。
//!
//! 不代理 (`opts.proxy` 忽略): 这是国内站, 走代理反而可能绕远/被墙。

use std::io::{Read, Write};
use std::path::Path;

use anyhow::{Context, anyhow, bail};
use indicatif::{ProgressBar, ProgressStyle};

use super::DownloadEngine;
use crate::source::{VideoSource, extract_video_id};
use crate::DownloadOpts;

const USER_AGENT: &str = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36";

/// aa_dl 引擎 (自研): 目前只处理 babybus 域名的详情页。
pub struct AaDlEngine;

impl DownloadEngine for AaDlEngine {
    fn handles(&self, source: VideoSource) -> bool {
        source == VideoSource::Babybus
    }

    /// 抓详情页, 抽出标题/时长/直链, 组装成与 yt-dlp 语义对齐的元信息。
    fn fetch_meta(&self, opts: &DownloadOpts) -> anyhow::Result<serde_json::Value> {
        let page = fetch_page(&opts.url)?;
        let detail = parse_video_detail(&page).with_context(|| "解析详情页 videoDetail 失败")?;

        let Some(id) = extract_video_id(&opts.url) else {
            bail!("无法从 URL 提取 video_id: {}", opts.url);
        };
        Ok(serde_json::json!({
            "id": id,
            "title": detail.name,
            "uploader": "宝宝巴士",
            "duration": detail.duration_secs,
            "url": detail.url,
            "service": "babybus"
        }))
    }

    /// 从直链流式下载。`meta` 里已有 `url`(All 模式)则直接用, 否则(仅视频
    /// 模式)重新抓一次页面。
    fn download(
        &self,
        opts: &DownloadOpts,
        dir: &Path,
        meta: Option<&serde_json::Value>,
    ) -> anyhow::Result<std::path::PathBuf> {
        let url = match meta.and_then(|m| m.get("url")).and_then(|v| v.as_str()) {
            Some(u) => u.to_string(),
            None => {
                let page = fetch_page(&opts.url)?;
                parse_video_detail(&page)?.url
            }
        };

        let id = extract_video_id(&opts.url)
            .ok_or_else(|| anyhow!("无法从 URL 提取 video_id: {}", opts.url))?;
        let dest = dir.join(format!("{id}.mp4"));

        let on_progress: Option<&dyn Fn(f32)> = opts
            .on_progress
            .as_ref()
            .map(|cb| cb.as_ref() as &dyn Fn(f32));
        download_with_progress(&url, &dest, on_progress)?;
        Ok(std::path::absolute(&dest).unwrap_or(dest))
    }
}

/// 详情页解析结果 (只取业务关心的字段)。
struct VideoDetail {
    /// 直链 mp4。
    url: String,
    /// 标题 (SSR `name` 字段)。
    name: Option<String>,
    /// 时长(秒); 取不到时 0。
    duration_secs: u64,
}

/// 从详情页 HTML 抽取 `videoDetail` 块内的字段。
///
/// `window.__NUXT__` 是一段函数参数简写的 JS(不是合法 JSON), 不能整块解析。
/// 页面里 `videoDetail` 可能出现多次(HTML 属性/其他脚本), 只锚定 JS 对象
/// 专属写法 `videoDetail:{`——它后面紧跟 `standby_url`, 再按字段名提取并做
/// JSON 字符串反转义(`\u002F` 等)。该视频自身字段在 recommendlist 之前,
/// 取首个匹配即为当前视频, 字段齐全性由调用方兜底。
fn parse_video_detail(html: &str) -> anyhow::Result<VideoDetail> {
    let block = html
        .split("videoDetail:{")
        .nth(1)
        .ok_or_else(|| anyhow!("页面里没有 videoDetail:{{ (非详情页或结构已变)"))?;

    let url = raw_json_field(block, "standby_url")
        .map(|s| unescape_json(&s))
        .filter(|s| !s.is_empty())
        .ok_or_else(|| anyhow!("videoDetail 里没有 standby_url, 该视频可能不可直拷"))?;
    let name = raw_json_field(block, "name").map(|s| unescape_json(&s));
    let duration_secs = raw_int_field(block, "duration").unwrap_or(0);

    Ok(VideoDetail {
        url,
        name,
        duration_secs,
    })
}

/// 取 JS 对象字符串字段 `key:"<value>"` 的原始值(含转义, 未反转义)。
///
/// SSR 的 `window.__NUXT__` 是函数参数简写的 JS, key 不带引号 (不是合法 JSON)。
/// 值按 JSON 字符串规则转义: `"` 反转义为字面引号, `\u002F` 等到 [`unescape_json`] 还原。
fn raw_json_field(block: &str, key: &str) -> Option<String> {
    let needle = format!("{key}:\"");
    let start = block.find(&needle)? + needle.len();
    let mut out = String::new();
    let mut chars = block[start..].chars();
    while let Some(c) = chars.next() {
        match c {
            '"' => return Some(out),
            '\\' => {
                out.push('\\');
                if let Some(n) = chars.next() {
                    out.push(n);
                }
            }
            _ => out.push(c),
        }
    }
    None
}

/// 取整数字段 `key:<数字>` (如 `duration:267`)。
fn raw_int_field(block: &str, key: &str) -> Option<u64> {
    let needle = format!("{key}:");
    let start = block.find(&needle)? + needle.len();
    let mut digits = String::new();
    for c in block[start..].chars().take_while(|c| c.is_ascii_digit()) {
        digits.push(c);
    }
    digits.parse().ok()
}

/// JSON 字符串转义还原 (把 `\u002F` 等变成真实字符)。
fn unescape_json(raw: &str) -> String {
    serde_json::from_str::<String>(&format!("\"{raw}\"")).unwrap_or_else(|_| raw.to_string())
}

/// GET 页面正文。
fn fetch_page(url: &str) -> anyhow::Result<String> {
    let resp = ureq::get(url)
        .header("User-Agent", USER_AGENT)
        .call()
        .map_err(|e| anyhow!("GET {url} 失败: {e}"))?;
    resp.into_body()
        .read_to_string()
        .with_context(|| format!("读取 {url} 页面内容失败"))
}

/// 流式下载直链到 `dest`, 驱动进度条/回调 (行为对齐 yt-dlp 引擎)。
fn download_with_progress(
    url: &str,
    dest: &Path,
    on_progress: Option<&dyn Fn(f32)>,
) -> anyhow::Result<()> {
    std::fs::create_dir_all(dest.parent().unwrap_or(Path::new(".")))
        .with_context(|| format!("创建输出目录失败: {:?}", dest.parent()))?;

    let body = ureq::get(url)
        .header("User-Agent", USER_AGENT)
        .call()
        .map_err(|e| anyhow!("GET {url} 失败: {e}"))?
        .into_body();
    let total = body.content_length();

    // 进度条: GUI 回调场景隐掉, 终端场景画条 (对齐 yt-dlp 引擎的做法)
    let pb = if on_progress.is_some() {
        ProgressBar::hidden()
    } else {
        match total {
            Some(len) => ProgressBar::new(len),
            None => ProgressBar::new(0),
        }
    };
    pb.set_style(
        ProgressStyle::with_template("[下载] [{bar:30.cyan/blue}] {pos}/{len} ({eta})")
            .unwrap_or_else(|_| ProgressStyle::default_bar()),
    );

    let mut reader = body.into_reader();
    let mut file = std::fs::File::create(dest)
        .with_context(|| format!("创建产物 {} 失败", dest.display()))?;

    let mut done: u64 = 0;
    let mut buf = vec![0u8; 256 * 1024];
    while let Ok(n) = reader.read(&mut buf) {
        if n == 0 {
            break;
        }
        file.write_all(&buf[..n])?;
        done += n as u64;
        if let Some(t) = total {
            let pct = (done as f64 / t as f64 * 100.0).clamp(0.0, 100.0) as u64;
            pb.set_position(pct);
            if let Some(cb) = on_progress {
                cb(pct as f32);
            }
        }
    }
    file.flush()?;
    pb.finish_and_clear();
    eprintln!("[babybus] 完成: {}", dest.display());
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    /// 结构取自真实页面 (URL 为伪造, 保留 \u002F 转义形态)。
    #[rustfmt::skip]
    const SAMPLE: &str = r#"<div class="videoDetail" data-v="1"><p>动物派对</p>
<script>window.__NUXT__=(function(a,b,c,d,e){return {layout:"default",data:[{videoDetail:{standby_url:"https:\u002F\u002Fvideo-app-hs.babybus.com\u002F2026\u002Fb\u002FBabyVideo\u002Fx.mp4",name:"动物派对",duration:267,image:a,id:a,video_id:a}},{id:b,name:"预告"}']})()</script>"#;

    #[test]
    fn parses_standby_url_and_name() {
        let d = parse_video_detail(SAMPLE).unwrap();
        assert_eq!(
            d.url,
            "https://video-app-hs.babybus.com/2026/b/BabyVideo/x.mp4",
            "\\u002F 必须还原为 /"
        );
        assert_eq!(d.name.as_deref(), Some("动物派对"));
        assert_eq!(d.duration_secs, 267);
    }

    #[test]
    fn unescapes_json_escapes() {
        assert_eq!(
            unescape_json(r#"https:\u002F\u002Fx.com\u002Fa.mp4"#),
            "https://x.com/a.mp4"
        );
        assert_eq!(unescape_json("plain"), "plain");
    }

    #[test]
    fn handles_exactly_babybus() {
        let e = AaDlEngine;
        assert!(e.handles(VideoSource::Babybus));
        for s in [
            VideoSource::Youtube,
            VideoSource::Bilibili,
            VideoSource::Tiktok,
            VideoSource::Other,
        ] {
            assert!(!e.handles(s));
        }
    }

    #[test]
    fn errors_when_no_standby_url() {
        let page = r#"<script>window.__NUXT__={data:[{videoDetail:{name:"x"}}]}</script>"#;
        assert!(parse_video_detail(page).is_err());
    }
}