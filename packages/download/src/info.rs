//! 元信息: 精简 base_info 的提取 (各引擎共享, 输入都是全量 serde_json::Value)。

use serde::Serialize;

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
    /// 从全量元信息 (yt-dlp dump-json 条目 / 自研引擎产物) 提取业务字段。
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

#[cfg(test)]
mod tests {
    use super::*;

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
