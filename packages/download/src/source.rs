//! 视频 URL 来源判定与 ID 提取。
//!
//! 已知平台: YouTube / Bilibili / TikTok / Babybus (专属 ID 提取与默认 cookie 探测);
//! 其余 http(s) 链接归为 [`VideoSource::Other`], 交给 yt-dlp 尝试
//! (它本身支持上千站点)。极简 URL 解析, 不引入 `url` crate。

use strum::{Display, EnumIter, EnumString};

/// 平台来源。字符串形式为小写 (`"youtube"` / `"bilibili"` / `"tiktok"` / `"babybus"` / `"other"`)。
#[derive(Debug, Clone, Copy, PartialEq, Eq, Display, EnumIter, EnumString)]
#[strum(serialize_all = "lowercase")]
pub enum VideoSource {
    Youtube,
    Bilibili,
    Tiktok,
    /// 宝宝巴士官网 (自己实现的 SSR 直链引擎)
    Babybus,
    /// 其他 http(s) 站点, 由 yt-dlp 兜底
    Other,
}

/// 极简 URL 解析: 仅取 host / path / 指定 query 参数。
struct SimpleUrl<'a> {
    host: String,
    path: &'a str,
    query: Vec<(&'a str, &'a str)>,
}

fn parse_url(url: &str) -> Option<SimpleUrl<'_>> {
    let without_scheme = url
        .trim_start_matches("https://")
        .trim_start_matches("http://");
    let (authority, rest) = without_scheme
        .split_once('/')
        .unwrap_or((without_scheme, ""));
    let (host, _userinfo_port) = authority.rsplit_once('@').unwrap_or((authority, ""));
    let host = host.split(':').next().unwrap_or(host).to_lowercase();
    let path = if rest.is_empty() { "/" } else { rest };
    let query = match path.split_once('?') {
        Some((p, q)) => {
            let params = q
                .split('&')
                .filter_map(|kv| kv.split_once('='))
                .collect::<Vec<_>>();
            (p, params)
        }
        None => (path, vec![]),
    };
    Some(SimpleUrl {
        host,
        path: query.0,
        query: query.1,
    })
}

/// 按 host 判定视频来源 (含 b23.tv / vm.tiktok.com 等短链域)。
///
/// 已知平台返回对应变体; 其余 http(s) 返回 [`VideoSource::Other`];
/// 非 http(s) URL (如本地路径、乱串) 返回 None。
pub fn classify_source(url: &str) -> Option<VideoSource> {
    let u = parse_url(url)?;
    if !url.starts_with("http://") && !url.starts_with("https://") {
        return None;
    }
    if u.host.ends_with("youtu.be")
        || u.host.ends_with("youtube.com")
        || u.host.ends_with("youtube-nocookie.com")
    {
        return Some(VideoSource::Youtube);
    }
    if u.host.ends_with("bilibili.com") || u.host == "b23.tv" {
        return Some(VideoSource::Bilibili);
    }
    if u.host.ends_with("tiktok.com") {
        return Some(VideoSource::Tiktok);
    }
    if u.host == "babybus.com"
        || u.host.ends_with(".babybus.com")
        || u.host.ends_with(".babybus.cn")
    {
        return Some(VideoSource::Babybus);
    }
    Some(VideoSource::Other)
}

/// 提取平台视频 ID; 短链等本地无法解析的返回 None (交给 yt-dlp 的 `%(id)s` 模板命名)。
pub fn extract_video_id(url: &str) -> Option<String> {
    extract_youtube_id(url)
        .or_else(|| extract_bilibili_id(url))
        .or_else(|| extract_tiktok_id(url))
        .or_else(|| extract_babybus_id(url))
}

fn is_youtube_id(s: &str) -> bool {
    s.len() == 11
        && s.bytes()
            .all(|b| b.is_ascii_alphanumeric() || b == b'_' || b == b'-')
}

fn extract_youtube_id(url: &str) -> Option<String> {
    let u = parse_url(url)?;
    let path = u.path.trim_start_matches('/');
    if u.host == "youtu.be" || u.host == "www.youtu.be" {
        let candidate = path.split('/').next().unwrap_or("");
        if is_youtube_id(candidate) {
            return Some(candidate.to_string());
        }
    }
    if !(u.host.ends_with("youtube.com") || u.host.ends_with("youtube-nocookie.com")) {
        return None;
    }
    if let Some((_, v)) = u.query.iter().find(|(k, _)| *k == "v")
        && is_youtube_id(v)
    {
        return Some(v.to_string());
    }
    let parts: Vec<&str> = path.split('/').collect();
    for prefix in ["shorts", "embed", "live", "v"] {
        if parts.len() >= 2 && parts[0] == prefix && is_youtube_id(parts[1]) {
            return Some(parts[1].to_string());
        }
    }
    None
}

fn extract_bilibili_id(url: &str) -> Option<String> {
    // 短链域 b23.tv 本地提不出 BV 号, 直接交 yt-dlp
    let u = parse_url(url)?;
    if u.host == "b23.tv" {
        return None;
    }
    let bytes = u.path.as_bytes();
    let mut i = 0;
    while i + 1 < bytes.len() {
        if bytes[i] == b'B' && bytes[i + 1] == b'V' {
            let rest = &u.path[i + 2..];
            if rest.len() >= 10 && rest[..10].bytes().all(|b| b.is_ascii_alphanumeric()) {
                return Some(format!("BV{}", &rest[..10]));
            }
        }
        i += 1;
    }
    None
}

fn extract_tiktok_id(url: &str) -> Option<String> {
    let u = parse_url(url)?;
    if !u.host.ends_with("tiktok.com") {
        return None;
    }
    // 长链: tiktok.com/@user/video/1234567890123456789
    let parts: Vec<&str> = u.path.trim_start_matches('/').split('/').collect();
    for w in parts.windows(2) {
        if w[0] == "video" || w[0] == "photo" {
            let id = w[1];
            if !id.is_empty() && id.bytes().all(|b| b.is_ascii_digit()) {
                return Some(id.to_string());
            }
        }
    }
    // vm./vt.tiktok.com 短链本地无法解析, 交 yt-dlp
    None
}

fn extract_babybus_id(url: &str) -> Option<String> {
    let u = parse_url(url)?;
    if u.host != "babybus.com" && !u.host.ends_with(".babybus.com") && !u.host.ends_with(".babybus.cn")
    {
        return None;
    }
    // 详情页: /product/video/detail?video_id=194575&id=...
    let (_, v) = u
        .query
        .iter()
        .find(|(k, _)| *k == "video_id")?;
    (!v.is_empty() && v.bytes().all(|b| b.is_ascii_digit())).then(|| v.to_string())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn classify_various() {
        assert_eq!(
            classify_source("https://www.youtube.com/watch?v=dQw4w9WgXcQ"),
            Some(VideoSource::Youtube)
        );
        assert_eq!(
            classify_source("https://youtu.be/dQw4w9WgXcQ"),
            Some(VideoSource::Youtube)
        );
        assert_eq!(
            classify_source("https://www.bilibili.com/video/BV1xx411c7mD"),
            Some(VideoSource::Bilibili)
        );
        assert_eq!(
            classify_source("https://b23.tv/abc123"),
            Some(VideoSource::Bilibili)
        );
        assert_eq!(
            classify_source("https://www.tiktok.com/@user/video/7301234567890123456"),
            Some(VideoSource::Tiktok)
        );
        assert_eq!(
            classify_source("https://vm.tiktok.com/ZMabcdef/"),
            Some(VideoSource::Tiktok)
        );
        assert_eq!(
            classify_source("https://www.babybus.com/product/video/detail?video_id=194575"),
            Some(VideoSource::Babybus)
        );
        assert_eq!(
            classify_source("https://cn.babybus.cn/m/p/194575"),
            Some(VideoSource::Babybus)
        );
        // 未知站点 → Other, 交给 yt-dlp 兜底
        assert_eq!(
            classify_source("https://example.com/video.mp4"),
            Some(VideoSource::Other)
        );
        // 非 http(s) → None
        assert_eq!(classify_source("not a url"), None);
        assert_eq!(classify_source("/local/path/video.mp4"), None);
    }

    #[test]
    fn youtube_id_variants() {
        assert_eq!(
            extract_youtube_id_pub("https://www.youtube.com/watch?v=abcdefghij_").as_deref(),
            Some("abcdefghij_")
        );
        // 带额外参数
        assert_eq!(
            extract_youtube_id_pub("https://www.youtube.com/watch?v=abcdefghij_&t=30s").as_deref(),
            Some("abcdefghij_")
        );
        assert_eq!(
            extract_youtube_id_pub("https://youtu.be/abcdefghij_?si=x").as_deref(),
            Some("abcdefghij_")
        );
        assert_eq!(
            extract_youtube_id_pub("https://www.youtube.com/shorts/abcdefghij_").as_deref(),
            Some("abcdefghij_")
        );
        assert_eq!(
            extract_youtube_id_pub("https://www.youtube.com/embed/abcdefghij_").as_deref(),
            Some("abcdefghij_")
        );
        assert_eq!(
            extract_youtube_id_pub("https://www.youtube-nocookie.com/embed/abcdefghij_").as_deref(),
            Some("abcdefghij_")
        );
        // ID 长度不对 → None
        assert_eq!(extract_youtube_id_pub("https://youtu.be/tooshort"), None);
        // 非 YouTube 域
        assert_eq!(
            extract_youtube_id_pub("https://example.com/watch?v=abcdefghij_"),
            None
        );
    }

    fn extract_youtube_id_pub(url: &str) -> Option<String> {
        super::extract_video_id(url).filter(|_| classify_source(url) == Some(VideoSource::Youtube))
    }

    #[test]
    fn bilibili_id() {
        assert_eq!(
            extract_video_id("https://www.bilibili.com/video/BV1xx411c7mD"),
            Some("BV1xx411c7mD".to_string())
        );
        // 带分 P 参数
        assert_eq!(
            extract_video_id("https://www.bilibili.com/video/BV1xx411c7mD?p=3"),
            Some("BV1xx411c7mD".to_string())
        );
        // BV 后不足 10 位
        assert_eq!(
            extract_video_id("https://www.bilibili.com/video/BVshort"),
            None
        );
        // 短链提不出
        assert_eq!(extract_video_id("https://b23.tv/xyz"), None);
    }

    #[test]
    fn tiktok_id() {
        assert_eq!(
            extract_video_id("https://www.tiktok.com/@someuser/video/7301234567890123456"),
            Some("7301234567890123456".to_string())
        );
        assert_eq!(
            extract_video_id("https://www.tiktok.com/@someuser/photo/7301234567890123456"),
            Some("7301234567890123456".to_string())
        );
        // 短链提不出
        assert_eq!(extract_video_id("https://vt.tiktok.com/ZSabcde/"), None);
    }

    #[test]
    fn babybus_id() {
        assert_eq!(
            extract_video_id(
                "https://www.babybus.com/product/video/detail?video_id=194575&id=abc"
            ),
            Some("194575".to_string())
        );
        // 非 babybus 域不提取
        assert_eq!(extract_video_id("https://example.com/?video_id=194575"), None);
        // 非数字 ID 不提取
        assert_eq!(
            extract_video_id("https://www.babybus.com/?video_id=abc"),
            None
        );
    }

    #[test]
    fn source_names() {
        use std::str::FromStr;
        use strum::IntoEnumIterator;
        // Display: 小写序列化; EnumIter: 可遍历全部变体
        let names: Vec<String> = VideoSource::iter().map(|s| s.to_string()).collect();
        assert_eq!(names, ["youtube", "bilibili", "tiktok", "babybus", "other"]);

        // EnumString: FromStr 反解析 (大小写敏感)
        assert_eq!(
            VideoSource::from_str("bilibili").unwrap(),
            VideoSource::Bilibili
        );
        assert!(VideoSource::from_str("Bilibili").is_err());
    }
}
