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

pub mod source;
pub mod ytdlp;

use std::path::{Path, PathBuf};

use anyhow::{Context, anyhow};

pub use source::VideoSource;

/// 下载内容选择 (默认全部: 视频 + 元信息)。
#[derive(Debug, Clone, Copy, PartialEq, Eq, Default)]
pub enum DownloadContent {
    /// 视频文件 + `{id}.ytdlp_info.json`
    #[default]
    All,
    /// 仅视频, 不抓元信息 (无组名目录, 平铺在 out_dir 下)
    Video,
    /// 仅元信息, 不下载视频
    Info,
}

#[derive(Debug, Clone)]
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
    /// 元信息文件路径 (`{id}.ytdlp_info.json`); Video 模式为 None。
    pub info_path: Option<PathBuf>,
    /// 精简元信息文件路径 (`{id}.base_info.json`); Video 模式为 None。
    pub base_info_path: Option<PathBuf>,
}

/// 精简元信息 (base_info.json): 只保留业务关心的字段。
#[derive(Debug, Clone, serde::Serialize)]
pub struct BaseInfo {
    /// 标题
    pub title: Option<String>,
    /// 作者 / UP 主
    pub author: Option<String>,
    /// 简介
    #[serde(skip_serializing_if = "Option::is_none")]
    pub description: Option<String>,
    /// 所属合集 / 播放列表 (单视频可能没有)
    #[serde(skip_serializing_if = "Option::is_none")]
    pub playlist: Option<String>,
    /// 平台分类标签
    pub categories: Vec<String>,
}

impl BaseInfo {
    /// 从 yt-dlp dump-json 条目提取 (镜像 TS 侧关心字段)。
    pub fn from_meta(meta: &serde_json::Value) -> Self {
        let arr_strs = |key: &str| -> Vec<String> {
            meta.get(key)
                .and_then(|v| v.as_array())
                .map(|a| {
                    a.iter()
                        .filter_map(|x| x.as_str().map(str::to_string))
                        .collect()
                })
                .unwrap_or_default()
        };
        Self {
            title: str_field(meta, "title"),
            author: str_field(meta, "uploader").or_else(|| str_field(meta, "channel")),
            description: str_field(meta, "description"),
            playlist: str_field(meta, "playlist_title"),
            categories: arr_strs("categories"),
        }
    }
}

fn str_field(v: &serde_json::Value, key: &str) -> Option<String> {
    v.get(key)
        .and_then(|x| x.as_str())
        .map(str::to_string)
        .filter(|s| !s.is_empty())
}

/// 下载到 `opts.out_dir`, 返回产物路径。
///
/// 文件命名统一用 yt-dlp 的 `%(id)s.%(ext)s` 模板, 三平台一致
/// (TikTok/B23 短链本地提不出 ID, 也由 yt-dlp 解析后命名)。
pub fn download(opts: &DownloadOpts) -> anyhow::Result<DownloadResult> {
    let source = source::classify_source(&opts.url).ok_or_else(|| {
        anyhow!(
            "无法识别的视频来源 (仅支持 YouTube / Bilibili / TikTok 链接): {}",
            opts.url
        )
    })?;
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
        match fetch_meta(&opts) {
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

    // 视频 ID: 本地提取 > 元信息解析
    let video_id = local_id
        .or_else(|| meta_id(&meta))
        .filter(|s| !s.is_empty());
    // 仅 Info 模式强制要求 ID; All 模式缺 ID 时退化为平铺布局继续下载
    if opts.content == DownloadContent::Info && video_id.is_none() {
        return Err(anyhow!("无法确定视频 ID (本地与元信息均未解析到)"));
    }

    // 组名: 元信息推导; Video 模式无元信息 → None
    let group = meta.as_ref().and_then(group_from_meta);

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
        download_video(&opts, &dir)?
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

/// `yt-dlp --dump-json` 抓取单条元信息。
fn fetch_meta(opts: &DownloadOpts) -> anyhow::Result<serde_json::Value> {
    let mut args: Vec<String> = vec!["--dump-json".into()];
    args.extend(common_args(opts));
    let run = ytdlp::run_meta(&args)?;

    // 单视频一行 JSON; 播放列表可能多行, 取第一条可解析的
    run.stdout
        .lines()
        .find_map(|l| serde_json::from_str::<serde_json::Value>(l.trim()).ok())
        .ok_or_else(|| anyhow!("yt-dlp --dump-json 输出无法解析"))
}

fn meta_id(meta: &Option<serde_json::Value>) -> Option<String> {
    meta.as_ref()
        .and_then(|m| m.get("id"))
        .and_then(|v| v.as_str())
        .map(str::to_string)
}

/// 默认 cookie 探测 (镜像 LocalDub `youtube_cookie_path`): 相对当前目录的
/// `data/cookies/<平台>.txt`, 存在即用。三平台同规则。
fn default_cookies(source: VideoSource) -> Option<PathBuf> {
    let p = PathBuf::from("data/cookies").join(format!("{}.txt", source.as_str()));
    p.is_file().then_some(p)
}

/// 从元信息推导组名 (镜像 LocalDub `autoGroupIdAndVideoId`):
/// `uploader` + `playlist_title` 组合后清洗, 全缺省返回 None (调用方用 unknown)。
fn group_from_meta(meta: &serde_json::Value) -> Option<String> {
    let uploader = meta.get("uploader").and_then(|v| v.as_str());
    let playlist_title = meta.get("playlist_title").and_then(|v| v.as_str());
    let raw = match (playlist_title, uploader) {
        (Some(pt), Some(up)) => format!("{up}-{pt}"),
        (Some(pt), None) => pt.to_string(),
        (None, Some(up)) => up.to_string(),
        (None, None) => return None,
    };
    Some(sanitize_text(&raw))
}

/// 清洗文件名片段: 保留字母数字/-/_, 其余替换为 _, 空白折叠为 _
/// (与 LocalDub `sanitizeText` 一致; Unicode 字母如中文保留)。
fn sanitize_text(s: &str) -> String {
    s.chars()
        .map(|c| {
            if c.is_alphanumeric() || c == '-' || c == '_' || c == ' ' {
                c
            } else {
                '_'
            }
        })
        .collect::<String>()
        .split_whitespace()
        .collect::<Vec<_>>()
        .join("_")
}

/// 执行视频下载到 `dir`, 返回产物路径。
fn download_video(opts: &DownloadOpts, dir: &Path) -> anyhow::Result<PathBuf> {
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

    let snapshot = snapshot_dir(dir);
    let run = ytdlp::run_download(&args)?;

    ytdlp::find_output_path(&run)
        .filter(|p| p.is_file())
        .or_else(|| ytdlp::find_new_video_file(&snapshot, dir))
        .map(|p| std::path::absolute(&p).unwrap_or(p))
        .ok_or_else(|| anyhow!("下载完成但未找到产物文件 (目录: {})", dir.display()))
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
    fn sanitize_keeps_cjk_and_alnum() {
        // 与 LocalDub sanitizeText 行为一致: 非法字符替换为 _, 不去尾
        assert_eq!(
            sanitize_text("Humoky-Minecraft Farm!"),
            "Humoky-Minecraft_Farm_"
        );
        assert_eq!(sanitize_text("某 UP 主 的空间"), "某_UP_主_的空间");
        assert_eq!(sanitize_text("a/b\\c:d"), "a_b_c_d");
    }

    #[test]
    fn group_combination_rules() {
        let m = |pl: Option<&str>, up: Option<&str>| {
            let mut v = serde_json::Map::new();
            if let Some(x) = pl {
                v.insert("playlist_title".into(), serde_json::json!(x));
            }
            if let Some(x) = up {
                v.insert("uploader".into(), serde_json::json!(x));
            }
            serde_json::Value::Object(v)
        };
        assert_eq!(
            group_from_meta(&m(Some("Farm"), Some("Humoky"))).as_deref(),
            Some("Humoky-Farm")
        );
        assert_eq!(
            group_from_meta(&m(Some("Farm"), None)).as_deref(),
            Some("Farm")
        );
        assert_eq!(
            group_from_meta(&m(None, Some("Humoky"))).as_deref(),
            Some("Humoky")
        );
        assert_eq!(group_from_meta(&m(None, None)), None);
    }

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
    fn base_info_extracts_curated_fields() {
        let meta = serde_json::json!({
            "id": "SHx5Xl2ljao",
            "title": "Some Title",
            "uploader": "Revxte",
            "channel": null,
            "description": "一段简介",
            "playlist_title": "Shorts",
            "categories": ["Entertainment", "Gaming"],
            "duration": 60
        });
        let b = BaseInfo::from_meta(&meta);
        assert_eq!(b.title.as_deref(), Some("Some Title"));
        assert_eq!(b.author.as_deref(), Some("Revxte"));
        assert_eq!(b.description.as_deref(), Some("一段简介"));
        assert_eq!(b.playlist.as_deref(), Some("Shorts"));
        assert_eq!(b.categories, vec!["Entertainment", "Gaming"]);

        // 序列化只含五个字段, 空值跳过
        let empty = BaseInfo::from_meta(&serde_json::json!({}));
        let s = serde_json::to_string(&empty).unwrap();
        assert_eq!(s, r#"{"title":null,"author":null,"categories":[]}"#);

        // uploader 缺失时回退 channel
        let m2 = serde_json::json!({ "channel": "SomeChannel" });
        assert_eq!(
            BaseInfo::from_meta(&m2).author.as_deref(),
            Some("SomeChannel")
        );
    }
}
