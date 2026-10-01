//! video-studio 下载模块: 多引擎下载 (YouTube / Bilibili / TikTok / 宝宝巴士等)。
//!
//! 主流程: URL 分类 → 引擎路由 → (可选) 抓取元信息 → 下载视频
//! → 定位产物路径。引擎在 [`engine`] 模块里各自实现获取方式:
//! yt-dlp 二进制 (三平台 + 其他站点兜底) 与自研 SSR 直链 (宝宝巴士);
//! 驱动层只负责统一目录布局与落盘, 不感知各引擎细节。
//!
//! 默认输出布局 (对齐 LocalDub import 的 group/task 目录结构):
//!
//! ```text
//! <out_dir>/<组名>/<标题_ID>/<标题>.<原始扩展名>
//! <out_dir>/<组名>/<标题_ID>/ytdlp_info.json
//! <out_dir>/<组名>/<标题_ID>/base_info.json
//! ```
//!
//! ytdlp_info.json 是约定文件名, 不一定来自 yt-dlp——任何引擎都产这个全量
//! 元信息文件。视频保留各引擎原生产物, 不强制合并容器、无转码。组名取自
//! 元信息 `uploader`/`playlist_title` (如 `传说级NPC`), 缺省时为 `unknown`。
//! 层级逐级退化: 标题缺失 (Video 模式 / 站点无标题) 时任务目录与产物名都
//! 退化为纯 ID; `--content video` 模式不抓元信息, 无组名层
//! (`<out_dir>/<视频ID>/`); 短链连本地 ID 都提不出时平铺在 out_dir 下由引擎
//! 命名。

pub mod engine;
pub mod info;
pub mod source;

use std::path::{Path, PathBuf};
use std::sync::Arc;

use anyhow::{Context, anyhow, bail};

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
    /// 产物已存在时强制重新下载。默认 `false`: 跳过已存在的完整视频文件
    /// (元信息 json 照常刷新), 对齐 yt-dlp 默认态。
    pub overwrite: bool,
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
            .field("overwrite", &self.overwrite)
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
            overwrite: false,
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

/// 下载到 `opts.out_dir`, 返回成功条目的结果列表 (唯一公开入口)。
///
/// 列表页枚举全部条目逐个下载, 普通视频 URL 退化为单条——上层无需区分两者
/// (yt-dlp 同样只有 extract_info 一个入口, 列表/单视频由返回结果分派)。
/// 产物名优先标题: 任务目录 `<标题_ID>`, 产物文件 `<标题>.<ext>` (yt-dlp
/// `%(title)s` 模板 / 宝宝巴士 `<标题>.mp4`); 标题缺失时目录与文件都退化为
/// 纯 ID——ytdlp 的 `%(id)s` 兜底保证 recover_flat_layout 能从产物名回填 ID。
///
/// 组名优先取列表里的组名 (`EntryMeta::group`), 缺省时由元信息推导。单条失败
/// 不阻断整批: 记录告警继续下一条, 全部条目处理完返回成功的结果集 (调用方从
/// 长度与结果看实际落库量)。`opts.playlist_items` 可对列表页条目切片 (语法:
/// `3` / `1-3` / `1-` / `-3` / `:3`, 逗号分隔), 单视频 URL 忽略该参数。
pub fn download(opts: &DownloadOpts) -> anyhow::Result<Vec<DownloadResult>> {
    let source = source::classify_source(&opts.url)
        .ok_or_else(|| anyhow!("无法识别的视频来源 (需为 http(s) 链接): {}", opts.url))?;
    let local_id = source::extract_video_id(&opts.url);

    let router = engine::EngineRouter::builtin();
    let engine = router.route(source)?;

    let Some(entries) = engine.fetch_entries(opts)? else {
        return Ok(vec![download_one(
            opts,
            source,
            engine,
            local_id,
            None,
        )?]);
    };
    if entries.is_empty() {
        return Err(anyhow!("列表页没有枚举到任何条目: {}", opts.url));
    }
    let all = entries.len();
    let entries = select_entries(entries, opts.playlist_items.as_deref())
        .with_context(|| format!("列表条目切片失败: {}", opts.url))?;
    let total = entries.len();
    eprintln!("[batch] 枚举到 {all} 条, 下载 {total} 条");

    let mut results = Vec::with_capacity(total);
    for (i, entry) in entries.into_iter().enumerate() {
        let one = DownloadOpts {
            url: entry.detail_url.clone(),
            ..opts.clone()
        };
        match download_one(
            &one,
            source,
            engine,
            Some(entry.id.clone()),
            entry.group.as_deref(),
        ) {
            Ok(r) => {
                eprintln!(
                    "[batch] ({}/{}) {}",
                    i + 1,
                    total,
                    r.dir.display()
                );
                results.push(r);
            }
            Err(e) => eprintln!(
                "[batch] ({i}/{total}) {} [{}] 失败: {e:#}",
                entry.title.as_deref().unwrap_or("-"),
                entry.id
            ),
        }
    }
    if results.is_empty() {
        return Err(anyhow!("全部 {total} 条都下载失败"));
    }
    eprintln!("[batch] 完成 {}/{} 条", results.len(), total);
    Ok(results)
}

/// 按 `--playlist-items` 语法切片列表条目; `spec` 为 `None` 时原样返回。
///
/// 选中为空即报错: 显式指定了切片却没有命中是配置错误, 不是空列表。
fn select_entries(
    entries: Vec<engine::EntryMeta>,
    spec: Option<&str>,
) -> anyhow::Result<Vec<engine::EntryMeta>> {
    let Some(spec) = spec else {
        return Ok(entries);
    };
    let total = entries.len();
    let indices = parse_playlist_indices(spec, total)?;
    if indices.is_empty() {
        bail!("playlist-items {spec:?} 没有选中任何条目 (列表共 {total} 条)");
    }
    Ok(indices.into_iter().map(|i| entries[i].clone()).collect())
}

/// 解析 `--playlist-items` 子集语法 → 0 起始条目下标 (保序去重)。
///
/// 支持 yt-dlp `-I` 的常用形态, 逗号分隔: `3` (单条) / `1-3` (闭区间) /
/// `1-` (到底) / `-3` (前 3 条) / `:3` (同 `-3`)。不支持负数索引与步长
/// (yt-dlp 支持, 批量限条用不上, 先不引入)。越界段截断到列表末尾。
fn parse_playlist_indices(spec: &str, total: usize) -> anyhow::Result<Vec<usize>> {
    let mut picked: Vec<usize> = Vec::new();
    for seg in spec.split(',') {
        let seg = seg.trim();
        if seg.is_empty() {
            bail!("playlist-items 有空段 (连续逗号): {spec:?}");
        }
        let (start_s, end_s) = seg.split_once(['-', ':']).unwrap_or((seg, seg));
        let start: usize = if start_s.is_empty() {
            1
        } else {
            start_s
                .parse()
                .with_context(|| format!("playlist-items 段 {seg:?} 起始序号非法"))?
        };
        let end: usize = if end_s.is_empty() {
            total
        } else {
            end_s
                .parse()
                .with_context(|| format!("playlist-items 段 {seg:?} 结束序号非法"))?
        };
        if start == 0 {
            bail!("条目序号从 1 开始, playlist-items 段 {seg:?} 非法");
        }
        for n in start..=end.min(total) {
            let idx = n - 1;
            if !picked.contains(&idx) {
                picked.push(idx);
            }
        }
    }
    Ok(picked)
}

/// 任务目录名: `<标题_ID>`, 标题缺省 (或清洗后为空) 退化为 `<ID>`。
/// 标题与产物文件名同源 (meta.title), 保证目录名与文件名互相印证。
fn task_dir_name(title: Option<&str>, video_id: &str) -> String {
    match engine::sanitize_title(title) {
        Some(t) => format!("{t}_{video_id}"),
        None => video_id.to_string(),
    }
}

/// 单条下载主流程 (列表条目与单视频 URL 两路共用)。
///
/// `group_override`: 批量条目用列表组名覆盖元信息推导的组名; `local_id_override`:
/// 批量条目的 ID 已知, 免去从 URL 提取。
fn download_one(
    opts: &DownloadOpts,
    source: VideoSource,
    engine: &dyn engine::DownloadEngine,
    local_id: Option<String>,
    group_override: Option<&str>,
) -> anyhow::Result<DownloadResult> {
    std::fs::create_dir_all(&opts.out_dir)
        .with_context(|| format!("创建输出目录失败: {}", opts.out_dir.display()))?;

    // 元信息: 除 Video 模式外都抓; All 模式失败仅告警不阻断视频下载
    let meta = if opts.content != DownloadContent::Video {
        match engine.fetch_meta(opts) {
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

    // 视频 ID: 本地提取 (批量条目已知) > 元信息解析; 后续可能从产物回填
    // (见 recover_flat_layout)
    let local_id = local_id
        .filter(|s| !s.is_empty())
        .or_else(|| engine::meta_id(&meta));
    // 仅 Info 模式强制要求 ID; All 模式缺 ID 时退化为平铺布局继续下载
    if opts.content == DownloadContent::Info && local_id.is_none() {
        return Err(anyhow!("无法确定视频 ID (本地与元信息均未解析到)"));
    }
    let mut video_id = local_id;

    // 组名: 列表组名优先, 否则元信息推导; Video 模式无元信息 → None
    let group = group_override
        .map(str::to_string)
        .or_else(|| meta.as_ref().and_then(engine::group_from_meta));

    // 目标任务目录: <out>/<组名>/<标题_ID>; 缺层级时逐级退化
    // (标题缺省 → 目录退化为 <ID>; Video 模式无组名; 短链+Video 模式连 ID
    // 都没有 → 平铺由引擎命名)
    let title = meta
        .as_ref()
        .and_then(|m| m.get("title"))
        .and_then(|v| v.as_str());
    let mut dir = opts.out_dir.clone();
    if let Some(g) = &group {
        dir.push(g);
    }
    if let Some(id) = &video_id {
        dir.push(task_dir_name(title, id));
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
        let mut path = engine.download(opts, &dir, meta.as_ref())?;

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

    #[test]
    fn playlist_indices_forms() {
        let picks = |spec: &str, total: usize| parse_playlist_indices(spec, total).unwrap();
        assert_eq!(picks("2", 10), vec![1]);
        assert_eq!(picks("1-3", 10), vec![0, 1, 2]);
        assert_eq!(picks("2-", 5), vec![1, 2, 3, 4]);
        assert_eq!(picks("-3", 5), vec![0, 1, 2]);
        assert_eq!(picks(":3", 5), vec![0, 1, 2]);
        assert_eq!(picks("5,2", 10), vec![4, 1], "按给定顺序输出");
        assert_eq!(picks("1,1,2", 10), vec![0, 1], "重复段去重");
        assert_eq!(picks("1-3", 2), vec![0, 1], "区间截断到列表末尾");
        assert_eq!(picks(" 2 , 4 ", 10), vec![1, 3], "容忍段内空白");
        assert!(picks("9", 2).is_empty(), "越界为空 → select 层报错");
        assert!(picks("5-2", 10).is_empty(), "倒序区间为空");
    }

    #[test]
    fn playlist_indices_rejects_bad_syntax() {
        assert!(parse_playlist_indices("0", 10).is_err(), "序号从 1 开始");
        assert!(parse_playlist_indices("a", 10).is_err());
        assert!(parse_playlist_indices("1,,2", 10).is_err(), "连续逗号");
        assert!(parse_playlist_indices("1-2-3", 10).is_err(), "多段区间");
    }

    #[test]
    fn task_dir_names() {
        assert_eq!(task_dir_name(Some("动物派对"), "194575"), "动物派对_194575");
        assert_eq!(
            task_dir_name(Some("预告：龙凤胎宝贝的vlog"), "194627"),
            "预告_龙凤胎宝贝的vlog_194627",
            "非法字符清洗为 _"
        );
        assert_eq!(task_dir_name(None, "194575"), "194575");
        assert_eq!(task_dir_name(Some(""), "194575"), "194575", "空标题退化");
        assert_eq!(task_dir_name(Some("  "), "194575"), "194575", "纯空白退化");
    }
}
