//! 元信息: 抓取 (`yt-dlp --dump-json`) 与派生 (精简 base_info / 组名)。

use anyhow::anyhow;
use serde::Serialize;

use crate::task::common_args;
use crate::{DownloadOpts, ytdlp};

/// 精简元信息 (base_info.json): 只保留业务关心的字段。
#[derive(Debug, Clone, Serialize)]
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

/// `yt-dlp --dump-json` 抓取单条元信息。
pub(crate) fn fetch_meta(opts: &DownloadOpts) -> anyhow::Result<serde_json::Value> {
    let mut args: Vec<String> = vec!["--dump-json".into()];
    args.extend(common_args(opts));
    let run = ytdlp::run_meta(&args)?;

    // 单视频一行 JSON; 播放列表可能多行, 取第一条可解析的
    run.stdout
        .lines()
        .find_map(|l| serde_json::from_str::<serde_json::Value>(l.trim()).ok())
        .ok_or_else(|| anyhow!("yt-dlp --dump-json 输出无法解析"))
}

/// 从元信息条目取视频 ID。
pub(crate) fn meta_id(meta: &Option<serde_json::Value>) -> Option<String> {
    meta.as_ref()
        .and_then(|m| m.get("id"))
        .and_then(|v| v.as_str())
        .map(str::to_string)
}

/// 从元信息推导组名 (镜像 LocalDub `autoGroupIdAndVideoId`):
/// `uploader` + `playlist_title` 组合后清洗, 全缺省返回 None (调用方用 unknown)。
pub(crate) fn group_from_meta(meta: &serde_json::Value) -> Option<String> {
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
