//! video-studio 下载模块: YouTube / Bilibili / TikTok 视频下载。
//!
//! 主流程: URL 分类 → (可选) 抓取元信息 → 组装 yt-dlp 参数 → 带进度条下载
//! → 定位产物路径。
//!
//! 默认输出布局 (对齐 LocalDub import 的 group/task 目录结构):
//!
//! ```text
//! <out_dir>/<组名>/<视频ID>/<视频ID>.<原始扩展名>
//! <out_dir>/<组名>/<视频ID>/ytdlp_info.json
//! <out_dir>/<组名>/<视频ID>/base_info.json
//! ```
//!
//! 视频保留 yt-dlp 原生产物 (mp4/mkv/webm 由平台与格式选择决定),
//! 不强制合并容器、无转码。组名取自元信息 `uploader`/`playlist_title`
//! (如 `传说级NPC`), 缺省时为 `unknown`。层级逐级退化:
//! `--content video` 模式不抓元信息, 无组名层 (`<out_dir>/<视频ID>/`);
//! 短链连本地 ID 都提不出时平铺在 out_dir 下由 yt-dlp 的 `%(id)s` 命名。

pub mod info;
pub mod source;
pub mod task;
pub mod ytdlp;

use std::path::{Path, PathBuf};
use std::sync::Arc;

use anyhow::{Context, anyhow};

use task::{default_cookies, download_video};

pub use info::BaseInfo;
pub use source::VideoSource;

/// 下载内容选择 (默认全部: 视频 + 元信息)。
#[derive(Debug, Clone, Copy, PartialEq, Eq, Default)]
pub enum DownloadContent {
    /// 视频文件 + `ytdlp_info.json`
    #[default]
    All,
    /// 仅视频, 不抓元信息 (无组名目录, 平铺在 out_dir 下)
    Video,
    /// 仅元信息, 不下载视频
    Info,
}

/// 下载进度回调，参数为 0..100 的百分比。
///
/// 用 `Arc` 而非 `Box`：`DownloadOpts` 需要 `Clone`（库内部会克隆一份做 cookie 兜底），
/// 且回调要在后台线程调用。GUI 侧传 `Some`，CLI 传 `None`（走 indicatif）。
pub type ProgressCallback = Arc<dyn Fn(f32) + Send + Sync>;

#[derive(Clone)]
pub struct DownloadOpts {
    pub url: String,
    /// 输出根目录, 默认 `downloads`; 实际落盘在其下的 `<组名>/<视频ID>/`。
    pub out_dir: PathBuf,
    /// 下载内容, 默认 [`DownloadContent::All`]。
    pub content: DownloadContent,
    /// Netscape 格式 cookie 文件 (YouTube 反爬基本必需)。
    pub cookies: Option<PathBuf>,
    /// 代理地址, 如 `http://127.0.0.1:7890`。
    pub proxy: Option<String>,
    /// 合集取第几集 (YouTube `list=` / B 站 `p=`); 不给则单视频模式。
    pub playlist_items: Option<String>,
    /// 视频下载进度回调 (0..100)。为 `None` 时库自己用 indicatif 渲染终端进度条。
    pub on_progress: Option<ProgressCallback>,
}

// 手写 Debug：`ProgressCallback` 是 `dyn Fn`，没有 Debug 实现，derive 会失败。
impl std::fmt::Debug for DownloadOpts {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        f.debug_struct("DownloadOpts")
            .field("url", &self.url)
            .field("out_dir", &self.out_dir)
            .field("content", &self.content)
            .field("cookies", &self.cookies)
            .field("proxy", &self.proxy)
            .field("playlist_items", &self.playlist_items)
            .field(
                "on_progress",
                &self.on_progress.as_ref().map(|_| "<callback>"),
            )
            .finish()
    }
}

impl Default for DownloadOpts {
    fn default() -> Self {
        Self {
            url: String::new(),
            out_dir: PathBuf::from("downloads"),
            content: DownloadContent::default(),
            cookies: None,
            proxy: None,
            playlist_items: None,
            on_progress: None,
        }
    }
}

#[derive(Debug)]
pub struct DownloadResult {
    pub source: VideoSource,
    /// 组名目录 (元信息推导; Video 模式为 None)。
    pub group: Option<String>,
    /// 视频 ID (短链经元信息解析后也会补全)。
    pub video_id: Option<String>,
    /// 本任务完整目录 `<out_dir>/<组>/<ID>/`; Video 模式即 out_dir。
    pub dir: PathBuf,
    /// 主产物路径: All/Video 模式为视频文件; Info 模式为 ytdlp_info.json。
    pub path: PathBuf,
    /// 元信息文件路径 (`ytdlp_info.json`); Video 模式为 None。
    pub info_path: Option<PathBuf>,
    /// 精简元信息文件路径 (`base_info.json`); Video 模式为 None。
    pub base_info_path: Option<PathBuf>,
}

/// 下载到 `opts.out_dir`, 返回产物路径。
///
/// 文件命名统一用 yt-dlp 的 `%(id)s.%(ext)s` 模板, 三平台一致
/// (TikTok/B23 短链本地提不出 ID, 也由 yt-dlp 解析后命名)。
pub fn download(opts: &DownloadOpts) -> anyhow::Result<DownloadResult> {
    let source = source::classify_source(&opts.url)
        .ok_or_else(|| anyhow!("无法识别的视频来源 (需为 http(s) 链接): {}", opts.url))?;
    let local_id = source::extract_video_id(&opts.url);

    // cookie 解析: 显式指定 > 环境变量已由调用方处理 > 默认路径探测
    let mut opts = opts.clone();
    if opts.cookies.is_none() {
        match default_cookies(source) {
            Some(p) => {
                eprintln!("[cookies] 使用默认 {}", p.display());
                opts.cookies = Some(p);
            }
            None if source == VideoSource::Youtube => {
                eprintln!(
                    "[cookies] 未找到 data/cookies/youtube.txt; YouTube 风控时需要浏览器导出的 Netscape cookie"
                );
            }
            None => {}
        }
    }

    std::fs::create_dir_all(&opts.out_dir)
        .with_context(|| format!("创建输出目录失败: {}", opts.out_dir.display()))?;

    // 元信息: 除 Video 模式外都抓; All 模式失败仅告警不阻断视频下载
    let meta = if opts.content != DownloadContent::Video {
        match info::fetch_meta(&opts) {
            Ok(v) => Some(v),
            Err(e) if opts.content == DownloadContent::All => {
                eprintln!("[warn] 元信息获取失败 (已忽略): {e:#}");
                None
            }
            Err(e) => return Err(e),
        }
    } else {
        None
    };

    // 视频 ID: 本地提取 > 元信息解析; 后续可能从产物回填 (见 recover_flat_layout)
    let mut video_id = local_id
        .or_else(|| info::meta_id(&meta))
        .filter(|s| !s.is_empty());
    // 仅 Info 模式强制要求 ID; All 模式缺 ID 时退化为平铺布局继续下载
    if opts.content == DownloadContent::Info && video_id.is_none() {
        return Err(anyhow!("无法确定视频 ID (本地与元信息均未解析到)"));
    }

    // 组名: 元信息推导; Video 模式无元信息 → None
    let group = meta.as_ref().and_then(info::group_from_meta);

    // 目标任务目录: <out>/<组名>/<视频ID>; 缺层级时逐级退化
    // (Video 模式无组名; 短链+Video 模式连 ID 都没有 → 平铺由 yt-dlp %(id)s 命名)
    let mut dir = opts.out_dir.clone();
    if let Some(g) = &group {
        dir.push(g);
    }
    if let Some(id) = &video_id {
        dir.push(id);
    }

    // 元信息落盘 (Info/All 模式): 全量 ytdlp_info.json + 精简 base_info.json
    let mut info_path = None;
    let mut base_info_path = None;
    if let Some(m) = &meta {
        std::fs::create_dir_all(&dir)
            .with_context(|| format!("创建输出目录失败: {}", dir.display()))?;

        let p = dir.join("ytdlp_info.json");
        std::fs::write(&p, serde_json::to_string_pretty(m)?)
            .with_context(|| format!("写 {} 失败", p.display()))?;
        info_path = Some(p);

        let bp = dir.join("base_info.json");
        let base = BaseInfo::from_meta(m);
        std::fs::write(&bp, serde_json::to_string_pretty(&base)?)
            .with_context(|| format!("写 {} 失败", bp.display()))?;
        base_info_path = Some(bp);
    }

    // 视频 (All/Video 模式)
    let path = if opts.content == DownloadContent::Info {
        info_path
            .clone()
            .ok_or_else(|| anyhow!("Info 模式未产出元信息文件"))?
    } else {
        let mut path = download_video(&opts, &dir)?;

        // 元信息随机失败时 (如 TikTok 风控) video_id 为空 → 目录退化平铺, 见
        // [`recover_flat_layout`]。
        if video_id.is_none() {
            let r = recover_flat_layout(&opts.out_dir, &path);
            eprintln!(
                "[recover] 元信息缺失, 已按产物回填 ID={}; {}",
                r.video_id,
                if r.moved {
                    format!("归位到 {}", r.path.display())
                } else {
                    "归位失败, 保持平铺".to_string()
                }
            );
            video_id = Some(r.video_id);
            dir = r.dir;
            path = r.path;
        }

        path
    };

    Ok(DownloadResult {
        source,
        group,
        video_id,
        dir: std::path::absolute(&dir).unwrap_or(dir),
        path,
        info_path,
        base_info_path,
    })
}

/// [`recover_flat_layout`] 的结果。
struct RecoveredLayout {
    /// 从产物文件名回填的视频 ID。
    video_id: String,
    /// 归位后的任务目录 (归位失败时为 out_dir, 产物保持平铺)。
    dir: PathBuf,
    /// 归位后的产物路径。
    path: PathBuf,
    /// 是否成功把产物移进了 `<out>/<ID>/`。
    moved: bool,
}

/// 元信息缺失时的布局恢复: 从产物文件名回填视频 ID 并归位到 `<out>/<ID>/`。
///
/// 产物按 yt-dlp 的 `%(id)s.%(ext)s` 模板命名, 文件名即真实 ID (短链已由它解析)。
/// 元信息随机失败 (如 TikTok 风控) 时 video_id 为空 → 目录退化平铺; 但
/// (来源, ID) 唯一可寻址, 下载成功后用本函数恢复布局。组名层补不了——
/// uploader 只存在于元信息里。归位是同分区 rename, 失败时保持平铺、不报错
/// (视频本身没丢, 布局退化可接受)。
fn recover_flat_layout(out_dir: &Path, path: &Path) -> RecoveredLayout {
    let video_id = path
        .file_stem()
        .and_then(|s| s.to_str())
        .unwrap_or_default()
        .to_string();

    let target_dir = out_dir.join(&video_id);
    let target = path.file_name().map(|name| target_dir.join(name));
    let moved = !video_id.is_empty()
        && target.as_ref().is_some_and(|t| {
            std::fs::create_dir_all(&target_dir).is_ok() && std::fs::rename(path, t).is_ok()
        });

    RecoveredLayout {
        video_id,
        dir: if moved {
            target_dir
        } else {
            out_dir.to_path_buf()
        },
        path: if moved {
            target.unwrap_or_else(|| path.to_path_buf())
        } else {
            path.to_path_buf()
        },
        moved,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    /// 每个测试独占一个 tmp/ 子目录 (AGENTS.md: 实验写到 tmp/), 测完删除。
    fn scratch(name: &str) -> PathBuf {
        let dir = PathBuf::from(format!("tmp/recover-test-{name}"));
        let _ = std::fs::remove_dir_all(&dir);
        std::fs::create_dir_all(&dir).unwrap();
        dir
    }

    #[test]
    fn recovers_flat_product_into_id_dir() {
        let out = scratch("flat");
        let product = out.join("7657968641173900565.mp4");
        std::fs::write(&product, b"video-bytes").unwrap();

        let r = recover_flat_layout(&out, &product);

        assert_eq!(r.video_id, "7657968641173900565");
        assert!(r.moved);
        assert_eq!(r.dir, out.join("7657968641173900565"));
        assert_eq!(
            r.path,
            out.join("7657968641173900565/7657968641173900565.mp4")
        );
        // 产物已挪走, 内容跟着走
        assert!(!product.exists());
        assert_eq!(std::fs::read(&r.path).unwrap(), b"video-bytes");

        std::fs::remove_dir_all(&out).unwrap();
    }

    #[test]
    fn keeps_original_extension_when_moving() {
        let out = scratch("ext");
        // yt-dlp 原生产物扩展名由平台决定 (mkv/webm/...), 不能在归位时改动
        let product = out.join("BV1xx411c7mD.webm");
        std::fs::write(&product, b"x").unwrap();

        let r = recover_flat_layout(&out, &product);

        assert!(r.moved);
        assert_eq!(
            r.path,
            out.join("BV1xx411c7mD/BV1xx411c7mD.webm"),
            "归位不得改扩展名"
        );

        std::fs::remove_dir_all(&out).unwrap();
    }

    #[test]
    fn falls_back_to_flat_when_target_blocked() {
        let out = scratch("blocked");
        // <out>/<ID> 已被同名文件占据 → create_dir_all 失败 → 保持平铺, ID 仍回填
        let product = out.join("someid.mp4");
        std::fs::write(&product, b"v").unwrap();
        std::fs::write(out.join("someid"), b"blocker").unwrap();

        let r = recover_flat_layout(&out, &product);

        assert!(!r.moved);
        assert_eq!(r.video_id, "someid");
        assert_eq!(r.dir, out);
        assert_eq!(r.path, product);
        assert!(product.exists(), "归位失败时产物原地不动");

        std::fs::remove_dir_all(&out).unwrap();
    }
}
