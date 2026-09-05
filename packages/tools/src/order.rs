//! 目录扫描与自然排序。
//!
//! 真实目录里的命名不会规整：`第1集.mp4` / `S01E02.mp4` / `1.mp4` 都有，
//! 而且常混入 `简介.txt` 之类的非视频文件。字典序会把 `第10集` 排到 `第2集`
//! 前面，所以这里实现自然序：把文件名切成数字段与文本段，数字段按数值比。

use std::cmp::Ordering;
use std::path::{Path, PathBuf};

/// 视为视频的扩展名（小写比较）。
const VIDEO_EXTS: [&str; 11] = [
    "mp4", "mkv", "webm", "mov", "m4v", "avi", "flv", "ts", "mpg", "mpeg", "wmv",
];

/// 扫描目录下的视频文件，按自然序返回。
pub fn scan_videos(dir: &Path) -> anyhow::Result<Vec<PathBuf>> {
    let entries = std::fs::read_dir(dir)
        .map_err(|e| anyhow::anyhow!("读取目录失败 {}: {e}", dir.display()))?;

    let mut videos: Vec<PathBuf> = entries
        .filter_map(|e| e.ok())
        .map(|e| e.path())
        .filter(|p| p.is_file() && is_video(p))
        .collect();

    videos.sort_by(|a, b| natural_cmp(&file_name(a), &file_name(b)));
    Ok(videos)
}

/// 是否视频文件（按扩展名；无扩展名或目录一律否）。
fn is_video(path: &Path) -> bool {
    path.extension()
        .and_then(|e| e.to_str())
        .is_some_and(|e| VIDEO_EXTS.contains(&e.to_ascii_lowercase().as_str()))
}

fn file_name(path: &Path) -> String {
    path.file_name()
        .and_then(|s| s.to_str())
        .unwrap_or_default()
        .to_string()
}

/// 文件名切分出的片段：数字段按数值比，文本段按字典序。
#[derive(Debug, Clone)]
enum Key {
    Num(String),
    Text(String),
}

impl Ord for Key {
    fn cmp(&self, other: &Self) -> Ordering {
        match (self, other) {
            // 数值比较：先比去掉前导零后的长度，再比字典序。
            // 用这个办法而不是转整数，是为了不吃 u64 溢出（20 位视频 ID 很常见）。
            (Key::Num(a), Key::Num(b)) => {
                let (a, b) = (a.trim_start_matches('0'), b.trim_start_matches('0'));
                a.len().cmp(&b.len()).then_with(|| a.cmp(b))
            }
            (Key::Text(a), Key::Text(b)) => a.cmp(b),
            // 数字段一律排在文本段之前，保证同一前缀下「有编号的」聚在一起。
            (Key::Num(_), Key::Text(_)) => Ordering::Less,
            (Key::Text(_), Key::Num(_)) => Ordering::Greater,
        }
    }
}

impl PartialOrd for Key {
    fn partial_cmp(&self, other: &Self) -> Option<Ordering> {
        Some(self.cmp(other))
    }
}

impl PartialEq for Key {
    fn eq(&self, other: &Self) -> bool {
        self.cmp(other) == Ordering::Equal
    }
}

impl Eq for Key {}

/// 把文件名切成数字段 / 文本段交替的序列。
fn natural_key(name: &str) -> Vec<Key> {
    let mut keys = Vec::new();
    let mut buf = String::new();
    let mut buf_is_num = false;

    for ch in name.chars() {
        let is_num = ch.is_ascii_digit();
        if buf.is_empty() {
            buf.push(ch);
            buf_is_num = is_num;
        } else if is_num == buf_is_num {
            buf.push(ch);
        } else {
            keys.push(flush(&buf, buf_is_num));
            buf.clear();
            buf.push(ch);
            buf_is_num = is_num;
        }
    }
    if !buf.is_empty() {
        keys.push(flush(&buf, buf_is_num));
    }
    keys
}

fn flush(buf: &str, is_num: bool) -> Key {
    if is_num {
        Key::Num(buf.to_string())
    } else {
        Key::Text(buf.to_string())
    }
}

/// 自然序比较：数字按数值，其余按字典序。
pub fn natural_cmp(a: &str, b: &str) -> Ordering {
    // 逐段比较；一方先耗尽则短者在前（"1.mp4" 先于 "1-extra.mp4"）
    let (ka, kb) = (natural_key(a), natural_key(b));
    ka.iter().cmp(kb.iter())
}

#[cfg(test)]
mod tests {
    use super::*;

    fn sorted(mut names: Vec<&str>) -> Vec<String> {
        names.sort_by(|a, b| natural_cmp(a, b));
        names.into_iter().map(str::to_string).collect()
    }

    #[test]
    fn numbers_sort_by_value_not_lexicographically() {
        assert_eq!(
            sorted(vec!["10.mp4", "2.mp4", "1.mp4"]),
            ["1.mp4", "2.mp4", "10.mp4"]
        );
    }

    #[test]
    fn chinese_episode_names_sort_correctly() {
        // 用户目录的真实命名：字典序会把 第10集 排到 第2集 前面
        assert_eq!(
            sorted(vec!["第10集.mp4", "第2集.mp4", "第1集.mp4"]),
            ["第1集.mp4", "第2集.mp4", "第10集.mp4"]
        );
    }

    #[test]
    fn season_episode_pattern() {
        assert_eq!(
            sorted(vec!["S01E10.mp4", "S01E02.mp4", "S02E01.mp4"]),
            ["S01E02.mp4", "S01E10.mp4", "S02E01.mp4"]
        );
    }

    #[test]
    fn leading_zeros_equal_plain_numbers() {
        assert_eq!(natural_cmp("第01集.mp4", "第1集.mp4"), Ordering::Equal);
        assert_eq!(natural_cmp("007.mp4", "7.mp4"), Ordering::Equal);
    }

    #[test]
    fn long_ids_do_not_overflow() {
        // 视频平台 ID 常 19 位，转 u64 会溢出；这里按字符串比长度
        assert_eq!(
            sorted(vec![
                "7657968641173900565.mp4",
                "999999999999999999.mp4",
                "123.mp4"
            ]),
            [
                "123.mp4",
                "999999999999999999.mp4",
                "7657968641173900565.mp4"
            ]
        );
    }

    #[test]
    fn extension_filtering() {
        assert!(is_video(Path::new("a/b/第1集.MP4")));
        assert!(is_video(Path::new("clip.webm")));
        assert!(!is_video(Path::new("简介.txt")));
        assert!(!is_video(Path::new("noext")));
    }

    #[test]
    fn scan_filters_and_sorts_real_dir() {
        let dir = PathBuf::from("tmp/order-test");
        let _ = std::fs::remove_dir_all(&dir);
        std::fs::create_dir_all(&dir).unwrap();
        for name in [
            "第10集.mp4",
            "第2集.mp4",
            "第1集.mp4",
            "简介.txt",
            "第3集.mp4",
        ] {
            std::fs::write(dir.join(name), b"x").unwrap();
        }

        let got: Vec<String> = scan_videos(&dir)
            .unwrap()
            .into_iter()
            .map(|p| p.file_name().unwrap().to_str().unwrap().to_string())
            .collect();

        assert_eq!(got, ["第1集.mp4", "第2集.mp4", "第3集.mp4", "第10集.mp4"]);
        std::fs::remove_dir_all(&dir).unwrap();
    }
}
