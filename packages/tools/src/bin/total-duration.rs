//! 统计一个目录下所有音视频文件的总时长。
//!
//! ```sh
//! cargo run -p tools --bin total-duration -- <目录> [--files] [--no-recursive] [--json]
//! ```
//!
//! 与 `media::probe` 的区别：那个要求有**视频流**（拼接场景），这里只问
//! `format=duration`，所以纯音频（m4a / mp3 / opus…）也能统计。
//!
//! - 默认递归子目录（短剧目录常见 `组名/视频ID/文件.mp4` 的嵌套），`--no-recursive` 只看一层。
//! - 按文件名的**自然序**处理（`1.mp4` 先于 `10.mp4`，复用 `tools::order::natural_cmp`）。
//! - 非音视频文件（如封面 `0.jpg`、简介 txt）自动跳过。

use std::path::{Path, PathBuf};
use std::process::Command;

use anyhow::{Context, bail};
use clap::Parser;
use tools::natural_cmp;

/// 视为音视频的扩展名（小写比较）。
const MEDIA_EXTS: [&str; 16] = [
    "mp4", "mkv", "webm", "mov", "m4v", "avi", "flv", "ts", "mpg", "mpeg", "wmv", "m4a", "mp3",
    "aac", "opus", "flac",
];

#[derive(Parser)]
#[command(name = "total-duration", about = "统计目录下音视频文件的总时长")]
struct Args {
    /// 目录
    dir: PathBuf,
    /// 列出每个文件的时长
    #[arg(long)]
    files: bool,
    /// 不递归子目录（默认递归）
    #[arg(long)]
    no_recursive: bool,
    /// 输出 JSON
    #[arg(long)]
    json: bool,
}

fn main() -> anyhow::Result<()> {
    let args = Args::parse();
    if !args.dir.is_dir() {
        bail!("{} 不是目录", args.dir.display());
    }

    let files = collect_media(&args.dir, !args.no_recursive)?;
    if files.is_empty() {
        bail!("{} 下没有找到音视频文件", args.dir.display());
    }

    let mut total = 0.0f64;
    let mut items: Vec<(String, f64)> = Vec::with_capacity(files.len());
    for f in &files {
        let secs = duration_of(f)
            .with_context(|| format!("探测时长失败: {}", f.display()))?;
        total += secs;
        // 用相对路径：递归场景下不同子目录会有同名文件 (组名/ID/1.mp4)
        let rel = f
            .strip_prefix(&args.dir)
            .unwrap_or(f)
            .to_string_lossy()
            .into_owned();
        items.push((rel, secs));
    }

    let report = DurationReport {
        dir: args.dir.display().to_string(),
        count: items.len(),
        total_secs: total,
        total: format_hms(total),
        files: items
            .iter()
            .map(|(n, s)| DurationEntry {
                file: n.clone(),
                secs: *s,
            })
            .collect(),
    };
    let json = serde_json::to_string_pretty(&report).context("JSON 序列化失败")?;

    // 统计结果总是落盘到目录内，供后续工具 / 人工查阅；失败不阻断 (结果已拿到)。
    let json_path = args.dir.join("duration.json");
    if let Err(e) = std::fs::write(&json_path, &json) {
        eprintln!("[warn] 写 {json_path:?} 失败: {e}");
    }

    if args.json {
        println!("{json}");
        return Ok(());
    }

    if args.files {
        let width = items.iter().map(|(n, _)| n.chars().count()).max().unwrap_or(0);
        for (n, s) in &items {
            println!("  {n:<width$}  {s:>10.2}s  {}", format_hms(*s));
        }
        println!();
    }
    println!(
        "[total] {} 个文件, 总时长 {} ({:.1}s) → {}",
        items.len(),
        format_hms(total),
        total,
        json_path.display()
    );
    Ok(())
}

/// 单个文件的时长条目。
#[derive(serde::Serialize)]
struct DurationEntry {
    file: String,
    secs: f64,
}

/// 统计报告（同时用于 stdout 的 --json 与落盘的 duration.json）。
#[derive(serde::Serialize)]
struct DurationReport {
    dir: String,
    count: usize,
    total_secs: f64,
    total: String,
    files: Vec<DurationEntry>,
}

/// 收集目录下的音视频文件（可选递归），按文件名自然序返回。
fn collect_media(dir: &Path, recursive: bool) -> anyhow::Result<Vec<PathBuf>> {
    let mut out = Vec::new();
    let mut stack = vec![dir.to_path_buf()];
    while let Some(d) = stack.pop() {
        let entries = std::fs::read_dir(&d)
            .map_err(|e| anyhow::anyhow!("读取目录失败 {}: {e}", d.display()))?;
        for e in entries.filter_map(|e| e.ok()) {
            let p = e.path();
            if p.is_dir() {
                if recursive {
                    stack.push(p);
                }
            } else if is_media(&p) {
                out.push(p);
            }
        }
    }
    out.sort_by(|a, b| natural_cmp(&name_of(a), &name_of(b)));
    Ok(out)
}

fn is_media(path: &Path) -> bool {
    path.extension()
        .and_then(|e| e.to_str())
        .is_some_and(|e| MEDIA_EXTS.contains(&e.to_ascii_lowercase().as_str()))
}

fn name_of(path: &Path) -> String {
    path.file_name()
        .and_then(|s| s.to_str())
        .unwrap_or_default()
        .to_string()
}

/// 用 ffprobe 取 `format=duration`（秒）。纯音频也能取到，不像 `media::probe` 要求视频流。
fn duration_of(path: &Path) -> anyhow::Result<f64> {
    let out = Command::new("ffprobe")
        .args([
            "-v",
            "error",
            "-show_entries",
            "format=duration",
            "-of",
            "csv=p=0",
        ])
        .arg(path)
        .output()
        .context("无法执行 ffprobe（请先安装 ffmpeg）")?;
    if !out.status.success() {
        bail!(
            "ffprobe 探测失败 {}:\n{}",
            path.display(),
            String::from_utf8_lossy(&out.stderr).trim()
        );
    }
    let text = String::from_utf8_lossy(&out.stdout).trim().to_string();
    text.parse::<f64>()
        .with_context(|| format!("时长解析失败 ({text}): {}", path.display()))
}

/// 秒 → `HH:MM:SS`（超过 24 小时继续累加小时数，不回绕）。
fn format_hms(secs: f64) -> String {
    let total = secs.round().max(0.0) as u64;
    let (h, m, s) = (total / 3600, (total % 3600) / 60, total % 60);
    format!("{h:02}:{m:02}:{s:02}")
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn hms_formatting() {
        assert_eq!(format_hms(0.0), "00:00:00");
        assert_eq!(format_hms(59.4), "00:00:59");
        assert_eq!(format_hms(5025.0), "01:23:45");
        // 超过一天不回绕
        assert_eq!(format_hms(90061.0), "25:01:01");
    }

    #[test]
    fn extension_filtering() {
        assert!(is_media(Path::new("a/1.mp4")));
        assert!(is_media(Path::new("a/1.MKV")));
        assert!(is_media(Path::new("a/1.m4a")), "纯音频也要统计");
        assert!(!is_media(Path::new("a/0.jpg")), "封面图不算");
        assert!(!is_media(Path::new("a/简介.txt")));
    }
}
