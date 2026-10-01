//! 下载引擎: 把「来源 URL → 元信息 + 视频文件」从单一 yt-dlp 流程解耦成可插拔的实现。
//!
//! 每个引擎负责一类 [`VideoSource`], 由 [`EngineRouter`] 按来源路由。
//! 引擎自备获取方式:
//! - [`aa_dl::AaDlEngine`]: 自研下载引擎, 目前处理宝宝巴士 SSR 直链 (不依赖 yt-dlp)
//! - [`ytdlp::YtDlpEngine`]: 调系统 yt-dlp 二进制 (YouTube/Bilibili/TikTok/其他)
//!
//! 引擎产出统一的 serde_json::Value 元信息, 布局推导 ([`group_from_meta`])、
//! 落盘与目录安排仍由 lib.rs 驱动层统一处理, 引擎不感知目录细节。

pub mod aa_dl;
pub mod ytdlp;

use serde_json::Value;

use crate::source::VideoSource;
use crate::DownloadOpts;

/// 批量条目: 列表页里的一个视频。驱动层对 [`detail_url`](EntryMeta::detail_url)
/// 走既有单视频通道再抓详情页拿直链, 目录组层用 [`group`](EntryMeta::group)。
#[derive(Debug, Clone)]
pub struct EntryMeta {
    /// 所属分组 (列表页组名, 如 `依娜和恰恰`); 作为输出 `<组名>` 层。
    pub group: Option<String>,
    /// 视频 ID (纯数字)。
    pub id: String,
    /// 显示标题。
    pub title: Option<String>,
    /// 详情页 URL (单个视频地址)。
    pub detail_url: String,
}

/// 下载引擎抽象。
pub trait DownloadEngine: Send + Sync {
    /// 路由器据此分发: 该引擎负责哪些来源。
    fn handles(&self, source: VideoSource) -> bool;

    /// 列表页支持 (可选): URL 是列表页且本引擎能枚举条目 → 返回列表; 否则 `Ok(None)`。
    ///
    /// 驱动层收到 `Some` 时对每条 [`EntryMeta`] 逐条触发 [`fetch_meta`] +
    /// [`download`], 非列表 URL 走原单视频流程。默认不列表。
    fn fetch_entries(&self, _opts: &DownloadOpts) -> anyhow::Result<Option<Vec<EntryMeta>>> {
        Ok(None)
    }

    /// 抓元信息, 返回全量 JSON (落盘 `ytdlp_info.json` 的内容)。
    ///
    /// 实现可以用自定义结构组装; 但关键字段命名要与 yt-dlp 语义一致
    /// (`id` / `title` / `uploader` / `playlist_title` / ...), 因为
    /// [`group_from_meta`] 与驱动层的 ID 回退都按这些键读取。
    fn fetch_meta(&self, opts: &DownloadOpts) -> anyhow::Result<Value>;

    /// 下载视频到 `dir`, 返回产物路径。
    ///
    /// `meta` 为驱动层已抓到的元信息 (Video 模式为 `None`)。引擎可从中取
    /// 已解析的视频地址等, 避免二次请求; 没有也能自己再取。
    fn download(
        &self,
        opts: &DownloadOpts,
        dir: &std::path::Path,
        meta: Option<&Value>,
    ) -> anyhow::Result<std::path::PathBuf>;
}

/// 从元信息条目取视频 ID (`id` 字段)。
pub(crate) fn meta_id(meta: &Option<Value>) -> Option<String> {
    meta.as_ref()
        .and_then(|m| m.get("id"))
        .and_then(|v| v.as_str())
        .map(str::to_string)
}

/// 从元信息推导组名 (镜像 LocalDub `autoGroupIdAndVideoId`):
/// `uploader` + `playlist_title` 组合后清洗, 全缺省返回 None (调用方用 unknown)。
pub(crate) fn group_from_meta(meta: &Value) -> Option<String> {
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

/// 清洗标题用于产物命名; 缺省或清洗后为空返回 `None` (调用方退化为 ID)。
pub(crate) fn sanitize_title(title: Option<&str>) -> Option<String> {
    title.map(sanitize_text).filter(|s| !s.is_empty())
}

/// 引擎路由器: 注册全部内置引擎, 按来源分发。
pub struct EngineRouter {
    engines: Vec<Box<dyn DownloadEngine>>,
}

impl EngineRouter {
    /// 内置引擎集合 (顺序即优先级, 路由时取第一个匹配的)。
    pub fn builtin() -> Self {
        Self {
            engines: vec![
                Box::new(aa_dl::AaDlEngine),
                Box::new(ytdlp::YtDlpEngine),
            ],
        }
    }

    /// 按来源选引擎; 找不到返回 Err (正常情况下 classify_source 必能匹配其一)。
    pub fn route(&self, source: VideoSource) -> anyhow::Result<&dyn DownloadEngine> {
        self.engines
            .iter()
            .map(|e| e.as_ref())
            .find(|e| e.handles(source))
            .ok_or_else(|| anyhow::anyhow!("没有引擎处理来源 {source}"))
    }
}

impl Default for EngineRouter {
    fn default() -> Self {
        Self::builtin()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn routes_by_source() {
        let router = EngineRouter::builtin();
        assert!(
            router.route(VideoSource::Babybus).unwrap().handles(VideoSource::Babybus),
            "babybus 必须路由到自己的引擎"
        );
        for s in [
            VideoSource::Youtube,
            VideoSource::Bilibili,
            VideoSource::Tiktok,
            VideoSource::Other,
        ] {
            assert!(
                router.route(s).unwrap().handles(s),
                "{s} 必须路由到 yt-dlp 引擎"
            );
        }
    }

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
}